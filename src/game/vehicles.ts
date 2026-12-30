import * as THREE from 'three';
import { getVehicleSpec } from './worldData';
import type { VehicleType } from './types';

export interface VehicleRig {
  root: THREE.Group;
  body: THREE.Group;
  wheels: THREE.Object3D[];
  frontPivots: THREE.Object3D[];
  headlightMeshes: THREE.Mesh[];
}

export function buildVehicleMesh(type: VehicleType, contactShadowTex: THREE.CanvasTexture): VehicleRig {
  const spec = getVehicleSpec(type);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const wheels: THREE.Object3D[] = [];
  const frontPivots: THREE.Object3D[] = [];
  const headlightMeshes: THREE.Mesh[] = [];

  // Ground contact shadow disc
  const shGeo = new THREE.CircleGeometry(Math.max(spec.bodyLength, spec.bodyWidth) * 0.62, 20);
  shGeo.rotateX(-Math.PI / 2);
  const shMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const shadowDisc = new THREE.Mesh(shGeo, shMat);
  shadowDisc.scale.set(spec.bodyWidth / Math.max(spec.bodyLength, spec.bodyWidth), 1, 1);
  shadowDisc.position.y = 0.04;
  root.add(shadowDisc);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: spec.color,
    roughness: type === 'tractor' || type === 'truck' ? 0.55 : 0.28,
    metalness: type === 'tractor' || type === 'bicycle' ? 0.35 : 0.45,
    clearcoat: type === 'scorpio' || type === 'thar' || type === 'dzire' || type === 'ertiga' ? 0.9 : 0.2,
    clearcoatRoughness: 0.12,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.45, metalness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a2834, roughness: 0.12, metalness: 0.75 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1f2022, roughness: 0.92, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.25, metalness: 0.85 });
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xffd27d,
    emissiveIntensity: 0.15,
    roughness: 0.2,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0x9e1d1d,
    emissive: 0xc42121,
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });

  const makeWheel = (radius: number, width: number, x: number, y: number, z: number, isFront: boolean) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const spin = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spin.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    spin.add(rim);
    pivot.add(spin);
    root.add(pivot);
    wheels.push(spin);
    if (isFront) frontPivots.push(pivot);
  };

  if (type === 'enfield' || type === 'splendor' || type === 'bicycle') {
    const wr = spec.wheelRadius;
    const tw = type === 'bicycle' ? 0.06 : 0.16;
    makeWheel(wr, tw, 0, wr, -spec.wheelBase * 0.5, true);
    makeWheel(wr, tw, 0, wr, spec.wheelBase * 0.5, false);

    // Frame tube
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, spec.wheelBase * 0.85), paintMat);
    frame.position.set(0, wr + 0.32, 0);
    frame.castShadow = true;
    body.add(frame);

    if (type !== 'bicycle') {
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.62), paintMat);
      tank.position.set(0, wr + 0.55, -0.2);
      tank.castShadow = true;
      body.add(tank);

      const engine = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.44), rimMat);
      engine.position.set(0, wr + 0.16, 0.02);
      body.add(engine);

      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.05, 8), rimMat);
      exhaust.rotation.x = Math.PI / 2;
      exhaust.position.set(0.22, wr + 0.05, 0.34);
      body.add(exhaust);

      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.14, 12), lightMat);
      head.rotation.x = Math.PI / 2;
      head.position.set(0, wr + 0.55, -spec.wheelBase * 0.48);
      body.add(head);
      headlightMeshes.push(head);
    }

    // Seat
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.68), new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.85 }));
    seat.position.set(0, wr + 0.52, 0.38);
    body.add(seat);

    // Handlebar & fork
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.78, 8), rimMat);
    fork.position.set(0, wr + 0.42, -spec.wheelBase * 0.44);
    fork.rotation.x = 0.24;
    body.add(fork);

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8), rimMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, wr + 0.78, -spec.wheelBase * 0.36);
    body.add(bar);

    return { root, body, wheels, frontPivots, headlightMeshes };
  }

  if (type === 'tractor') {
    // Classic Swaraj / Mahindra farm tractor: tall rear lugged wheels, small front wheels
    const rearR = 0.76;
    const frontR = 0.42;
    makeWheel(frontR, 0.24, -spec.trackWidth * 0.48, frontR, -spec.wheelBase * 0.52, true);
    makeWheel(frontR, 0.24, spec.trackWidth * 0.48, frontR, -spec.wheelBase * 0.52, true);
    makeWheel(rearR, 0.44, -spec.trackWidth * 0.52, rearR, spec.wheelBase * 0.42, false);
    makeWheel(rearR, 0.44, spec.trackWidth * 0.52, rearR, spec.wheelBase * 0.42, false);

    // Hood
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.88, 2.05), paintMat);
    hood.position.set(0, 1.05, -0.35);
    hood.castShadow = true;
    body.add(hood);

    // Engine chassis block
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 2.55), new THREE.MeshStandardMaterial({ color: 0x26282a, roughness: 0.7 }));
    chassis.position.set(0, 0.62, 0.05);
    body.add(chassis);

    // Vertical exhaust pipe
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 1.15, 8), new THREE.MeshStandardMaterial({ color: 0x2d2d2d, roughness: 0.6, metalness: 0.7 }));
    exhaust.position.set(0.32, 1.85, -0.78);
    body.add(exhaust);

    // Rear mudguards
    for (const s of [-1, 1]) {
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 1.45), trimMat);
      guard.position.set(s * spec.trackWidth * 0.52, rearR * 2 + 0.06, spec.wheelBase * 0.42);
      body.add(guard);
    }

    // Driver seat & sun canopy
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.25, 0.52), tireMat);
    seat.position.set(0, 1.38, 0.88);
    body.add(seat);

    for (const sx of [-0.66, 0.66]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 6), rimMat);
      post.position.set(sx, 1.85, 0.9);
      body.add(post);
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.12, 1.65), trimMat);
    canopy.position.set(0, 2.52, 0.85);
    canopy.castShadow = true;
    body.add(canopy);

    // Front headlights
    for (const hx of [-0.52, 0.52]) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 10), lightMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(hx, 1.18, -1.4);
      body.add(lamp);
      headlightMeshes.push(lamp);
    }
    return { root, body, wheels, frontPivots, headlightMeshes };
  }

  // 4-wheel SUVs, Cars, Bus, Truck
  const wr = spec.wheelRadius;
  const tw = type === 'bus' || type === 'truck' ? 0.4 : 0.28;
  makeWheel(wr, tw, -spec.trackWidth * 0.5, wr, -spec.wheelBase * 0.5, true);
  makeWheel(wr, tw, spec.trackWidth * 0.5, wr, -spec.wheelBase * 0.5, true);
  makeWheel(wr, tw, -spec.trackWidth * 0.5, wr, spec.wheelBase * 0.5, false);
  makeWheel(wr, tw, spec.trackWidth * 0.5, wr, spec.wheelBase * 0.5, false);

  if (type === 'bus') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(spec.bodyWidth, 2.35, spec.bodyLength), paintMat);
    hull.position.set(0, wr + 1.18, 0);
    hull.castShadow = true;
    body.add(hull);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(spec.bodyWidth + 0.04, 0.42, spec.bodyLength + 0.04), trimMat);
    stripe.position.set(0, wr + 0.72, 0);
    body.add(stripe);

    const winBand = new THREE.Mesh(new THREE.BoxGeometry(spec.bodyWidth + 0.05, 0.85, spec.bodyLength * 0.86), glassMat);
    winBand.position.set(0, wr + 1.62, 0);
    body.add(winBand);

    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(spec.bodyWidth * 0.88, 1.0, 0.08), glassMat);
    frontGlass.position.set(0, wr + 1.65, -spec.bodyLength * 0.5 - 0.01);
    body.add(frontGlass);

    // Luggage carrier rack on roof
    const rack = new THREE.Mesh(new THREE.BoxGeometry(spec.bodyWidth * 0.84, 0.22, spec.bodyLength * 0.72), rimMat);
    rack.position.set(0, wr + 2.48, 0.2);
    body.add(rack);
  } else if (type === 'truck') {
    // Painted Indian highway truck cab + wooden/steel cargo bed
    const cab = new THREE.Mesh(new THREE.BoxGeometry(spec.bodyWidth, 2.05, 2.35), trimMat);
    cab.position.set(0, wr + 1.12, -spec.bodyLength * 0.5 + 1.2);
    cab.castShadow = true;
    body.add(cab);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(spec.bodyWidth * 0.96, 0.48, 1.35), paintMat);
    crown.position.set(0, wr + 2.32, -spec.bodyLength * 0.5 + 1.05);
    body.add(crown);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(spec.bodyWidth * 0.84, 0.78, 0.08), glassMat);
    wind.position.set(0, wr + 1.5, -spec.bodyLength * 0.5 + 0.01);
    body.add(wind);

    const cargo = new THREE.Mesh(new THREE.BoxGeometry(spec.bodyWidth, 1.95, spec.bodyLength - 2.55), paintMat);
    cargo.position.set(0, wr + 1.3, 1.15);
    cargo.castShadow = true;
    body.add(cargo);
  } else {
    // SUV / Sedan / MPV composite silhouette
    const lowerH = type === 'thar' || type === 'scorpio' ? 0.8 : 0.62;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(spec.bodyWidth, lowerH, spec.bodyLength), paintMat);
    lower.position.set(0, wr + lowerH * 0.48, 0);
    lower.castShadow = true;
    body.add(lower);

    const cabinLen = type === 'dzire' ? spec.bodyLength * 0.52 : type === 'ertiga' ? spec.bodyLength * 0.68 : spec.bodyLength * 0.62;
    const cabinH = type === 'dzire' ? 0.56 : 0.72;
    const cabinZ = type === 'thar' ? 0.35 : type === 'dzire' ? 0.1 : 0.25;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(spec.bodyWidth * 0.88, cabinH, cabinLen),
      type === 'thar' ? trimMat : paintMat,
    );
    cabin.position.set(0, wr + lowerH + cabinH * 0.42, cabinZ);
    cabin.castShadow = true;
    body.add(cabin);

    const glassBand = new THREE.Mesh(
      new THREE.BoxGeometry(spec.bodyWidth * 0.9, cabinH * 0.72, cabinLen * 0.88),
      glassMat,
    );
    glassBand.position.set(0, wr + lowerH + cabinH * 0.4, cabinZ);
    body.add(glassBand);

    // Roof rails for Scorpio / Ertiga
    if (type === 'scorpio' || type === 'ertiga') {
      for (const rx of [-spec.bodyWidth * 0.34, spec.bodyWidth * 0.34]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, cabinLen * 0.78), rimMat);
        rail.position.set(rx, wr + lowerH + cabinH + 0.02, cabinZ);
        body.add(rail);
      }
    }

    // Rear spare wheel on Mahindra Thar & Scorpio
    if (type === 'thar' || type === 'scorpio') {
      const spare = new THREE.Mesh(new THREE.CylinderGeometry(wr * 0.88, wr * 0.88, 0.24, 14), tireMat);
      spare.rotation.x = Math.PI / 2;
      spare.position.set(0, wr + lowerH * 0.78, spec.bodyLength * 0.5 + 0.1);
      body.add(spare);
    }

    // Front & rear rugged bumpers + side mirrors
    const bumperMat = new THREE.MeshStandardMaterial({ color: 0x202224, roughness: 0.78, metalness: 0.2 });
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(spec.bodyWidth * 1.04, 0.22, 0.22), bumperMat);
    frontBumper.position.set(0, wr + 0.16, -spec.bodyLength * 0.5 - 0.08);
    body.add(frontBumper);
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(spec.bodyWidth * 1.02, 0.22, 0.2), bumperMat);
    rearBumper.position.set(0, wr + 0.18, spec.bodyLength * 0.5 + 0.08);
    body.add(rearBumper);

    for (const s of [-1, 1]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.12), bumperMat);
      mirror.position.set(s * (spec.bodyWidth * 0.5 + 0.08), wr + lowerH + 0.18, -cabinLen * 0.3 + cabinZ);
      body.add(mirror);
      // Fender flares above wheels
      for (const fz of [-spec.wheelBase * 0.5, spec.wheelBase * 0.5]) {
        const flare = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, wr * 1.85), bumperMat);
        flare.position.set(s * (spec.bodyWidth * 0.5 + 0.01), wr * 1.88, fz);
        body.add(flare);
      }
    }

    // Front grille chrome bar & number plate
    const grille = new THREE.Mesh(new THREE.BoxGeometry(spec.bodyWidth * 0.56, 0.34, 0.08), rimMat);
    grille.position.set(0, wr + lowerH * 0.55, -spec.bodyLength * 0.5 - 0.02);
    body.add(grille);
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.12, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.4 }),
    );
    plate.position.set(0, wr + 0.16, -spec.bodyLength * 0.5 - 0.2);
    body.add(plate);
  }

  // Headlights & Taillights
  const lampY = wr + 0.52;
  for (const hx of [-spec.bodyWidth * 0.36, spec.bodyWidth * 0.36]) {
    const hl = new THREE.Mesh(
      type === 'thar'
        ? new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12)
        : new THREE.BoxGeometry(0.28, 0.16, 0.08),
      lightMat,
    );
    if (type === 'thar') hl.rotation.x = Math.PI / 2;
    hl.position.set(hx, lampY, -spec.bodyLength * 0.5 - 0.03);
    body.add(hl);
    headlightMeshes.push(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.08), tailMat);
    tl.position.set(hx, lampY + 0.12, spec.bodyLength * 0.5 + 0.02);
    body.add(tl);
  }

  return { root, body, wheels, frontPivots, headlightMeshes };
}
