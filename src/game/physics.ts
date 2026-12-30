import {
  HOUSE_TIERS,
  WORLD_RADIUS,
  getRoadFactor,
  getVehicleSpec,
  groundHeightAt,
  isInWater,
} from './worldData';
import type {
  CameraMode,
  CropPlotState,
  InventoryItem,
  PlayerState,
  VehicleState,
  VehicleType,
  WeatherType,
} from './types';

export const CAMERA_CYCLE: CameraMode[] = ['third', 'first', 'driving', 'cinematic'];

export interface MoveInput {
  forward: number; // -1..1
  right: number; // -1..1
  run: boolean;
  jumpPressed: boolean;
}

export function clampWorldRadius(x: number, z: number, maxR = WORLD_RADIUS - 14): { x: number; z: number } {
  const r = Math.hypot(x, z);
  if (r <= maxR) return { x, z };
  const s = maxR / r;
  return { x: x * s, z: z * s };
}

export function nextCameraMode(current: CameraMode): CameraMode {
  const idx = CAMERA_CYCLE.indexOf(current);
  return CAMERA_CYCLE[(idx + 1) % CAMERA_CYCLE.length];
}

export function stepPlayerMovement(
  player: PlayerState,
  input: MoveInput,
  cameraYaw: number,
  dtRaw: number,
  heightFn: (x: number, z: number) => number = groundHeightAt,
): void {
  const dt = Math.min(dtRaw, 0.05);
  if (dt <= 0) return;

  const water = isInWater(player.x, player.z);
  const groundY = heightFn(player.x, player.z);
  const inSwimDepth = water.inWater && water.surfaceY - groundY > 0.65 && player.y <= water.surfaceY + 0.15;
  player.swimming = inSwimDepth;

  // Input direction relative to camera yaw (camera looks toward -Z at yaw=0)
  let moveX = Math.sin(cameraYaw) * -input.forward + Math.cos(cameraYaw) * input.right;
  let moveZ = Math.cos(cameraYaw) * -input.forward - Math.sin(cameraYaw) * input.right;
  const moveLen = Math.hypot(moveX, moveZ);
  if (moveLen > 0.001) {
    moveX /= moveLen;
    moveZ /= moveLen;
    const targetYaw = Math.atan2(-moveX, -moveZ);
    const diff = wrapAngle(targetYaw - player.yaw);
    player.yaw += diff * Math.min(1, dt * 11);
  }

  const wantsRun = input.run && moveLen > 0.1 && player.stamina > 3;
  player.running = wantsRun;

  const baseSpeed = player.swimming ? 4.4 : wantsRun ? 10.6 : 5.6;
  const desiredVx = moveX * baseSpeed * Math.min(1, moveLen);
  const desiredVz = moveZ * baseSpeed * Math.min(1, moveLen);

  const accel = player.grounded || player.swimming ? 14 : 6;
  const blend = 1 - Math.exp(-accel * dt);
  player.vx += (desiredVx - player.vx) * blend;
  player.vz += (desiredVz - player.vz) * blend;

  // Stamina drain / recovery
  if (wantsRun) {
    player.stamina = Math.max(0, player.stamina - 16 * dt);
  } else if (player.swimming && moveLen > 0.1) {
    player.stamina = Math.max(0, player.stamina - 6 * dt);
  } else {
    player.stamina = Math.min(player.maxStamina, player.stamina + 14 * dt);
  }

  // Jump / gravity
  if (player.swimming) {
    const targetY = water.surfaceY - 0.55;
    player.vy = (targetY - player.y) * 5;
    if (input.jumpPressed) player.vy = 4.2;
    player.grounded = false;
  } else {
    if (input.jumpPressed && player.grounded) {
      player.vy = 8.4;
      player.grounded = false;
      player.squashY = 1.18;
    }
    player.vy -= 21.5 * dt;
  }

  player.x += player.vx * dt;
  player.z += player.vz * dt;
  player.y += player.vy * dt;

  const clamped = clampWorldRadius(player.x, player.z);
  player.x = clamped.x;
  player.z = clamped.z;

  const newGround = heightFn(player.x, player.z);
  if (!player.swimming && player.y <= newGround) {
    if (!player.grounded && player.vy < -5) {
      player.squashY = 0.8;
    }
    player.y = newGround;
    player.vy = 0;
    player.grounded = true;
  }

  // Distance-synced gait phase so character never skates
  const horizSpeed = Math.hypot(player.vx, player.vz);
  if (player.grounded && horizSpeed > 0.25) {
    player.walkPhase += horizSpeed * dt * 1.9;
  }
  player.squashY += (1 - player.squashY) * Math.min(1, dt * 12);
}

export function stepVehiclePhysics(
  v: VehicleState,
  throttle: number, // -1..1
  steerInput: number, // -1..1 (-1 left, +1 right)
  handbrake: boolean,
  dtRaw: number,
  heightFn: (x: number, z: number) => number = groundHeightAt,
): { impacted: boolean; impactSeverity: number } {
  const dt = Math.min(dtRaw, 0.05);
  if (dt <= 0) return { impacted: false, impactSeverity: 0 };

  const spec = getVehicleSpec(v.type);
  const maxSpeedMs = spec.topSpeedKmh / 3.6;
  const road = getRoadFactor(v.x, v.z);
  const terrainDrag = road.kind === 'highway' ? 0.45 : road.kind === 'dirt' ? 0.72 : 1.25;

  const hasFuel = spec.fuelBurnPerSec === 0 || v.fuel > 0;
  const canDrive = hasFuel && v.damage < 98;

  // Steering smoothing
  const steerTarget = steerInput * 0.65;
  v.steer += (steerTarget - v.steer) * Math.min(1, dt * 9);

  // Acceleration / braking
  if (throttle > 0 && canDrive) {
    const torque = spec.accel * (v.type === 'thar' || v.type === 'tractor' ? 1.0 : road.onRoad ? 1.05 : 0.82);
    v.speed += throttle * torque * dt;
    if (spec.fuelBurnPerSec > 0) {
      v.fuel = Math.max(0, v.fuel - spec.fuelBurnPerSec * dt * (0.45 + 0.55 * Math.abs(throttle)));
    }
  } else if (throttle < 0) {
    if (v.speed > 0.8) {
      v.speed = Math.max(0, v.speed - spec.brake * dt);
    } else if (canDrive) {
      v.speed += throttle * spec.accel * 0.48 * dt;
      if (spec.fuelBurnPerSec > 0) {
        v.fuel = Math.max(0, v.fuel - spec.fuelBurnPerSec * dt * 0.35);
      }
    }
  } else {
    // Natural rolling drag
    const decel = terrainDrag * 4.2 * dt;
    if (Math.abs(v.speed) <= decel) v.speed = 0;
    else v.speed -= Math.sign(v.speed) * decel;
  }

  if (handbrake) {
    const b = spec.brake * 1.35 * dt;
    if (Math.abs(v.speed) <= b) v.speed = 0;
    else v.speed -= Math.sign(v.speed) * b;
  }

  v.speed = Math.max(-maxSpeedMs * 0.38, Math.min(maxSpeedMs, v.speed));

  // Turn rate scales smoothly with speed & reverses while backing up
  const speedRatio = Math.min(1, Math.abs(v.speed) / 4.5);
  const reverseSign = v.speed >= -0.1 ? 1 : -1;
  v.yaw -= steerInput * spec.turnRate * speedRatio * reverseSign * dt;

  const forwardX = -Math.sin(v.yaw);
  const forwardZ = -Math.cos(v.yaw);

  const prevX = v.x;
  const prevZ = v.z;
  v.x += forwardX * v.speed * dt;
  v.z += forwardZ * v.speed * dt;

  // Keep inside playable hills with gentle impact bounce
  let impacted = false;
  let impactSeverity = 0;
  const dist = Math.hypot(v.x, v.z);
  const limit = WORLD_RADIUS - 18;
  if (dist > limit) {
    const scale = limit / dist;
    v.x *= scale;
    v.z *= scale;
    impactSeverity = Math.min(1, Math.abs(v.speed) / 18);
    if (impactSeverity > 0.15) {
      impacted = true;
      v.damage = Math.min(spec.maxDamage, v.damage + impactSeverity * 12);
    }
    v.speed *= -0.25;
  }

  // Prevent driving deep underwater (keep shallow fordable)
  const water = isInWater(v.x, v.z);
  const gY = heightFn(v.x, v.z);
  if (water.inWater && water.surfaceY - gY > 1.35) {
    v.x = prevX;
    v.z = prevZ;
    v.speed *= -0.15;
  }

  // Terrain slope pitch/roll + suspension spring response
  const hFront = heightFn(v.x + forwardX * spec.wheelBase * 0.5, v.z + forwardZ * spec.wheelBase * 0.5);
  const hBack = heightFn(v.x - forwardX * spec.wheelBase * 0.5, v.z - forwardZ * spec.wheelBase * 0.5);
  const rightX = Math.cos(v.yaw);
  const rightZ = -Math.sin(v.yaw);
  const hRight = heightFn(v.x + rightX * spec.trackWidth * 0.5, v.z + rightZ * spec.trackWidth * 0.5);
  const hLeft = heightFn(v.x - rightX * spec.trackWidth * 0.5, v.z - rightZ * spec.trackWidth * 0.5);

  const terrainPitch = Math.atan2(hFront - hBack, spec.wheelBase);
  const terrainRoll = Math.atan2(hLeft - hRight, spec.trackWidth);
  const accelPitch = throttle > 0 && canDrive ? -0.025 : throttle < 0 ? 0.032 : 0;
  const cornerRoll = steerInput * Math.min(1, Math.abs(v.speed) / 16) * (v.speed >= 0 ? 0.055 : -0.055);

  const blend = 1 - Math.exp(-8 * dt);
  v.pitchTilt += (terrainPitch + accelPitch - v.pitchTilt) * blend;
  v.rollTilt += (terrainRoll + cornerRoll - v.rollTilt) * blend;

  // Suspension vertical bump on rough ground
  const roughBump = !road.onRoad ? Math.sin(v.x * 1.4 + v.z * 1.7) * Math.min(0.08, Math.abs(v.speed) * 0.008) : 0;
  const springForce = (roughBump - v.suspOffset) * spec.suspensionStiffness;
  v.suspVel = (v.suspVel + springForce * dt) * Math.exp(-6.5 * dt);
  v.suspOffset += v.suspVel * dt;

  v.y = gY;
  v.wheelSpin += (v.speed / Math.max(0.2, spec.wheelRadius)) * dt;

  return { impacted, impactSeverity };
}

export function computeGear(speedKmh: number, reverse: boolean): string {
  if (reverse || speedKmh < -1) return 'R';
  const s = Math.abs(speedKmh);
  if (s < 1.5) return 'N';
  if (s < 18) return '1';
  if (s < 36) return '2';
  if (s < 58) return '3';
  if (s < 85) return '4';
  return '5';
}

export function advanceCropGrowth(plots: CropPlotState[], dt: number, weather: WeatherType): void {
  const rainBoost = weather === 'monsoon' || weather === 'thunderstorm' ? 2.4 : 1.0;
  for (let i = 0; i < plots.length; i++) {
    const p = plots[i];
    if (weather === 'monsoon' || weather === 'thunderstorm') p.watered = true;
    if (p.stage === 'seeded' || p.stage === 'growing') {
      const rate = (p.watered ? 0.022 : 0.007) * rainBoost;
      p.growth = Math.min(1, p.growth + rate * dt);
      if (p.growth >= 1) p.stage = 'ready';
      else if (p.growth >= 0.35) p.stage = 'growing';
    }
  }
}

export function harvestCropPlot(
  plot: CropPlotState,
  inventory: InventoryItem[],
): { harvested: boolean; yieldAmount: number } {
  if (plot.stage !== 'ready') return { harvested: false, yieldAmount: 0 };
  plot.stage = 'empty';
  plot.growth = 0;
  plot.watered = false;
  const yieldAmount = 3;
  const rice = inventory.find((it) => it.id === 'rice');
  if (rice) rice.count += yieldAmount;
  return { harvested: true, yieldAmount };
}

export function plantCropPlot(
  plot: CropPlotState,
  inventory: InventoryItem[],
): boolean {
  if (plot.stage !== 'empty') return false;
  const seeds = inventory.find((it) => it.id === 'seeds');
  if (!seeds || seeds.count < 1) return false;
  seeds.count -= 1;
  plot.stage = 'seeded';
  plot.growth = 0.08;
  plot.watered = true;
  return true;
}

export function rollFishCatch(weather: WeatherType, hour: number): { species: string; count: number; bonusMoney: number } {
  const isMonsoon = weather === 'monsoon' || weather === 'thunderstorm';
  const isDawnOrDusk = (hour >= 5 && hour <= 8) || (hour >= 17 && hour <= 20);
  const score = (isMonsoon ? 1 : 0) + (isDawnOrDusk ? 1 : 0);
  if (score >= 2) return { species: 'Large Katla', count: 2, bonusMoney: 160 };
  if (score === 1) return { species: 'Indravati Rohu', count: 2, bonusMoney: 100 };
  return { species: 'River Rohu', count: 1, bonusMoney: 60 };
}

export function buyVehicle(
  type: VehicleType,
  ownedVehicles: VehicleType[],
  money: number,
): { ok: boolean; money: number; ownedVehicles: VehicleType[]; reason?: string } {
  if (ownedVehicles.includes(type)) {
    return { ok: false, money, ownedVehicles, reason: 'Already owned' };
  }
  const spec = getVehicleSpec(type);
  if (money < spec.price) {
    return { ok: false, money, ownedVehicles, reason: 'Not enough money' };
  }
  return {
    ok: true,
    money: money - spec.price,
    ownedVehicles: [...ownedVehicles, type],
  };
}

export function upgradeHouse(
  currentTier: number,
  money: number,
): { ok: boolean; tier: number; money: number; reason?: string } {
  const next = HOUSE_TIERS.find((h) => h.tier === currentTier + 1);
  if (!next) return { ok: false, tier: currentTier, money, reason: 'Fully upgraded' };
  if (money < next.price) return { ok: false, tier: currentTier, money, reason: 'Not enough money' };
  return { ok: true, tier: next.tier, money: money - next.price };
}

export function tradeInventoryItem(
  inventory: InventoryItem[],
  itemId: InventoryItem['id'],
  mode: 'buy' | 'sell',
  money: number,
): { ok: boolean; money: number; reason?: string } {
  const item = inventory.find((it) => it.id === itemId);
  if (!item) return { ok: false, money, reason: 'Item not found' };
  if (mode === 'buy') {
    if (money < item.buyPrice) return { ok: false, money, reason: 'Not enough money' };
    item.count += 1;
    return { ok: true, money: money - item.buyPrice };
  }
  if (item.count < 1) return { ok: false, money, reason: 'None in inventory' };
  item.count -= 1;
  return { ok: true, money: money + item.sellPrice };
}

export function wrapAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}
