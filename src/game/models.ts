import * as THREE from 'three';
import type { ProceduralTexturePack } from './textures';

export interface AnimatedActorRefs {
  group: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
}

function addShadowDisc(parent: THREE.Group, tex: THREE.CanvasTexture, radius: number, y = 0.03): void {
  const geo = new THREE.CircleGeometry(radius, 18);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.75,
  });
  const disc = new THREE.Mesh(geo, mat);
  disc.position.y = y;
  parent.add(disc);
}

// Traditional Chhattisgarh mud house with Khapra tiled gable roof & wooden verandah
export function buildMudHouse(tex: ProceduralTexturePack, width = 7.4, depth = 5.6, height = 3.2): THREE.Group {
  const g = new THREE.Group();

  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x7b3d25, roughness: 0.92, metalness: 0.0 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.mudWall, roughness: 0.88, metalness: 0.0 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.khapraRoof, roughness: 0.72, metalness: 0.02 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b321e, roughness: 0.82, metalness: 0.0 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x2f4d5e, roughness: 0.65, metalness: 0.08 });

  // Raised laterite plinth (chabutra)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 1.4, 0.45, depth + 2.4), plinthMat);
  plinth.position.set(0, 0.225, 0.6);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Main mud walls
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  body.position.set(0, 0.45 + height / 2, -0.3);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Sloped double-pitched Khapra roof
  const roofSlopeGeo = new THREE.BoxGeometry(width + 1.8, 0.22, depth * 0.68);
  const frontRoof = new THREE.Mesh(roofSlopeGeo, roofMat);
  frontRoof.position.set(0, 0.45 + height + 0.55, 1.15);
  frontRoof.rotation.x = 0.42;
  frontRoof.castShadow = true;
  frontRoof.receiveShadow = true;
  g.add(frontRoof);

  const backRoof = new THREE.Mesh(roofSlopeGeo, roofMat);
  backRoof.position.set(0, 0.45 + height + 0.55, -1.65);
  backRoof.rotation.x = -0.42;
  backRoof.castShadow = true;
  backRoof.receiveShadow = true;
  g.add(backRoof);

  // Ridge beam
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, width + 1.9, 8), woodMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, 0.45 + height + 1.38, -0.25);
  g.add(ridge);

  // Verandah wooden pillars
  const postGeo = new THREE.CylinderGeometry(0.11, 0.13, height - 0.15, 7);
  for (const px of [-width * 0.42, -width * 0.14, width * 0.14, width * 0.42]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(px, 0.45 + (height - 0.15) / 2, depth * 0.5 + 0.55);
    post.castShadow = true;
    g.add(post);
  }

  // Painted wooden door + jamb frame + shuttered windows
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.25, 0.18), woodMat);
  doorFrame.position.set(0, 0.45 + 1.12, depth * 0.5 - 0.28);
  g.add(doorFrame);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.08, 0.14), doorMat);
  door.position.set(0, 0.45 + 1.04, depth * 0.5 - 0.22);
  g.add(door);

  for (const wx of [-width * 0.3, width * 0.3]) {
    const wFrame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 0.18), woodMat);
    wFrame.position.set(wx, 0.45 + 1.7, depth * 0.5 - 0.28);
    g.add(wFrame);
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.84, 0.12), doorMat);
    shutter.position.set(wx, 0.45 + 1.7, depth * 0.5 - 0.21);
    g.add(shutter);
  }

  // Verandah step & earthen water pot
  const step = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 0.6), plinthMat);
  step.position.set(0, 0.11, depth * 0.5 + 1.75);
  g.add(step);

  const pot = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xa44b2c, roughness: 0.78 }),
  );
  pot.position.set(width * 0.36, 0.7, depth * 0.5 + 0.25);
  g.add(pot);

  return g;
}

export function buildTribalHut(tex: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.tribalWall, roughness: 0.9 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0xa68952, roughness: 0.95 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x452d1a, roughness: 0.85 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.36, 12), woodMat);
  base.position.y = 0.18;
  g.add(base);

  const walls = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.95, 2.6, 12), wallMat);
  walls.position.y = 0.36 + 1.3;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.9, 2.5, 14), thatchMat);
  roof.position.y = 0.36 + 2.6 + 1.05;
  roof.castShadow = true;
  g.add(roof);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xd9a040, roughness: 0.4, metalness: 0.4 }),
  );
  finial.position.y = 5.35;
  g.add(finial);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.85, 0.24), woodMat);
  door.position.set(0, 1.25, 2.86);
  g.add(door);

  return g;
}

export function buildBrickHouse(tex: ProceduralTexturePack, twoStorey = false): THREE.Group {
  const g = new THREE.Group();
  const brickMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.brickWall, roughness: 0.85 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xeadfc8, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x3b6070, roughness: 0.62 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x2a4654, roughness: 0.18, metalness: 0.6 });
  const h = twoStorey ? 6.6 : 3.6;
  const w = twoStorey ? 9.6 : 7.6;
  const d = twoStorey ? 7.2 : 6.0;

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, 0.5, d + 2.0), trimMat);
  plinth.position.set(0, 0.25, 0.4);
  plinth.receiveShadow = true;
  g.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), twoStorey ? plasterMat : brickMat);
  body.position.set(0, 0.5 + h / 2, -0.2);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Flat concrete slab & parapet wall (iconic rural Indian house silhouette)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.28, d + 1.2), trimMat);
  slab.position.set(0, 0.5 + h + 0.14, 0.0);
  slab.castShadow = true;
  g.add(slab);

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.7, 0.24), plasterMat);
  parapet.position.set(0, 0.5 + h + 0.6, d * 0.5 + 0.45);
  g.add(parapet);

  // Door + porch canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 1.8), trimMat);
  canopy.position.set(0, 3.0, d * 0.5 + 0.65);
  g.add(canopy);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.2, 0.18), new THREE.MeshStandardMaterial({ color: 0x5c361e, roughness: 0.7 }));
  door.position.set(0, 1.6, d * 0.5 - 0.18);
  g.add(door);

  // Windows
  const floors = twoStorey ? [2.1, 5.2] : [2.1];
  for (const fy of floors) {
    for (const wx of [-w * 0.3, w * 0.3]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.1, 0.18), glassMat);
      win.position.set(wx, fy, d * 0.5 - 0.16);
      g.add(win);
    }
  }

  // Rooftop water tank (classic authentic Indian detail)
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 1.15, 12),
    new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.5 }),
  );
  tank.position.set(-w * 0.28, 0.5 + h + 0.85, -d * 0.25);
  tank.castShadow = true;
  g.add(tank);

  return g;
}

export function buildSirpurTemple(tex: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.sirpurBrick, roughness: 0.82 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8d6c52, roughness: 0.88 });

  // Stepped platform
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 18), stoneMat);
  p1.position.y = 0.7;
  p1.receiveShadow = true;
  p1.castShadow = true;
  g.add(p1);

  // Staircase on +Z face
  for (let i = 0; i < 4; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.32, 0.8), stoneMat);
    step.position.set(0, 0.16 + i * 0.32, 9.2 + (3 - i) * 0.75);
    g.add(step);
  }

  // Sanctuary base (Garbhagriha)
  const sanctum = new THREE.Mesh(new THREE.BoxGeometry(8.8, 6.2, 8.8), mat);
  sanctum.position.set(0, 1.4 + 3.1, -1.8);
  sanctum.castShadow = true;
  sanctum.receiveShadow = true;
  g.add(sanctum);

  // Stepped curvilinear Shikhara tower
  const tiers = [
    { w: 7.4, h: 2.8, y: 9.0 },
    { w: 5.9, h: 2.6, y: 11.7 },
    { w: 4.5, h: 2.4, y: 14.2 },
    { w: 3.1, h: 2.1, y: 16.45 },
    { w: 1.9, h: 1.4, y: 18.2 },
  ];
  for (const t of tiers) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.w), mat);
    block.position.set(0, t.y, -1.8);
    block.castShadow = true;
    g.add(block);
  }

  // Amalaka crown
  const amalaka = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.32, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xb06b42, roughness: 0.72 }),
  );
  amalaka.rotation.x = Math.PI / 2;
  amalaka.position.set(0, 19.25, -1.8);
  g.add(amalaka);

  // Mandapa pillared porch
  for (const px of [-3.2, -1.1, 1.1, 3.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 4.4, 8), stoneMat);
    col.position.set(px, 1.4 + 2.2, 5.2);
    col.castShadow = true;
    g.add(col);
  }
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.55, 5.8), stoneMat);
  porchRoof.position.set(0, 1.4 + 4.6, 4.6);
  g.add(porchRoof);

  // Dark inner doorway
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 3.6, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.95 }),
  );
  door.position.set(0, 1.4 + 1.8, 2.68);
  g.add(door);

  return g;
}

export function buildGhadiChowk(): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xdccbb0, roughness: 0.78 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x8d4a2d, roughness: 0.72 });
  const dialMat = new THREE.MeshStandardMaterial({
    color: 0xfef8e6,
    emissive: 0xffe49c,
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.4, 1.2, 16), accentMat);
  plinth.position.y = 0.6;
  plinth.receiveShadow = true;
  g.add(plinth);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(4.4, 13.5, 4.4), baseMat);
  shaft.position.y = 1.2 + 6.75;
  shaft.castShadow = true;
  g.add(shaft);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.9, 5.2), accentMat);
  collar.position.y = 14.8;
  g.add(collar);

  const clockBox = new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.0, 4.6), baseMat);
  clockBox.position.y = 17.2;
  clockBox.castShadow = true;
  g.add(clockBox);

  // 4 Clock faces
  for (let i = 0; i < 4; i++) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(1.4, 18), dialMat);
    const a = (i * Math.PI) / 2;
    face.position.set(Math.sin(a) * 2.34, 17.2, Math.cos(a) * 2.34);
    face.rotation.y = a;
    g.add(face);
  }

  const dome = new THREE.Mesh(new THREE.ConeGeometry(3.2, 4.4, 8), accentMat);
  dome.position.y = 21.4;
  dome.castShadow = true;
  g.add(dome);

  return g;
}

export function buildTeaStall(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 });
  const tarp = new THREE.MeshStandardMaterial({ color: 0x2a699e, roughness: 0.72, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ color: 0xb7bcc2, roughness: 0.3, metalness: 0.8 });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.05, 1.8), wood);
  counter.position.y = 0.525;
  counter.castShadow = true;
  g.add(counter);

  for (const px of [-1.7, 1.7]) {
    for (const pz of [-0.75, 0.75]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 6), wood);
      p.position.set(px, 1.35, pz);
      g.add(p);
    }
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 2.8), tarp);
  roof.position.set(0, 2.75, 0.2);
  roof.rotation.x = 0.14;
  roof.castShadow = true;
  g.add(roof);

  // Brass tea kettle
  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.34, 10), metal);
  kettle.position.set(-0.6, 1.22, 0.1);
  g.add(kettle);

  // Wooden bench in front
  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.55), wood);
  bench.position.set(0, 0.48, 2.2);
  g.add(bench);
  for (const bx of [-1.05, 1.05]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.45), wood);
    leg.position.set(bx, 0.24, 2.2);
    g.add(leg);
  }

  return g;
}

export function buildMarketStall(canopyColor = 0xc95232): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x624024, roughness: 0.85 });
  const cloth = new THREE.MeshStandardMaterial({ color: canopyColor, roughness: 0.8 });

  const table = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.85, 1.7), wood);
  table.position.y = 0.425;
  table.castShadow = true;
  g.add(table);

  for (const px of [-1.65, 1.65]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), wood);
    p.position.set(px, 1.3, -0.7);
    g.add(p);
  }
  const awning = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.08, 2.4), cloth);
  awning.position.set(0, 2.55, 0.2);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  g.add(awning);

  // Grain sacks / baskets of produce
  const colors = [0xe8c456, 0xc9422f, 0x4b8738, 0xf2ebe0];
  for (let i = 0; i < 4; i++) {
    const sack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.42, 8),
      new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.88 }),
    );
    sack.position.set(-1.1 + i * 0.74, 1.06, 0.1);
    g.add(sack);
  }
  return g;
}

export function buildHandPump(): THREE.Group {
  const g = new THREE.Group();
  const slabMat = new THREE.MeshStandardMaterial({ color: 0x9e9a92, roughness: 0.92 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2f5e42, roughness: 0.45, metalness: 0.6 });

  const slab = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.0, 0.22, 12), slabMat);
  slab.position.y = 0.11;
  slab.receiveShadow = true;
  g.add(slab);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.25, 10), ironMat);
  post.position.y = 0.22 + 0.625;
  post.castShadow = true;
  g.add(post);

  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.42, 8), ironMat);
  spout.rotation.z = Math.PI / 2.6;
  spout.position.set(0.22, 0.95, 0);
  g.add(spout);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.07, 0.07), ironMat);
  handle.position.set(-0.35, 1.38, 0);
  handle.rotation.z = 0.28;
  g.add(handle);

  // Brass pot (matka) beside hand pump
  const pot = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xc28a2e, roughness: 0.28, metalness: 0.78 }),
  );
  pot.position.set(0.65, 0.46, 0.45);
  g.add(pot);

  return g;
}

export function buildPetrolPump(): THREE.Group {
  const g = new THREE.Group();
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1e5c9e, roughness: 0.45 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xe38424, roughness: 0.45 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf0ede6, roughness: 0.5 });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(14, 0.25, 10), new THREE.MeshStandardMaterial({ color: 0x6f7275, roughness: 0.9 }));
  pad.position.y = 0.125;
  pad.receiveShadow = true;
  g.add(pad);

  for (const px of [-5.2, 5.2]) {
    for (const pz of [-3.4, 3.4]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 5.2, 10), whiteMat);
      col.position.set(px, 2.7, pz);
      col.castShadow = true;
      g.add(col);
    }
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.95, 10.6), canopyMat);
  roof.position.y = 5.6;
  roof.castShadow = true;
  g.add(roof);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(14.7, 0.28, 10.7), accentMat);
  stripe.position.y = 5.25;
  g.add(stripe);

  // Fuel dispenser machines
  for (const dx of [-2.4, 2.4]) {
    const unit = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.0, 0.65), whiteMat);
    unit.position.set(dx, 1.25, 0);
    unit.castShadow = true;
    g.add(unit);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.7), new THREE.MeshStandardMaterial({ color: 0x17314a, emissive: 0x3b8ed6, emissiveIntensity: 0.4 }));
    screen.position.set(dx, 1.65, 0);
    g.add(screen);
  }
  return g;
}

export function buildCharacter(
  shirtColor: string,
  clothColor: string,
  skinTone: string,
  contactShadowTex: THREE.CanvasTexture,
  scale = 1,
): AnimatedActorRefs {
  const group = new THREE.Group();
  addShadowDisc(group, contactShadowTex, 0.48, 0.025);

  const skinMat = new THREE.MeshStandardMaterial({ color: skinTone, roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.88 });
  const clothMat = new THREE.MeshStandardMaterial({ color: clothColor, roughness: 0.9 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1b1714, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 0.85 });

  // Legs pivoted at hip with tapered calves & sandals
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.13, 0.86, 0);
  const lLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.08, 0.82, 10), clothMat);
  lLegMesh.position.y = -0.41;
  lLegMesh.castShadow = true;
  leftLeg.add(lLegMesh);
  const lFoot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.24), shoeMat);
  lFoot.position.set(0, -0.82, -0.04);
  leftLeg.add(lFoot);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.13, 0.86, 0);
  const rLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.08, 0.82, 10), clothMat);
  rLegMesh.position.y = -0.41;
  rLegMesh.castShadow = true;
  rightLeg.add(rLegMesh);
  const rFoot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.24), shoeMat);
  rFoot.position.set(0, -0.82, -0.04);
  rightLeg.add(rFoot);
  group.add(rightLeg);

  // Rounded kurta / shirt torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.64, 10), shirtMat);
  torso.scale.set(1.06, 1, 0.72);
  torso.position.y = 1.18;
  torso.castShadow = true;
  group.add(torso);

  // Neck & shoulder yoke
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.14, 8), skinMat);
  neck.position.y = 1.54;
  group.add(neck);

  // Sleeved upper arms pivoted at shoulders
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.27, 1.43, 0);
  const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.072, 0.24, 8), shirtMat);
  lSleeve.position.y = -0.1;
  leftArm.add(lSleeve);
  const lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.38, 8), skinMat);
  lArmMesh.position.y = -0.34;
  leftArm.add(lArmMesh);
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.27, 1.43, 0);
  const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.072, 0.24, 8), shirtMat);
  rSleeve.position.y = -0.1;
  rightArm.add(rSleeve);
  const rArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.38, 8), skinMat);
  rArmMesh.position.y = -0.34;
  rightArm.add(rArmMesh);
  group.add(rightArm);

  // Head + hair cap
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 12), skinMat);
  head.position.y = 1.72;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.194, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
  hair.position.set(0, 1.75, 0.02);
  group.add(hair);

  group.scale.setScalar(scale);
  return { group, leftLeg, rightLeg, leftArm, rightArm };
}

export function buildAnimal(
  kind: 'cow' | 'buffalo' | 'goat' | 'dog' | 'chicken',
  contactShadowTex: THREE.CanvasTexture,
): THREE.Group {
  const g = new THREE.Group();

  const specs = {
    cow: { color: 0xcbbba0, spot: 0x7c5b3e, body: [0.68, 0.65, 1.48], legH: 0.72, legR: 0.08, headR: 0.24, horns: true, shadow: 0.85 },
    buffalo: { color: 0x353230, spot: 0x242120, body: [0.78, 0.72, 1.56], legH: 0.7, legR: 0.095, headR: 0.26, horns: true, shadow: 0.92 },
    goat: { color: 0x7c5a40, spot: 0x4e3726, body: [0.34, 0.36, 0.78], legH: 0.42, legR: 0.045, headR: 0.14, horns: true, shadow: 0.45 },
    dog: { color: 0x9c6c3f, spot: 0x5c3a1d, body: [0.28, 0.28, 0.68], legH: 0.32, legR: 0.04, headR: 0.14, horns: false, shadow: 0.4 },
    chicken: { color: 0xc94926, spot: 0x8f2e16, body: [0.22, 0.2, 0.32], legH: 0.16, legR: 0.02, headR: 0.08, horns: false, shadow: 0.22 },
  }[kind];

  addShadowDisc(g, contactShadowTex, specs.shadow, 0.025);
  const mat = new THREE.MeshStandardMaterial({ color: specs.color, roughness: 0.9 });
  const spotMat = new THREE.MeshStandardMaterial({ color: specs.spot, roughness: 0.92 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x241f1c, roughness: 0.88 });

  // Rounded barrel torso
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(specs.body[0] * 0.48, specs.body[0] * 0.48, specs.body[2], 10),
    mat,
  );
  body.rotation.x = Math.PI / 2;
  body.position.y = specs.legH + specs.body[1] * 0.44;
  body.castShadow = true;
  g.add(body);

  if (kind === 'cow') {
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(specs.body[0] * 0.86, 0.28, 0.56), spotMat);
    saddle.position.set(0, body.position.y + specs.body[1] * 0.32, 0.05);
    g.add(saddle);
  }

  // Legs
  const lx = specs.body[0] * 0.32;
  const lz = specs.body[2] * 0.36;
  const positions =
    kind === 'chicken'
      ? [[-0.07, 0], [0.07, 0]]
      : [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]];
  for (const [px, pz] of positions) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(specs.legR, specs.legR * 0.72, specs.legH, 6), mat);
    leg.position.set(px, specs.legH / 2, pz);
    g.add(leg);
  }

  // Head + snout + tail
  const head = new THREE.Mesh(new THREE.SphereGeometry(specs.headR, 10, 8), mat);
  head.position.set(0, specs.legH + specs.body[1] * 0.82, specs.body[2] * 0.56);
  g.add(head);

  if (kind !== 'chicken') {
    const snout = new THREE.Mesh(new THREE.BoxGeometry(specs.headR * 0.85, specs.headR * 0.65, specs.headR * 0.85), spotMat);
    snout.position.set(0, head.position.y - specs.headR * 0.15, head.position.z + specs.headR * 0.78);
    g.add(snout);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, specs.legH * 0.65, 5), darkMat);
    tail.position.set(0, body.position.y - 0.15, -specs.body[2] * 0.52);
    tail.rotation.x = 0.25;
    g.add(tail);
  }

  if (specs.horns) {
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.035, kind === 'buffalo' ? 0.38 : 0.24, 6), darkMat);
      horn.position.set(s * specs.headR * 0.72, head.position.y + specs.headR * 0.85, head.position.z - 0.04);
      horn.rotation.z = -s * 0.65;
      g.add(horn);
    }
  }
  return g;
}

export function buildBanyanTree(barkTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: 0xffffff, map: barkTex, roughness: 0.92 });
  const leaf = new THREE.MeshStandardMaterial({ color: 0x2f5a26, roughness: 0.85 });

  // Stone village platform (chabutra) under the Banyan
  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.6, 0.55, 10),
    new THREE.MeshStandardMaterial({ color: 0xbfb39d, roughness: 0.92 }),
  );
  platform.position.y = 0.275;
  platform.receiveShadow = true;
  g.add(platform);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.45, 5.2, 10), bark);
  trunk.position.y = 2.9;
  trunk.castShadow = true;
  g.add(trunk);

  // Aerial roots
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6 + 0.3;
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 5.0, 6), bark);
    root.position.set(Math.cos(a) * 2.8, 2.5, Math.sin(a) * 2.8);
    root.castShadow = true;
    g.add(root);
  }

  // Broad multi-puff canopy
  const puffs = [
    [0, 7.6, 0, 5.2],
    [3.4, 6.4, 1.6, 3.6],
    [-3.2, 6.6, 1.2, 3.8],
    [1.4, 6.8, -3.1, 3.6],
    [-2.1, 6.5, -2.8, 3.4],
  ];
  for (const [x, y, z, r] of puffs) {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leaf);
    crown.scale.y = 0.62;
    crown.position.set(x, y, z);
    crown.castShadow = true;
    g.add(crown);
  }

  return g;
}

export function buildBambooClump(): THREE.Group {
  const g = new THREE.Group();
  const stalkMat = new THREE.MeshStandardMaterial({ color: 0x62803c, roughness: 0.65 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x456b2e, roughness: 0.8 });
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7;
    const r = 0.25 + (i % 2) * 0.4;
    const h = 7.5 + (i % 3) * 2.1;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, h, 6), stalkMat);
    stalk.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r);
    stalk.rotation.z = (Math.random() - 0.5) * 0.14;
    stalk.rotation.x = (Math.random() - 0.5) * 0.14;
    stalk.castShadow = true;
    g.add(stalk);

    const tuft = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 6), leafMat);
    tuft.position.set(stalk.position.x, h, stalk.position.z);
    g.add(tuft);
  }
  return g;
}
