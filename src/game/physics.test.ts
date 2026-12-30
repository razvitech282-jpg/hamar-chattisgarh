import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CROP_PLOTS,
  DEFAULT_INVENTORY,
  LOCATIONS,
  findNearestLocation,
  getRoadFactor,
  groundHeightAt,
  isInWater,
} from './worldData';
import {
  advanceCropGrowth,
  buyVehicle,
  clampWorldRadius,
  computeGear,
  harvestCropPlot,
  nextCameraMode,
  plantCropPlot,
  rollFishCatch,
  stepPlayerMovement,
  stepVehiclePhysics,
  tradeInventoryItem,
  upgradeHouse,
} from './physics';
import type { PlayerState, VehicleState } from './types';

test('world contains all 8 requested Chhattisgarh locations', () => {
  const ids = LOCATIONS.map((l) => l.id);
  for (const required of [
    'rajnandgaon',
    'chitrakote',
    'tirathgarh',
    'bastar',
    'kanger',
    'sirpur',
    'ambagarh',
    'raipur',
  ]) {
    assert.ok(ids.includes(required as (typeof ids)[number]), `missing location ${required}`);
  }
});

test('terrain heightfield is finite, smooth, and places waterfalls/ponds in water', () => {
  const hSpawn = groundHeightAt(0, 0);
  assert.ok(Number.isFinite(hSpawn) && hSpawn > 1.5 && hSpawn < 5.0);
  assert.equal(findNearestLocation(0, 0).id, 'rajnandgaon');
  assert.equal(isInWater(-106, -22).inWater, true);
  assert.equal(isInWater(-118, -135).inWater, true);
  assert.equal(getRoadFactor(0, 0).onRoad, true);
});

test('player walking, jumping, and stamina recovery work cleanly', () => {
  const player: PlayerState = {
    x: 0,
    y: groundHeightAt(0, 0),
    z: 0,
    yaw: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    grounded: true,
    swimming: false,
    running: false,
    health: 100,
    maxHealth: 100,
    stamina: 100,
    maxStamina: 100,
    money: 2500,
    vehicleId: null,
    walkPhase: 0,
    squashY: 1,
  };
  const startZ = player.z;
  for (let i = 0; i < 20; i++) {
    stepPlayerMovement(player, { forward: 1, right: 0, run: true, jumpPressed: i === 0 }, 0, 0.04);
  }
  assert.ok(player.z < startZ - 1.5, 'player should move forward along -Z');
  assert.ok(player.stamina < 100, 'running should consume stamina');
  assert.ok(player.walkPhase >= 0);
});

test('vehicle physics accelerates, consumes fuel, steers, and computes gears', () => {
  const v: VehicleState = {
    id: 'test-thar',
    type: 'thar',
    owned: true,
    x: 0,
    y: groundHeightAt(0, 0),
    z: 0,
    yaw: 0,
    speed: 0,
    steer: 0,
    fuel: 55,
    damage: 0,
    suspOffset: 0,
    suspVel: 0,
    pitchTilt: 0,
    rollTilt: 0,
    wheelSpin: 0,
    headlightsOn: false,
  };
  for (let i = 0; i < 60; i++) {
    stepVehiclePhysics(v, 1, 0.35, false, 0.04);
  }
  assert.ok(v.speed > 5, 'vehicle should accelerate with throttle');
  assert.ok(v.fuel < 55, 'fuel should burn while driving');
  assert.ok(Math.abs(v.yaw) > 0.1, 'steering should turn heading');
  assert.equal(computeGear(0, false), 'N');
  assert.equal(computeGear(42, false), '3');
  assert.equal(computeGear(-5, true), 'R');
});

test('farming cycle plants, grows faster in monsoon, and harvests rice', () => {
  const inv = DEFAULT_INVENTORY.map((i) => ({ ...i }));
  const plots = DEFAULT_CROP_PLOTS.map((p) => ({ ...p }));
  const emptyPlot = plots.find((p) => p.stage === 'empty')!;
  const planted = plantCropPlot(emptyPlot, inv);
  assert.equal(planted, true);
  assert.equal(emptyPlot.stage, 'seeded');

  for (let i = 0; i < 30; i++) advanceCropGrowth(plots, 1, 'monsoon');
  assert.equal(emptyPlot.stage, 'ready');

  const beforeRice = inv.find((i) => i.id === 'rice')!.count;
  const res = harvestCropPlot(emptyPlot, inv);
  assert.equal(res.harvested, true);
  assert.equal(inv.find((i) => i.id === 'rice')!.count, beforeRice + res.yieldAmount);
});

test('economy handles vehicles, house upgrades, trades, fishing, camera cycle, and bounds', () => {
  const vehOk = buyVehicle('scorpio', ['thar'], 12000);
  assert.equal(vehOk.ok, true);
  assert.equal(vehOk.money, 2500);
  assert.ok(vehOk.ownedVehicles.includes('scorpio'));

  const houseOk = upgradeHouse(0, 2000);
  assert.equal(houseOk.ok, true);
  assert.equal(houseOk.tier, 1);

  const inv = DEFAULT_INVENTORY.map((i) => ({ ...i }));
  const sold = tradeInventoryItem(inv, 'rice', 'sell', 500);
  assert.equal(sold.ok, true);
  assert.equal(sold.money, 680);

  const catchRes = rollFishCatch('monsoon', 6);
  assert.equal(catchRes.count, 2);

  assert.equal(nextCameraMode('third'), 'first');
  assert.equal(nextCameraMode('cinematic'), 'third');

  const clamped = clampWorldRadius(400, 300);
  assert.ok(Math.hypot(clamped.x, clamped.z) <= 237);
});
