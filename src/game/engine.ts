import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createProceduralTextures, type ProceduralTexturePack } from './textures';
import {
  buildAnimal,
  buildBambooClump,
  buildBanyanTree,
  buildBrickHouse,
  buildCharacter,
  buildGhadiChowk,
  buildHandPump,
  buildMarketStall,
  buildMudHouse,
  buildPetrolPump,
  buildSirpurTemple,
  buildTeaStall,
  buildTribalHut,
  type AnimatedActorRefs,
} from './models';
import { buildVehicleMesh, type VehicleRig } from './vehicles';
import { VillageAudioEngine } from './audio';
import {
  CHITRAKOTE_FALL,
  DEFAULT_CROP_PLOTS,
  DEFAULT_INVENTORY,
  FESTIVALS,
  FISHING_SPOTS,
  HOUSE_TIERS,
  INITIAL_OWNED_VEHICLES,
  LOCATIONS,
  MISSIONS,
  MOHLA_LAKE,
  NPC_PROFILES,
  RESOURCE_NODES,
  ROADS,
  TIRATHGARH_FALL,
  VEHICLE_SPECS,
  findNearestLocation,
  getLocationById,
  getRoadFactor,
  getSeasonForDay,
  getVehicleSpec,
  groundHeightAt,
} from './worldData';
import {
  advanceCropGrowth,
  buyVehicle,
  computeGear,
  harvestCropPlot,
  nextCameraMode,
  plantCropPlot,
  rollFishCatch,
  stepPlayerMovement,
  stepVehiclePhysics,
  tradeInventoryItem,
  upgradeHouse,
  wrapAngle,
} from './physics';
import type {
  ActiveModal,
  CameraMode,
  CropPlotState,
  DialogueState,
  GameMode,
  HudSnapshot,
  InteractionPrompt,
  InventoryItem,
  LocationId,
  MinimapEntity,
  MissionProgress,
  PlayerState,
  SaveData,
  SeasonType,
  VehicleState,
  VehicleType,
  WeatherType,
} from './types';

const SAVE_KEY = 'chhattisgarh_village_life_v1';

// Pre-allocated scratch vectors (zero GC in animation loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _euler = new THREE.Euler();

export class ChhattisgarhWorldEngine {
  private container: HTMLElement;
  private onHudUpdate: (snap: HudSnapshot) => void;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;
  private tex!: ProceduralTexturePack;
  private audio = new VillageAudioEngine();

  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudTimer = 0;
  private disposed = false;

  // Lighting & Sky
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private sunDisc!: THREE.Mesh;
  private skyMat!: THREE.ShaderMaterial;
  private lightningTimer = 6;
  private lightningFlash = 0;
  private rainPoints!: THREE.Points;
  private mistPoints!: THREE.Points;
  private birds: THREE.Group[] = [];
  private waterfallMeshes: THREE.Mesh[] = [];
  private waterPlanes: THREE.Mesh[] = [];
  private fireflies!: THREE.Points;
  private festivalBonfire!: THREE.Group;

  // Game State
  private mode: GameMode = 'title';
  private cameraMode: CameraMode = 'third';
  private cameraYaw = 0;
  private cameraPitch = 0.24;
  private weather: WeatherType = 'clear';
  private season: SeasonType = 'Spring';
  private day = 1;
  private hour = 16.4; // Golden afternoon light for rich first frame
  private festivalActive = false;
  private festivalIdx = 0;

  private player: PlayerState = {
    x: 0,
    y: groundHeightAt(0, 12),
    z: 12,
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
    money: 2800,
    vehicleId: null,
    walkPhase: 0,
    squashY: 1,
  };
  private playerRig!: AnimatedActorRefs;

  private houseTier = 1;
  private houseGroup = new THREE.Group();
  private ownedVehicles: VehicleType[] = [...INITIAL_OWNED_VEHICLES];
  private vehicles: VehicleState[] = [];
  private vehicleRigs = new Map<string, VehicleRig>();
  private npcActors: { id: string; actor: AnimatedActorRefs; homeX: number; homeZ: number; phase: number; wander: boolean }[] = [];
  private animals: { mesh: THREE.Group; homeX: number; homeZ: number; angle: number; speed: number; radius: number }[] = [];
  private cricketBall!: THREE.Mesh;
  private cricketKids: AnimatedActorRefs[] = [];
  private ambientTraffic: { rig: VehicleRig; t: number; speed: number; loop: 'highway' | 'village' }[] = [];

  private cropPlots: CropPlotState[] = DEFAULT_CROP_PLOTS.map((p) => ({ ...p }));
  private cropMeshes = new Map<string, THREE.Group>();
  private inventory: InventoryItem[] = DEFAULT_INVENTORY.map((i) => ({ ...i }));
  private missions: MissionProgress[] = MISSIONS.map((m, idx) => ({
    id: m.id,
    status: idx === 0 ? 'active' : 'available',
    progress: 0,
  }));
  private visitedLocations = new Set<LocationId>(['rajnandgaon']);

  private fishCaught = 0;
  private riceHarvested = 0;
  private resourcesCollected = 0;
  private resourceCooldowns = new Map<string, number>();

  private currentPrompt: InteractionPrompt | null = null;
  private dialogue: DialogueState | null = null;
  private modal: ActiveModal = { type: 'none' };
  private toast: string | null = null;
  private toastTimer = 0;
  private cameraTrauma = 0;
  private hasSave = false;

  // Input state
  private keys = new Set<string>();
  private jumpQueued = false;
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private resizeObserver: ResizeObserver | null = null;

  constructor(container: HTMLElement, onHudUpdate: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.detectSoftwareGl();
    this.checkSavedState();
    this.initRendererAndScene();
    this.buildSkyAndLights();
    this.buildTerrainAndWater();
    this.buildRoads();
    this.buildLocationsAndProps();
    this.buildForestInstanced();
    this.buildDynamicWeatherAndBirds();
    this.buildPlayerAndVehicles();
    this.buildNpcsAndVillageLife();
    this.buildCropPlots();
    this.updateHouseMesh();
    this.bindEvents();
    this.syncLighting();
    this.emitHud();

    // Check ?autostart=1 for direct gameplay entry
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1') {
      this.startGame();
    } else {
      document.body.dataset.state = 'title';
    }

    this.lastTime = performance.now();
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.loop();
  }

  private detectSoftwareGl(): void {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) {
        this.isSoftwareGl = true;
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      this.isSoftwareGl = true;
    }
  }

  private initRendererAndScene(): void {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9fc5e2);
    this.scene.fog = new THREE.FogExp2(0xbad1dc, 0.0038);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.25, 900);
    // Start camera immediately at elevated scenic village vista so frame 1 is never underground
    this.camera.position.set(-22, 14.5, 36);
    this.camera.lookAt(4, 3.8, -8);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'world-canvas');
    this.container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.tex = createProceduralTextures(this.renderer);
  }

  private buildSkyAndLights(): void {
    // Procedural atmospheric gradient sky dome
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x3a73b8) },
        horizonColor: { value: new THREE.Color(0xdccbb2) },
        bottomColor: { value: new THREE.Color(0x4e5f3d) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = h >= 0.0
            ? mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.52))
            : mix(horizonColor, bottomColor, pow(clamp(-h * 2.0, 0.0, 1.0), 0.7));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(680, 24, 16), this.skyMat);
    this.scene.add(skyDome);

    // Warm sun / moon disc
    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(14, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe9b5, fog: false }),
    );
    this.scene.add(this.sunDisc);

    // Warm/cool lighting rig (1 shadow-casting directional key light)
    this.hemiLight = new THREE.HemisphereLight(0x9bc4e8, 0x5c4c32, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffdfb0, 1.9);
    this.sunLight.position.set(80, 65, 50);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    const d = 95;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
  }

  private buildTerrainAndWater(): void {
    const size = 760;
    const segs = 128;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const cGrass = new THREE.Color(0x4e7434);
    const cPaddy = new THREE.Color(0x5c8b36);
    const cForest = new THREE.Color(0x365529);
    const cLaterite = new THREE.Color(0x945b38);
    const cHill = new THREE.Color(0x495b3c);
    const cRock = new THREE.Color(0x6e6256);
    const cRiverBed = new THREE.Color(0x5c5340);
    const cCity = new THREE.Color(0x7c7a72);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = groundHeightAt(x, z);
      pos.setY(i, h);

      const dist = Math.hypot(x, z);
      const road = getRoadFactor(x, z);
      if (h < 0.15) {
        tmp.copy(cRiverBed);
      } else if (Math.hypot(x - 34, z + 156) < 42) {
        tmp.copy(cCity);
      } else if (x > 16 && x < 54 && z > 10 && z < 52) {
        tmp.copy(cPaddy);
      } else if (Math.hypot(x + 70, z + 105) < 34) {
        tmp.copy(cPaddy).lerp(cGrass, 0.25);
      } else if (z > 65) {
        tmp.copy(cForest);
      } else if (dist > 220) {
        tmp.copy(h > 22 ? cRock : cHill);
      } else {
        tmp.copy(cGrass).lerp(cLaterite, Math.max(0, Math.sin(x * 0.04) * Math.cos(z * 0.03) * 0.35));
      }

      // Blend red laterite shoulder along dirt roads
      if (road.kind === 'dirt' && road.blend > 0) {
        tmp.lerp(cLaterite, road.blend * 0.72);
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.tex.terrainDetail,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.0,
    });
    const terrain = new THREE.Mesh(geo, terrainMat);
    terrain.receiveShadow = true;
    this.scene.add(terrain);

    // Water surfaces
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x2b8288,
      map: this.tex.waterRipple,
      roughness: 0.14,
      metalness: 0.18,
      transparent: true,
      opacity: 0.86,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1,
    });

    const addWaterDisc = (x: number, y: number, z: number, rx: number, rz: number) => {
      const wg = new THREE.CircleGeometry(1, 24);
      wg.rotateX(-Math.PI / 2);
      const wm = new THREE.Mesh(wg, waterMat);
      wm.scale.set(rx, 1, rz);
      wm.position.set(x, y, z);
      this.scene.add(wm);
      this.waterPlanes.push(wm);
    };

    // Chitrakote Plunge Pool & Indravati River
    addWaterDisc(CHITRAKOTE_FALL.x + 12, -1.1, CHITRAKOTE_FALL.z, 24, 24);
    const indraRiver = new THREE.Mesh(new THREE.PlaneGeometry(118, 22), waterMat);
    indraRiver.rotation.x = -Math.PI / 2;
    indraRiver.position.set(-164, -1.1, -22);
    this.scene.add(indraRiver);
    this.waterPlanes.push(indraRiver);

    // Tirathgarh Plunge Pool
    addWaterDisc(TIRATHGARH_FALL.x + 10, -1.2, TIRATHGARH_FALL.z, 19, 19);

    // Mohla Lotus Pond + lotus pads
    addWaterDisc(MOHLA_LAKE.x, 0.45, MOHLA_LAKE.z, MOHLA_LAKE.radius, MOHLA_LAKE.radius);
    const padMat = new THREE.MeshStandardMaterial({ color: 0x3f7b35, roughness: 0.7 });
    const lotusMat = new THREE.MeshStandardMaterial({ color: 0xe384a2, roughness: 0.5 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 6 + (i % 4) * 4.5;
      const lx = MOHLA_LAKE.x + Math.cos(a) * r;
      const lz = MOHLA_LAKE.z + Math.sin(a) * r;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.06, 10), padMat);
      pad.position.set(lx, 0.5, lz);
      this.scene.add(pad);
      if (i % 3 === 0) {
        const flower = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.35, 6), lotusMat);
        flower.rotation.x = Math.PI;
        flower.position.set(lx, 0.66, lz);
        this.scene.add(flower);
      }
    }

    // Mahanadi River east of Sirpur
    const mahanadi = new THREE.Mesh(new THREE.PlaneGeometry(36, 280), waterMat);
    mahanadi.rotation.x = -Math.PI / 2;
    mahanadi.position.set(166, -0.35, -50);
    this.scene.add(mahanadi);
    this.waterPlanes.push(mahanadi);

    // Chitrakote Waterfall cascading curtains (horseshoe rock ledge)
    this.buildWaterfall(CHITRAKOTE_FALL.x, CHITRAKOTE_FALL.z, CHITRAKOTE_FALL.width, CHITRAKOTE_FALL.height, -1.1, Math.PI / 2, true);
    // Tirathgarh stepped waterfall
    this.buildWaterfall(TIRATHGARH_FALL.x, TIRATHGARH_FALL.z, TIRATHGARH_FALL.width, TIRATHGARH_FALL.height, -1.2, Math.PI / 2, false);
  }

  private buildWaterfall(
    x: number,
    z: number,
    width: number,
    height: number,
    poolY: number,
    rotY: number,
    horseshoe: boolean,
  ): void {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x5c5044, roughness: 0.94 });
    const fallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.tex.waterfallSheet,
      emissive: 0x9cd6dc,
      emissiveIntensity: 0.2,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      roughness: 0.25,
    });

    const g = new THREE.Group();
    g.position.set(x, poolY, z);
    g.rotation.y = rotY;

    // Sculpted layered cliff rock wall backing (no flat rectangular boxes)
    const rockGeo = new THREE.DodecahedronGeometry(1, 1);
    const addRock = (rx: number, ry: number, rz: number, sx: number, sy: number, sz: number, rotY = 0) => {
      const m = new THREE.Mesh(rockGeo, rockMat);
      m.position.set(rx, ry, rz);
      m.scale.set(sx, sy, sz);
      m.rotation.set(0.08, rotY, -0.05);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    };
    addRock(-width * 0.34, height * 0.45, -10.8, width * 0.38, height * 0.62, 7.2, 0.2);
    addRock(width * 0.34, height * 0.46, -10.8, width * 0.38, height * 0.64, 7.2, -0.3);
    addRock(0, height * 0.48, -11.6, width * 0.44, height * 0.64, 6.8, 0.1);

    if (horseshoe) {
      // Rugged horseshoe side cliff ledges curving around the plunge pool
      for (const s of [-1, 1]) {
        addRock(s * (width * 0.52 + 4.5), height * 0.44, 1.5, 7.5, height * 0.58, 11, -s * 0.4);
        addRock(s * (width * 0.58 + 7.5), height * 0.32, 8.5, 6.2, height * 0.42, 8.5, -s * 0.7);
      }
      // 3-panel roaring horseshoe whitewater sheet
      for (let i = -1; i <= 1; i++) {
        const sheet = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.38, height), fallMat);
        sheet.position.set(i * width * 0.34, height * 0.5, i === 0 ? -0.4 : 1.0);
        sheet.rotation.y = -i * 0.28;
        g.add(sheet);
        this.waterfallMeshes.push(sheet);
      }
    } else {
      // Tirathgarh two-step limestone cascade
      addRock(0, height * 0.2, 2.0, width * 0.62, height * 0.28, 5.2, 0.15);
      const upper = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.8, height * 0.55), fallMat);
      upper.position.set(0, height * 0.72, -0.3);
      g.add(upper);
      const lower = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.95, height * 0.48), fallMat);
      lower.position.set(0, height * 0.24, 5.1);
      g.add(lower);
      this.waterfallMeshes.push(upper, lower);

      // Wooden viewpoint footbridge
      const bridge = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.3, 18),
        new THREE.MeshStandardMaterial({ color: 0x6e4728, roughness: 0.88 }),
      );
      bridge.position.set(0, 1.8, 16);
      bridge.rotation.y = Math.PI / 2;
      g.add(bridge);
    }

    // White foam ring at plunge base
    const foam = new THREE.Mesh(
      new THREE.CircleGeometry(width * 0.52, 20),
      new THREE.MeshBasicMaterial({ color: 0xe6f8fa, transparent: true, opacity: 0.55, depthWrite: false }),
    );
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(0, 0.08, horseshoe ? 4.5 : 8.5);
    g.add(foam);

    this.scene.add(g);
  }

  private buildRoads(): void {
    const dirtMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.tex.roadDirt,
      roughness: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const hwyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.tex.roadAsphalt,
      roughness: 0.82,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    for (const r of ROADS) {
      const dx = r.x2 - r.x1;
      const dz = r.z2 - r.z1;
      const len = Math.hypot(dx, dz);
      const segs = Math.max(4, Math.floor(len / 8));
      const geo = new THREE.PlaneGeometry(r.width, len, 1, segs);
      geo.rotateX(-Math.PI / 2);

      // Scale V UV coordinate by segment length so tracks & asphalt dashes stay crisp
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      const vScale = Math.max(1, len / (r.kind === 'highway' ? 18 : 14));
      for (let i = 0; i < uv.count; i++) {
        uv.setY(i, uv.getY(i) * vScale);
      }

      const angle = Math.atan2(dx, dz);
      const midX = (r.x1 + r.x2) * 0.5;
      const midZ = (r.z1 + r.z2) * 0.5;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);

      const pos = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const lz = pos.getZ(i);
        const wx = midX + lx * cos + lz * sin;
        const wz = midZ - lx * sin + lz * cos;
        pos.setXYZ(i, wx, groundHeightAt(wx, wz) + (r.kind === 'highway' ? 0.14 : 0.09), wz);
      }
      geo.computeVertexNormals();
      const baseMat = r.kind === 'highway' ? hwyMat : dirtMat;
      const segTex = (baseMat.map as THREE.CanvasTexture).clone();
      segTex.repeat.set(1, 1);
      segTex.needsUpdate = true;
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: segTex,
          roughness: r.kind === 'highway' ? 0.8 : 0.94,
          polygonOffset: true,
          polygonOffsetFactor: r.kind === 'highway' ? -2 : -1,
          polygonOffsetUnits: r.kind === 'highway' ? -2 : -1,
        }),
      );
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    }
  }

  private placeOnGround(obj: THREE.Object3D, x: number, z: number, yaw = 0, yOffset = 0): void {
    obj.position.set(x, groundHeightAt(x, z) + yOffset, z);
    obj.rotation.y = yaw;
    this.scene.add(obj);
  }

  private buildLocationsAndProps(): void {
    // 1. Rajnandgaon Village Square (Spawn Hub)
    this.placeOnGround(buildBanyanTree(this.tex.salBark), 0, -14, 0);
    this.placeOnGround(buildHandPump(), -10, -4, 0.3);
    this.placeOnGround(buildTeaStall(), -16, -16, 0.85);
    this.placeOnGround(buildMarketStall(0xc95232), -20, 6, 1.5);
    this.placeOnGround(buildMarketStall(0x2f6d99), -20, 13, 1.5);

    // Traditional village houses framing the spawn vista
    const villageHouses: [number, number, number, 'mud' | 'brick'][] = [
      [18, -14, -1.6, 'mud'],
      [26, -4, -1.9, 'mud'],
      [-28, -24, 0.5, 'mud'],
      [-32, 16, 1.55, 'brick'],
      [22, -32, -2.5, 'brick'],
      [-12, 34, 2.9, 'mud'],
    ];
    for (const [x, z, yaw, kind] of villageHouses) {
      this.placeOnGround(kind === 'mud' ? buildMudHouse(this.tex) : buildBrickHouse(this.tex, false), x, z, yaw);
    }

    // Player's upgradeable home plot
    this.houseGroup.position.set(16, groundHeightAt(16, -24), -24);
    this.houseGroup.rotation.y = -2.2;
    this.scene.add(this.houseGroup);

    // Cricket stumps on open village pitch
    const stumpMat = new THREE.MeshStandardMaterial({ color: 0xe6d4a2, roughness: 0.7 });
    for (const sz of [14, 22]) {
      for (const sx of [-0.28, 0, 0.28]) {
        const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.82, 6), stumpMat);
        stump.position.set(-10 + sx, groundHeightAt(-10, sz) + 0.41, sz);
        this.scene.add(stump);
      }
    }
    this.cricketBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xc22b26, roughness: 0.4 }),
    );
    this.scene.add(this.cricketBall);

    // 2. Bastar Tribal Village & Festival Bonfire
    const tribalCoords: [number, number, number][] = [
      [-28, 122, 1.2],
      [-6, 136, 3.0],
      [-26, 142, 0.6],
      [-4, 110, -2.8],
      [-34, 108, 1.9],
    ];
    for (const [x, z, yaw] of tribalCoords) {
      this.placeOnGround(buildTribalHut(this.tex), x, z, yaw);
    }
    // Bastar Devgudi terracotta pillars & bonfire
    this.festivalBonfire = new THREE.Group();
    const fireWoodMat = new THREE.MeshStandardMaterial({ color: 0x452b18, roughness: 0.9 });
    for (let i = 0; i < 4; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.6, 6), fireWoodMat);
      log.rotation.z = Math.PI / 2.2;
      log.rotation.y = (i * Math.PI) / 4;
      log.position.y = 0.25;
      this.festivalBonfire.add(log);
    }
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 1.6, 8),
      new THREE.MeshBasicMaterial({ color: 0xff8b2e }),
    );
    flame.position.y = 0.95;
    flame.name = 'flame';
    this.festivalBonfire.add(flame);
    const fireLight = new THREE.PointLight(0xff8c38, 1.4, 24);
    fireLight.position.y = 1.6;
    this.festivalBonfire.add(fireLight);
    this.placeOnGround(this.festivalBonfire, -18, 126, 0);

    // 3. Sirpur Historical Brick Temple
    this.placeOnGround(buildSirpurTemple(this.tex), 136, -48, -Math.PI / 2);

    // 4. Kanger Valley Limestone Arch & Cave Entrance
    const archMat = new THREE.MeshStandardMaterial({ color: 0x6b6457, roughness: 0.95 });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(11, 3.2, 8, 16, Math.PI), archMat);
    this.placeOnGround(arch, 114, 114, 0.6, 0.2);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      this.placeOnGround(buildBambooClump(), 112 + Math.cos(a) * 20, 112 + Math.sin(a) * 18, a);
    }

    // 5. Ambagarh Chowki & Mohla farmsteads
    this.placeOnGround(buildMudHouse(this.tex, 6.8, 5.2, 3.0), -94, -108, 0.7);
    this.placeOnGround(buildMudHouse(this.tex, 6.4, 4.8, 2.9), -106, -102, 1.1);

    // 6. Raipur City (Ghadi Chowk, Petrol Pump, Dealership, Modern Buildings)
    this.placeOnGround(buildGhadiChowk(), 34, -162, 0);
    this.placeOnGround(buildPetrolPump(), 14, -142, 0);

    const cityMat1 = new THREE.MeshStandardMaterial({ color: 0xd8d0c2, roughness: 0.75 });
    const cityMat2 = new THREE.MeshStandardMaterial({ color: 0xaab4bd, roughness: 0.65 });
    const winMat = new THREE.MeshStandardMaterial({ color: 0x263f54, roughness: 0.18, metalness: 0.65 });
    const cityBlocks: [number, number, number, number, number][] = [
      [62, -172, 14, 15, 11],
      [60, -150, 13, 8, 10], // Vehicle dealership building
      [4, -174, 12, 12, 12],
      [26, -188, 16, 18, 11],
      [48, -188, 13, 14, 11],
    ];
    cityBlocks.forEach(([x, z, w, h, d], idx) => {
      const bg = new THREE.Group();
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), idx % 2 === 0 ? cityMat1 : cityMat2);
      b.position.y = h / 2;
      b.castShadow = true;
      b.receiveShadow = true;
      bg.add(b);
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h * 0.18, d + 0.16), winMat);
      band.position.y = h * 0.6;
      bg.add(band);
      if (idx === 1) {
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(10, 1.8, 0.35),
          new THREE.MeshStandardMaterial({ color: 0xc24028, roughness: 0.4 }),
        );
        sign.position.set(0, h - 0.6, d / 2 + 0.2);
        bg.add(sign);
      }
      this.placeOnGround(bg, x, z, 0);
    });

    // Subtle wooden signposts for major Chhattisgarh landmarks
    const signMat = new THREE.MeshStandardMaterial({ color: 0x4b311d, roughness: 0.85 });
    const boardMat = new THREE.MeshStandardMaterial({ color: 0x1e5c4a, roughness: 0.6 });
    for (const loc of LOCATIONS) {
      if (loc.id === 'rajnandgaon') continue;
      const sg = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 6), signMat);
      pole.position.y = 1.6;
      sg.add(pole);
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.14), boardMat);
      board.position.y = 2.9;
      sg.add(board);
      this.placeOnGround(sg, loc.x + 8, loc.z + 8, 0);
    }

    // Resource collectible indicators (Mahua / Bamboo nodes)
    for (const node of RESOURCE_NODES) {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshStandardMaterial({
          color: node.kind === 'mahua' ? 0xf2c14e : 0x5ea84f,
          emissive: node.kind === 'mahua' ? 0x6b4f10 : 0x1d4716,
          emissiveIntensity: 0.45,
          roughness: 0.4,
        }),
      );
      this.placeOnGround(m, node.x, node.z, 0, 1.3);
    }
  }

  private buildForestInstanced(): void {
    const trunkGeo = new THREE.CylinderGeometry(0.26, 0.42, 6.2, 6);
    trunkGeo.translate(0, 3.1, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: this.tex.salBark, roughness: 0.92 });

    const crownGeo = new THREE.IcosahedronGeometry(3.1, 1);
    crownGeo.scale(1, 0.85, 1);
    crownGeo.translate(0, 7.6, 0);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });

    const maxTrees = 380;
    const positions: { x: number; z: number; s: number; shade: number }[] = [];
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 1100 && positions.length < maxTrees; i++) {
      const a = rand() * Math.PI * 2;
      const r = 34 + Math.pow(rand(), 0.72) * 215;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (getRoadFactor(x, z).blend > 0.15) continue;
      if (groundHeightAt(x, z) < 0.7) continue;
      // Keep town squares, paddy fields, and Raipur open
      if (Math.hypot(x, z) < 42) continue;
      if (x > 14 && x < 56 && z > 10 && z < 54) continue;
      if (Math.hypot(x - 34, z + 156) < 48) continue;
      if (Math.hypot(x - 136, z + 48) < 22) continue;
      if (Math.hypot(x + 118, z + 22) < 34) continue;
      if (x > -118 && x < -76 && Math.abs(z + 22) < 22) continue;
      if (Math.hypot(x + 18, z - 126) < 22) continue;
      positions.push({ x, z, s: 0.78 + rand() * 0.56, shade: rand() });
    }

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, positions.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, positions.length);
    trunks.castShadow = !this.isSoftwareGl;
    crowns.castShadow = !this.isSoftwareGl;

    const palette = [0x2c5624, 0x3b692b, 0x457331, 0x264821];
    positions.forEach((p, idx) => {
      const y = groundHeightAt(p.x, p.z) - 0.15;
      _euler.set(0, p.shade * Math.PI * 2, 0);
      _quat.setFromEuler(_euler);
      _scale.set(p.s, p.s * (0.9 + p.shade * 0.25), p.s);
      _mat4.compose(_v1.set(p.x, y, p.z), _quat, _scale);
      trunks.setMatrixAt(idx, _mat4);
      crowns.setMatrixAt(idx, _mat4);
      _color.setHex(palette[idx % palette.length]);
      crowns.setColorAt(idx, _color);
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    this.scene.add(trunks, crowns);

    // Instanced laterite boulders near hills & waterfalls (kept out of village squares & roads)
    const rockGeo = new THREE.DodecahedronGeometry(1.4, 1);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b5c4e, roughness: 0.94 });
    const rockCoords: { x: number; z: number; s: number; rx: number; ry: number }[] = [];
    for (let i = 0; i < 320 && rockCoords.length < 75; i++) {
      const rx = (rand() - 0.5) * 400;
      const rz = (rand() - 0.5) * 400;
      if (Math.hypot(rx, rz) < 46) continue;
      if (getRoadFactor(rx, rz).blend > 0.1) continue;
      if (Math.hypot(rx - 34, rz + 156) < 48) continue;
      if (Math.hypot(rx - 136, rz + 48) < 28) continue;
      if (Math.hypot(rx + 18, rz - 126) < 26) continue;
      rockCoords.push({ x: rx, z: rz, s: 0.7 + rand() * 1.5, rx: rand(), ry: rand() * Math.PI });
    }
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCoords.length);
    rockCoords.forEach((rc, i) => {
      const ry = groundHeightAt(rc.x, rc.z);
      _euler.set(rc.rx, rc.ry, rc.rx * 0.5);
      _quat.setFromEuler(_euler);
      _scale.set(rc.s * 1.25, rc.s * 0.72, rc.s);
      _mat4.compose(_v1.set(rc.x, ry + 0.15, rc.z), _quat, _scale);
      rocks.setMatrixAt(i, _mat4);
    });
    rocks.instanceMatrix.needsUpdate = true;
    rocks.computeBoundingSphere();
    this.scene.add(rocks);

    // Instanced tall roadside grass clumps & low Sal shrubs for rich natural ground detail
    const bushGeo = new THREE.IcosahedronGeometry(0.95, 1);
    bushGeo.scale(1.2, 0.7, 1.1);
    const bushMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    const bushCoords: { x: number; z: number; s: number }[] = [];
    for (let i = 0; i < 650 && bushCoords.length < 180; i++) {
      const bx = (rand() - 0.5) * 300;
      const bz = (rand() - 0.5) * 300;
      if (getRoadFactor(bx, bz).blend > 0.2) continue;
      if (groundHeightAt(bx, bz) < 0.7) continue;
      if (Math.hypot(bx, bz) < 16) continue;
      if (Math.hypot(bx + 10, bz - 18) < 11) continue; // Keep cricket pitch clear
      if (Math.hypot(bx + 118, bz + 22) < 28) continue;
      if (bx > 18 && bx < 48 && bz > 16 && bz < 46) continue;
      bushCoords.push({ x: bx, z: bz, s: 0.65 + rand() * 0.75 });
    }
    const bushes = new THREE.InstancedMesh(bushGeo, bushMat, bushCoords.length);
    const bushPalette = [0x3b6327, 0x4b752f, 0x567f36, 0x335424];
    bushCoords.forEach((b, i) => {
      _euler.set(0, rand() * Math.PI * 2, 0);
      _quat.setFromEuler(_euler);
      _scale.setScalar(b.s);
      _mat4.compose(_v1.set(b.x, groundHeightAt(b.x, b.z) + 0.18 * b.s, b.z), _quat, _scale);
      bushes.setMatrixAt(i, _mat4);
      _color.setHex(bushPalette[i % bushPalette.length]);
      bushes.setColorAt(i, _color);
    });
    bushes.instanceMatrix.needsUpdate = true;
    if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
    bushes.computeBoundingSphere();
    this.scene.add(bushes);
  }

  private buildDynamicWeatherAndBirds(): void {
    // Rain streaks
    const rainCount = 900;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 110;
      rainPos[i * 3 + 1] = Math.random() * 48;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 110;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0xcce2f0, size: 0.35, transparent: true, opacity: 0.65 }),
    );
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);

    // Waterfall mist particles at Chitrakote & Tirathgarh
    const mistCount = 120;
    const mistPos = new Float32Array(mistCount * 3);
    for (let i = 0; i < mistCount; i++) {
      const f = i < 80 ? CHITRAKOTE_FALL : TIRATHGARH_FALL;
      mistPos[i * 3] = f.x + 8 + (Math.random() - 0.5) * 20;
      mistPos[i * 3 + 1] = f.poolY + Math.random() * 8;
      mistPos[i * 3 + 2] = f.z + (Math.random() - 0.5) * 24;
    }
    // Soft radial sprite texture for billowing waterfall mist (never square pixels)
    const mistC = document.createElement('canvas');
    mistC.width = 64;
    mistC.height = 64;
    const mCtx = mistC.getContext('2d')!;
    const mg = mCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
    mg.addColorStop(0, 'rgba(242, 252, 254, 0.7)');
    mg.addColorStop(0.55, 'rgba(225, 246, 248, 0.25)');
    mg.addColorStop(1, 'rgba(225, 246, 248, 0)');
    mCtx.fillStyle = mg;
    mCtx.fillRect(0, 0, 64, 64);
    const mistSprite = new THREE.CanvasTexture(mistC);
    mistSprite.colorSpace = THREE.SRGBColorSpace;

    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
    this.mistPoints = new THREE.Points(
      mistGeo,
      new THREE.PointsMaterial({
        map: mistSprite,
        color: 0xffffff,
        size: 6.5,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    );
    this.scene.add(this.mistPoints);

    // Fireflies / forest insects glowing at dusk & night
    const ffCount = 90;
    const ffPos = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) {
      ffPos[i * 3] = (Math.random() - 0.5) * 90;
      ffPos[i * 3 + 1] = 2.6 + Math.random() * 3.5;
      ffPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    this.fireflies = new THREE.Points(
      ffGeo,
      new THREE.PointsMaterial({ color: 0xf7e371, size: 0.32, transparent: true, opacity: 0.85 }),
    );
    this.fireflies.visible = false;
    this.scene.add(this.fireflies);

    // Soaring birds circling overhead
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x26292e, side: THREE.DoubleSide });
    for (let i = 0; i < 12; i++) {
      const b = new THREE.Group();
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.25), birdMat);
      wingL.position.x = -0.45;
      const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.25), birdMat);
      wingR.position.x = 0.45;
      b.add(wingL, wingR);
      b.userData = { angle: (i / 12) * Math.PI * 2, radius: 28 + (i % 4) * 18, height: 22 + (i % 3) * 7, speed: 0.16 + (i % 5) * 0.03 };
      this.scene.add(b);
      this.birds.push(b);
    }
  }

  private buildPlayerAndVehicles(): void {
    this.playerRig = buildCharacter('#e39c3a', '#2c4257', '#946240', this.tex.contactShadow, 1);
    this.scene.add(this.playerRig.group);

    // Spawn all 10 vehicle types across authentic locations (player owns 4 initially)
    const placements: { id: string; type: VehicleType; x: number; z: number; yaw: number }[] = [
      { id: 'v-enfield', type: 'enfield', x: 6, z: 6, yaw: 0.25 },
      { id: 'v-thar', type: 'thar', x: -8.5, z: 5.5, yaw: -0.45 },
      { id: 'v-tractor', type: 'tractor', x: 20, z: 10, yaw: -0.6 },
      { id: 'v-bicycle', type: 'bicycle', x: -5, z: 10, yaw: 0.8 },
      { id: 'v-splendor', type: 'splendor', x: -17, z: -10, yaw: 1.5 },
      { id: 'v-dzire', type: 'dzire', x: 46, z: -138, yaw: 0.4 },
      { id: 'v-scorpio', type: 'scorpio', x: 54, z: -136, yaw: -0.2 },
      { id: 'v-ertiga', type: 'ertiga', x: 62, z: -136, yaw: -0.35 },
      { id: 'v-bus', type: 'bus', x: 26, z: -136, yaw: Math.PI },
      { id: 'v-truck', type: 'truck', x: 18, z: -132, yaw: 0.05 },
    ];

    for (const p of placements) {
      const spec = getVehicleSpec(p.type);
      const st: VehicleState = {
        id: p.id,
        type: p.type,
        owned: this.ownedVehicles.includes(p.type),
        x: p.x,
        y: groundHeightAt(p.x, p.z),
        z: p.z,
        yaw: p.yaw,
        speed: 0,
        steer: 0,
        fuel: spec.fuelCapacity,
        damage: 0,
        suspOffset: 0,
        suspVel: 0,
        pitchTilt: 0,
        rollTilt: 0,
        wheelSpin: 0,
        headlightsOn: false,
      };
      this.vehicles.push(st);
      const rig = buildVehicleMesh(p.type, this.tex.contactShadow);
      rig.root.position.set(st.x, st.y, st.z);
      rig.root.rotation.y = st.yaw;
      this.scene.add(rig.root);
      this.vehicleRigs.set(st.id, rig);
    }

    // Ambient moving traffic on highway loop
    const trafficTypes: VehicleType[] = ['bus', 'truck', 'dzire', 'splendor'];
    trafficTypes.forEach((t, idx) => {
      const rig = buildVehicleMesh(t, this.tex.contactShadow);
      this.scene.add(rig.root);
      this.ambientTraffic.push({
        rig,
        t: idx * 0.25,
        speed: t === 'truck' || t === 'bus' ? 0.045 : 0.065,
        loop: 'highway',
      });
    });
  }

  private buildNpcsAndVillageLife(): void {
    for (const p of NPC_PROFILES) {
      const actor = buildCharacter(p.shirtColor, p.clothColor, p.skinTone, this.tex.contactShadow);
      this.placeOnGround(actor.group, p.x, p.z, p.yaw);
      this.npcActors.push({ id: p.id, actor, homeX: p.x, homeZ: p.z, phase: Math.random() * 6, wander: p.id === 'kisan' });
    }

    // Extra ambient villagers & kids playing cricket
    const kidColors = ['#d94a38', '#3375a8', '#e3a634', '#408a4c'];
    const kidCoords: [number, number][] = [
      [-10, 12],
      [-10, 24],
      [-14, 18],
      [-6, 18],
    ];
    kidCoords.forEach(([x, z], idx) => {
      const kid = buildCharacter(kidColors[idx], '#2d3a45', '#966341', this.tex.contactShadow, 0.72);
      this.placeOnGround(kid.group, x, z, idx < 2 ? 0 : Math.PI / 2);
      this.cricketKids.push(kid);
    });

    // Livestock & village animals (cows, buffaloes, goats, chickens, dogs)
    const animalsSpec: { kind: 'cow' | 'buffalo' | 'goat' | 'dog' | 'chicken'; x: number; z: number; r: number }[] = [
      { kind: 'cow', x: 10, z: -2, r: 5 },
      { kind: 'cow', x: 16, z: 2, r: 4 },
      { kind: 'buffalo', x: 26, z: 16, r: 6 },
      { kind: 'buffalo', x: -12, z: 28, r: 5 },
      { kind: 'goat', x: -18, z: -6, r: 4 },
      { kind: 'goat', x: -24, z: 120, r: 5 },
      { kind: 'dog', x: 2, z: 4, r: 7 },
      { kind: 'chicken', x: 14, z: -16, r: 3 },
      { kind: 'chicken', x: 15, z: -18, r: 3 },
    ];
    for (const a of animalsSpec) {
      const mesh = buildAnimal(a.kind, this.tex.contactShadow);
      this.placeOnGround(mesh, a.x, a.z, Math.random() * 6);
      this.animals.push({ mesh, homeX: a.x, homeZ: a.z, angle: Math.random() * 6, speed: 0.25 + Math.random() * 0.25, radius: a.r });
    }
  }

  private buildCropPlots(): void {
    for (const p of this.cropPlots) {
      const g = new THREE.Group();
      g.position.set(p.x, groundHeightAt(p.x, p.z) + 0.05, p.z);
      const soil = new THREE.Mesh(
        new THREE.BoxGeometry(8.5, 0.16, 8.5),
        new THREE.MeshStandardMaterial({ color: 0x5c422a, roughness: 0.96 }),
      );
      soil.receiveShadow = true;
      g.add(soil);

      const bund = new THREE.Mesh(
        new THREE.BoxGeometry(9.0, 0.28, 9.0),
        new THREE.MeshStandardMaterial({ color: 0x45632a, roughness: 0.9 }),
      );
      bund.position.y = -0.08;
      g.add(bund);

      const stalks = new THREE.Group();
      stalks.name = 'stalks';
      const stalkMat = new THREE.MeshStandardMaterial({ color: 0x5e9c38, roughness: 0.85 });
      for (let rx = -3; rx <= 3; rx += 1.5) {
        for (let rz = -3; rz <= 3; rz += 1.5) {
          const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 5), stalkMat);
          tuft.position.set(rx, 0.45, rz);
          stalks.add(tuft);
        }
      }
      g.add(stalks);
      this.scene.add(g);
      this.cropMeshes.set(p.id, g);
    }
    this.syncCropVisuals();
  }

  private syncCropVisuals(): void {
    for (const p of this.cropPlots) {
      const g = this.cropMeshes.get(p.id);
      if (!g) continue;
      const stalks = g.getObjectByName('stalks') as THREE.Group | undefined;
      if (!stalks) continue;
      stalks.visible = p.stage !== 'empty';
      const scaleY = p.stage === 'seeded' ? 0.28 : p.stage === 'growing' ? 0.65 + p.growth * 0.25 : 1.15;
      stalks.scale.set(1, scaleY, 1);
      const color = p.stage === 'ready' ? 0xcfa93a : p.stage === 'growing' ? 0x589432 : 0x7cb052;
      stalks.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          ((child as THREE.Mesh).material as THREE.MeshStandardMaterial).color.setHex(color);
        }
      });
    }
  }

  private updateHouseMesh(): void {
    while (this.houseGroup.children.length > 0) {
      this.houseGroup.remove(this.houseGroup.children[0]);
    }
    if (this.houseTier === 0) {
      const plot = new THREE.Mesh(
        new THREE.BoxGeometry(8.5, 0.16, 7.5),
        new THREE.MeshStandardMaterial({ color: 0x8d5b3e, roughness: 0.95 }),
      );
      plot.position.y = 0.08;
      this.houseGroup.add(plot);
    } else if (this.houseTier === 1) {
      this.houseGroup.add(buildMudHouse(this.tex));
    } else if (this.houseTier === 2) {
      this.houseGroup.add(buildBrickHouse(this.tex, false));
    } else {
      this.houseGroup.add(buildBrickHouse(this.tex, true));
    }
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clearInputs);
    document.addEventListener('visibilitychange', this.clearInputs);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);

    this.resizeObserver = new ResizeObserver(() => this.onResize());
    this.resizeObserver.observe(this.container);
  }

  private onResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w < 10 || h < 10) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private clearInputs = (): void => {
    this.keys.clear();
    this.isDragging = false;
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.mode !== 'playing' || this.modal.type !== 'none') return;
    this.audio.unlock();
    this.isDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isDragging || this.mode !== 'playing' || this.modal.type !== 'none') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.cameraYaw -= dx * 0.0055;
    this.cameraPitch = Math.max(-0.2, Math.min(0.95, this.cameraPitch + dy * 0.0045));
  };

  private onPointerUp = (): void => {
    this.isDragging = false;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (this.mode === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') {
        this.startGame();
      }
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.modal.type !== 'none') {
        this.closeModal();
        return;
      }
      this.togglePause();
      return;
    }

    if (this.mode !== 'playing') return;
    this.audio.unlock();
    this.keys.add(e.code);

    if (e.repeat) return;

    if (e.code === 'Space') this.jumpQueued = true;
    if (e.code === 'KeyV') this.cycleCamera();
    if (e.code === 'KeyF') this.toggleVehicle();
    if (e.code === 'KeyE') this.triggerInteract();
    if (e.code === 'KeyH') this.hornOrHeadlights('horn');
    if (e.code === 'KeyL') this.hornOrHeadlights('lights');
    if (e.code === 'KeyN') this.toggleMute();
    if (e.code === 'KeyM') this.toggleModal('map');
    if (e.code === 'KeyI') this.toggleModal('inventory');
    if (e.code === 'KeyJ') this.toggleModal('missions');
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  // Public API for React UI
  public startGame(): void {
    this.audio.unlock();
    this.mode = 'playing';
    this.modal = { type: 'none' };
    this.dialogue = null;
    this.keys.clear();
    document.body.dataset.state = 'playing';
    this.cameraYaw = 0;
    this.cameraPitch = 0.24;
    this.showToast('Jay Johar! Welcome to Rajnandgaon Village.');
    this.emitHud();
  }

  public continueSavedGame(): void {
    this.loadSave();
    this.startGame();
  }

  public togglePause(): void {
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this.keys.clear();
      document.body.dataset.state = 'paused';
    } else if (this.mode === 'paused') {
      this.mode = 'playing';
      document.body.dataset.state = 'playing';
    }
    this.emitHud();
  }

  public returnToTitle(): void {
    this.mode = 'title';
    this.modal = { type: 'none' };
    this.dialogue = null;
    this.keys.clear();
    document.body.dataset.state = 'title';
    this.emitHud();
  }

  public restartGame(): void {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
    this.hasSave = false;
    this.player.x = 0;
    this.player.z = 12;
    this.player.y = groundHeightAt(0, 12);
    this.player.yaw = 0;
    this.player.vx = 0;
    this.player.vz = 0;
    this.player.vehicleId = null;
    this.player.health = 100;
    this.player.stamina = 100;
    this.player.money = 2800;
    this.houseTier = 1;
    this.day = 1;
    this.hour = 16.4;
    this.weather = 'clear';
    this.season = 'Spring';
    this.festivalActive = false;
    this.fishCaught = 0;
    this.riceHarvested = 0;
    this.resourcesCollected = 0;
    this.ownedVehicles = [...INITIAL_OWNED_VEHICLES];
    this.inventory = DEFAULT_INVENTORY.map((i) => ({ ...i }));
    this.cropPlots = DEFAULT_CROP_PLOTS.map((p) => ({ ...p }));
    this.missions = MISSIONS.map((m, idx) => ({ id: m.id, status: idx === 0 ? 'active' : 'available', progress: 0 }));
    this.visitedLocations = new Set<LocationId>(['rajnandgaon']);
    this.updateHouseMesh();
    this.syncCropVisuals();
    this.startGame();
  }

  public cycleCamera(): void {
    this.cameraMode = nextCameraMode(this.cameraMode);
    this.showToast(`Camera: ${this.cameraMode.toUpperCase()}`);
    this.emitHud();
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.emitHud();
  }

  public setWeather(w: WeatherType): void {
    this.weather = w;
    this.showToast(`Weather changed to ${w}`);
    this.syncLighting();
    this.emitHud();
  }

  public setTimeOfDay(hour: number): void {
    this.hour = hour;
    this.syncLighting();
    this.emitHud();
  }

  public toggleFestival(): void {
    this.festivalActive = !this.festivalActive;
    if (this.festivalActive) {
      this.festivalIdx = (this.festivalIdx + 1) % FESTIVALS.length;
      this.showToast(`${FESTIVALS[this.festivalIdx]} has begun!`);
      this.audio.playChime();
      this.progressMission('festival', 1);
    } else {
      this.showToast('Festival paused.');
    }
    this.emitHud();
  }

  public toggleMute(): void {
    this.audio.setMuted(!this.audio.isMuted());
    this.emitHud();
  }

  public toggleMusic(): void {
    this.audio.setMusicEnabled(!this.audio.isMusicEnabled());
    this.emitHud();
  }

  public toggleModal(type: ActiveModal['type']): void {
    this.modal = this.modal.type === type ? { type: 'none' } : { type };
    if (this.modal.type !== 'none') this.keys.clear();
    this.emitHud();
  }

  public closeModal(): void {
    this.modal = { type: 'none' };
    this.dialogue = null;
    this.emitHud();
  }

  public fastTravel(locationId: LocationId): void {
    const loc = getLocationById(locationId);
    let tx = loc.x;
    let tz = loc.z + (locationId === 'raipur' ? 22 : 12);
    let faceYaw = 0;
    if (locationId === 'chitrakote') {
      tx = CHITRAKOTE_FALL.x + 34;
      tz = CHITRAKOTE_FALL.z + 2;
      faceYaw = Math.PI / 2;
    } else if (locationId === 'tirathgarh') {
      tx = TIRATHGARH_FALL.x + 28;
      tz = TIRATHGARH_FALL.z + 2;
      faceYaw = Math.PI / 2;
    }
    if (this.player.vehicleId) {
      const v = this.vehicles.find((x) => x.id === this.player.vehicleId);
      if (v) {
        v.x = tx;
        v.z = tz;
        v.y = groundHeightAt(tx, tz);
        v.yaw = faceYaw;
        v.speed = 0;
      }
    }
    this.player.x = tx;
    this.player.z = tz;
    this.player.y = groundHeightAt(tx, tz);
    this.player.yaw = faceYaw;
    this.cameraYaw = faceYaw;
    this.cameraPitch = 0.16;
    this.visitedLocations.add(locationId);
    this.progressMission('visit', 1, locationId);
    this.modal = { type: 'none' };
    this.showToast(`Arrived at ${loc.name}`);
    this.saveGame();
    this.emitHud();
  }

  public hornOrHeadlights(kind: 'horn' | 'lights'): void {
    if (!this.player.vehicleId) return;
    const v = this.vehicles.find((x) => x.id === this.player.vehicleId);
    if (!v) return;
    if (kind === 'horn') this.audio.playHorn();
    else {
      v.headlightsOn = !v.headlightsOn;
      this.showToast(v.headlightsOn ? 'Headlights ON' : 'Headlights OFF');
    }
    this.emitHud();
  }

  public tradeItem(itemId: InventoryItem['id'], mode: 'buy' | 'sell'): void {
    const res = tradeInventoryItem(this.inventory, itemId, mode, this.player.money);
    if (!res.ok) {
      this.showToast(res.reason || 'Trade failed');
    } else {
      this.player.money = res.money;
      this.audio.playChime();
      if (itemId === 'tea' && mode === 'buy') {
        this.player.health = Math.min(this.player.maxHealth, this.player.health + 20);
        this.player.stamina = this.player.maxStamina;
        this.showToast('Warm Masala Chai! Stamina restored.');
      } else {
        this.showToast(mode === 'buy' ? 'Item purchased.' : 'Sold at village Haat!');
      }
      this.saveGame();
    }
    this.emitHud();
  }

  public purchaseVehicle(type: VehicleType): void {
    const res = buyVehicle(type, this.ownedVehicles, this.player.money);
    if (!res.ok) {
      this.showToast(res.reason || 'Cannot buy vehicle');
    } else {
      this.ownedVehicles = res.ownedVehicles;
      this.player.money = res.money;
      const v = this.vehicles.find((x) => x.type === type);
      if (v) {
        v.owned = true;
        // Bring newly bought vehicle near player if far away
        const d = Math.hypot(v.x - this.player.x, v.z - this.player.z);
        if (d > 60) {
          v.x = this.player.x + 5;
          v.z = this.player.z + 5;
          v.y = groundHeightAt(v.x, v.z);
        }
      }
      this.audio.playChime();
      this.showToast(`Purchased ${VEHICLE_SPECS[type].name}!`);
      this.saveGame();
    }
    this.emitHud();
  }

  public summonVehicle(type: VehicleType): void {
    if (!this.ownedVehicles.includes(type)) return;
    const v = this.vehicles.find((x) => x.type === type);
    if (!v) return;
    v.x = this.player.x + 4;
    v.z = this.player.z + 4;
    v.y = groundHeightAt(v.x, v.z);
    v.speed = 0;
    this.modal = { type: 'none' };
    this.showToast(`${VEHICLE_SPECS[type].name} parked nearby.`);
    this.emitHud();
  }

  public upgradePlayerHouse(): void {
    const res = upgradeHouse(this.houseTier, this.player.money);
    if (!res.ok) {
      this.showToast(res.reason || 'Cannot upgrade');
    } else {
      this.houseTier = res.tier;
      this.player.money = res.money;
      this.updateHouseMesh();
      this.audio.playChime();
      this.showToast(`Built ${HOUSE_TIERS[this.houseTier].name}!`);
      this.saveGame();
    }
    this.emitHud();
  }

  public refuelAndRepair(): void {
    const target = this.player.vehicleId
      ? this.vehicles.find((v) => v.id === this.player.vehicleId)
      : this.vehicles.reduce<VehicleState | null>((best, v) => {
          const d = Math.hypot(v.x - this.player.x, v.z - this.player.z);
          if (!best) return v;
          return d < Math.hypot(best.x - this.player.x, best.z - this.player.z) ? v : best;
        }, null);
    if (!target) return;
    const cost = 120;
    if (this.player.money < cost) {
      this.showToast('Need ₹120 for full fuel & service.');
      return;
    }
    this.player.money -= cost;
    target.fuel = getVehicleSpec(target.type).fuelCapacity;
    target.damage = 0;
    this.audio.playChime();
    this.showToast(`${getVehicleSpec(target.type).name} refueled & repaired!`);
    this.saveGame();
    this.emitHud();
  }

  public useInventoryItem(itemId: InventoryItem['id']): void {
    const item = this.inventory.find((i) => i.id === itemId);
    if (!item || item.count < 1) return;
    if (itemId === 'tea') {
      item.count -= 1;
      this.player.health = Math.min(this.player.maxHealth, this.player.health + 25);
      this.player.stamina = this.player.maxStamina;
      this.showToast('Drank Masala Chai! Health & Stamina restored.');
    } else if (itemId === 'fuel_can') {
      const v = this.vehicles.find((x) => x.id === this.player.vehicleId) ?? this.vehicles.find((x) => x.owned);
      if (v) {
        item.count -= 1;
        v.fuel = Math.min(getVehicleSpec(v.type).fuelCapacity, v.fuel + 25);
        this.showToast(`Added fuel to ${getVehicleSpec(v.type).name}.`);
      }
    } else if (itemId === 'repair_kit') {
      const v = this.vehicles.find((x) => x.id === this.player.vehicleId) ?? this.vehicles.find((x) => x.owned);
      if (v) {
        item.count -= 1;
        v.damage = 0;
        this.showToast(`Repaired ${getVehicleSpec(v.type).name}.`);
      }
    }
    this.emitHud();
  }

  public toggleVehicle(): void {
    if (this.player.vehicleId) {
      const v = this.vehicles.find((x) => x.id === this.player.vehicleId);
      this.player.vehicleId = null;
      if (v) {
        this.player.x = v.x + Math.cos(v.yaw) * (getVehicleSpec(v.type).bodyWidth * 0.8 + 1.1);
        this.player.z = v.z - Math.sin(v.yaw) * (getVehicleSpec(v.type).bodyWidth * 0.8 + 1.1);
        this.player.y = groundHeightAt(this.player.x, this.player.z);
      }
      this.cameraMode = 'third';
      this.showToast('Stepped out of vehicle.');
      this.emitHud();
      return;
    }

    const nearest = this.findNearestVehicle(6.5);
    if (!nearest) return;
    if (!nearest.owned) {
      this.showToast(`Buy ${getVehicleSpec(nearest.type).name} at Raipur Showroom (₹${getVehicleSpec(nearest.type).price})`);
      this.modal = { type: 'dealer' };
      this.emitHud();
      return;
    }
    this.player.vehicleId = nearest.id;
    this.cameraMode = 'driving';
    this.cameraYaw = nearest.yaw;
    this.audio.playChime();
    this.showToast(`Driving ${getVehicleSpec(nearest.type).name}`);
    this.emitHud();
  }

  public triggerInteract(): void {
    const p = this.currentPrompt;
    if (!p) return;

    if (p.kind === 'vehicle') {
      this.toggleVehicle();
      return;
    }

    if (p.kind === 'npc') {
      const npc = NPC_PROFILES.find((n) => n.id === p.targetId);
      if (!npc) return;
      this.progressMission('talk', 1, npc.id);
      this.dialogue = {
        npcName: npc.name,
        role: npc.role,
        hindiLine: npc.greetingHi,
        cgLine: npc.greetingCg,
        englishLine: npc.englishSub,
        shopKind: npc.shopKind,
        canClose: true,
      };
      this.modal = { type: 'dialogue', npcId: npc.id };
      this.emitHud();
      return;
    }

    if (p.kind === 'crop') {
      const plot = this.cropPlots.find((c) => c.id === p.targetId);
      if (!plot) return;
      if (plot.stage === 'ready') {
        const res = harvestCropPlot(plot, this.inventory);
        if (res.harvested) {
          this.riceHarvested += res.yieldAmount;
          this.audio.playChime();
          this.showToast(`Harvested ${res.yieldAmount} bundles of fresh Dhan!`);
          this.progressMission('harvest', 1);
          this.syncCropVisuals();
          this.saveGame();
        }
      } else if (plot.stage === 'empty') {
        if (plantCropPlot(plot, this.inventory)) {
          this.showToast('Planted paddy seeds! Monsoon rain speeds growth.');
          this.syncCropVisuals();
        } else {
          this.showToast('Buy Paddy Seeds at Sunita Bai Haat Market.');
        }
      } else {
        plot.watered = true;
        plot.growth = Math.min(1, plot.growth + 0.18);
        if (plot.growth >= 1) plot.stage = 'ready';
        this.showToast('Watered the rice field!');
        this.syncCropVisuals();
      }
      this.emitHud();
      return;
    }

    if (p.kind === 'fish') {
      const c = rollFishCatch(this.weather, this.hour);
      this.fishCaught += c.count;
      const fItem = this.inventory.find((i) => i.id === 'fish');
      if (fItem) fItem.count += c.count;
      this.player.money += c.bonusMoney;
      this.audio.playSplash();
      this.showToast(`Caught ${c.count}× ${c.species}! (+₹${c.bonusMoney})`);
      this.progressMission('fish', c.count);
      this.saveGame();
      this.emitHud();
      return;
    }

    if (p.kind === 'resource') {
      const node = RESOURCE_NODES.find((n) => n.id === p.targetId);
      if (!node) return;
      this.resourceCooldowns.set(node.id, 30);
      const item = this.inventory.find((i) => i.id === node.kind);
      if (item) item.count += 1;
      this.resourcesCollected += 1;
      this.audio.playChime();
      this.showToast(`Collected ${node.kind === 'mahua' ? 'Mahua flowers' : 'Bastar bamboo'}!`);
      this.progressMission('collect', 1);
      this.saveGame();
      this.emitHud();
      return;
    }

    if (p.kind === 'house') {
      this.modal = { type: 'house' };
      this.emitHud();
    }
  }

  private progressMission(type: MissionProgress['id'] | 'talk' | 'visit' | 'fish' | 'harvest' | 'collect' | 'festival', amount: number, targetId?: string): void {
    for (const def of MISSIONS) {
      const prog = this.missions.find((m) => m.id === def.id);
      if (!prog || prog.status === 'completed') continue;
      if (def.objectiveType !== type) continue;
      if (def.targetId && targetId && def.targetId !== targetId) continue;
      prog.status = 'active';
      prog.progress = Math.min(def.targetCount, prog.progress + amount);
      if (prog.progress >= def.targetCount) {
        prog.status = 'completed';
        this.player.money += def.rewardMoney;
        this.audio.playChime();
        this.showToast(`Mission Complete: ${def.title} (+₹${def.rewardMoney})`);
        // Activate next available mission
        const next = this.missions.find((m) => m.status === 'available');
        if (next) next.status = 'active';
      }
    }
  }

  private showToast(msg: string): void {
    this.toast = msg;
    this.toastTimer = 3.4;
  }

  private findNearestVehicle(maxDist: number): VehicleState | null {
    let best: VehicleState | null = null;
    let bestD = maxDist;
    for (const v of this.vehicles) {
      const d = Math.hypot(v.x - this.player.x, v.z - this.player.z);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  private computePrompt(): InteractionPrompt | null {
    if (this.player.vehicleId) return null;
    const veh = this.findNearestVehicle(6.0);
    if (veh) {
      const spec = getVehicleSpec(veh.type);
      return {
        id: veh.id,
        key: 'F',
        label: veh.owned ? `Drive ${spec.name}` : `Inspect ${spec.name} (₹${spec.price})`,
        subLabel: spec.category,
        kind: 'vehicle',
        targetId: veh.id,
      };
    }

    for (const npc of NPC_PROFILES) {
      if (Math.hypot(npc.x - this.player.x, npc.z - this.player.z) < 5.0) {
        return { id: npc.id, key: 'E', label: `Talk to ${npc.name}`, subLabel: npc.role, kind: 'npc', targetId: npc.id };
      }
    }

    for (const plot of this.cropPlots) {
      if (Math.hypot(plot.x - this.player.x, plot.z - this.player.z) < 6.0) {
        const label = plot.stage === 'ready' ? `Harvest ${plot.label}` : plot.stage === 'empty' ? `Plant Rice (${plot.label})` : `Water ${plot.label}`;
        return { id: plot.id, key: 'E', label, subLabel: `${Math.round(plot.growth * 100)}%`, kind: 'crop', targetId: plot.id };
      }
    }

    for (const f of FISHING_SPOTS) {
      if (Math.hypot(f.x - this.player.x, f.z - this.player.z) < 11.0) {
        return { id: f.id, key: 'E', label: `Fish at ${f.label}`, subLabel: 'Catch Rohu / Katla', kind: 'fish', targetId: f.id };
      }
    }

    for (const node of RESOURCE_NODES) {
      if ((this.resourceCooldowns.get(node.id) ?? 0) > 0) continue;
      if (Math.hypot(node.x - this.player.x, node.z - this.player.z) < 4.5) {
        return { id: node.id, key: 'E', label: `Gather ${node.label}`, kind: 'resource', targetId: node.id };
      }
    }

    if (Math.hypot(16 - this.player.x, -24 - this.player.z) < 7.5) {
      return { id: 'house', key: 'E', label: 'Manage Village House', subLabel: HOUSE_TIERS[this.houseTier].name, kind: 'house', targetId: 'house' };
    }

    return null;
  }

  private syncLighting(): void {
    const h = this.hour % 24;
    const sunAngle = ((h - 6) / 12) * Math.PI; // 6am=0, 12pm=PI/2, 6pm=PI
    const elev = Math.sin(sunAngle);
    const isNight = elev < -0.1;
    const isRain = this.weather === 'monsoon' || this.weather === 'thunderstorm';
    const isFog = this.weather === 'fog';

    const sx = Math.cos(sunAngle) * 140;
    const sy = Math.max(12, elev * 140);
    const sz = 65;
    this.sunLight.position.set(this.player.x + sx, sy, this.player.z + sz);
    this.sunLight.target.position.set(this.player.x, 2, this.player.z);
    this.sunDisc.position.set(sx * 2.8, Math.max(-25, elev * 290), sz * 2.8);
    this.sunDisc.visible = elev > -0.05 && !isRain;

    const topCol = _color;
    const horizCol = new THREE.Color();
    if (isNight) {
      topCol.setHex(0x111a2c);
      horizCol.setHex(0x1e2a3d);
      this.sunLight.color.setHex(0x7c97c2);
      this.sunLight.intensity = 0.48;
      this.hemiLight.color.setHex(0x304261);
      this.hemiLight.groundColor.setHex(0x1d1c16);
      this.hemiLight.intensity = 0.42;
    } else if (elev < 0.28) {
      // Golden sunrise / Chhattisgarh sunset
      topCol.setHex(0x35588c);
      horizCol.setHex(0xe89c62);
      this.sunLight.color.setHex(0xffbe7b);
      this.sunLight.intensity = isRain ? 0.95 : 1.85;
      this.hemiLight.color.setHex(0xdcb191);
      this.hemiLight.groundColor.setHex(0x4b422d);
      this.hemiLight.intensity = 0.72;
    } else {
      topCol.setHex(isRain ? 0x455666 : 0x3878bf);
      horizCol.setHex(isRain ? 0x8b99a3 : isFog ? 0xcbd1cf : 0xcddde6);
      this.sunLight.color.setHex(isRain ? 0xd2dce4 : 0xffe6bd);
      this.sunLight.intensity = isRain ? 0.9 : 1.95;
      this.hemiLight.color.setHex(isRain ? 0x8da0ad : 0x9ac4eb);
      this.hemiLight.groundColor.setHex(0x554c32);
      this.hemiLight.intensity = isRain ? 0.65 : 0.78;
    }

    if (this.lightningFlash > 0) {
      this.sunLight.intensity += this.lightningFlash * 3.5;
      horizCol.lerp(new THREE.Color(0xeef4ff), this.lightningFlash * 0.7);
    }

    this.skyMat.uniforms.topColor.value.copy(topCol);
    this.skyMat.uniforms.horizonColor.value.copy(horizCol);
    this.scene.background = horizCol.clone();
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.copy(horizCol);
    fog.density = isFog ? 0.014 : isRain ? 0.0072 : isNight ? 0.0052 : 0.0029;

    this.rainPoints.visible = isRain;
    this.fireflies.visible = isNight || elev < 0.14;
  }

  private loop = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    if (this.mode !== 'paused') {
      this.updateSimulation(dt);
    }
    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(this.loop, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(this.loop);
    }
  };

  private updateSimulation(dt: number): void {
    // Advance day/night slowly during play
    if (this.mode === 'playing') {
      this.hour += dt * 0.045;
      if (this.hour >= 24) {
        this.hour -= 24;
        this.day += 1;
        this.season = getSeasonForDay(this.day);
        this.showToast(`Day ${this.day} · ${this.season} in Chhattisgarh`);
      }
    }

    // Cooldowns & toast
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast = null;
    }
    for (const [k, v] of this.resourceCooldowns.entries()) {
      if (v <= dt) this.resourceCooldowns.delete(k);
      else this.resourceCooldowns.set(k, v - dt);
    }

    // Thunderstorms
    if (this.weather === 'thunderstorm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningFlash = 1.0;
        this.lightningTimer = 5 + Math.random() * 7;
        this.audio.playThunder();
      }
    }
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 4.5);
    }

    this.syncLighting();

    // Animate waterfall texture scroll & water shimmer
    this.tex.waterfallSheet.offset.y = (this.tex.waterfallSheet.offset.y + dt * 1.4) % 1;
    this.tex.waterRipple.offset.x = (this.tex.waterRipple.offset.x + dt * 0.04) % 1;
    this.tex.waterRipple.offset.y = (this.tex.waterRipple.offset.y + dt * 0.02) % 1;

    // Rain particles follow player
    if (this.rainPoints.visible) {
      this.rainPoints.position.set(this.player.x, 0, this.player.z);
      const rp = (this.rainPoints.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
      for (let i = 0; i < rp.length; i += 3) {
        rp[i + 1] -= dt * 36;
        if (rp[i + 1] < 0) rp[i + 1] = 44;
      }
      this.rainPoints.geometry.attributes.position.needsUpdate = true;
    }

    // Mist shimmer at waterfalls
    const mp = (this.mistPoints.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
    for (let i = 0; i < mp.length; i += 3) {
      mp[i + 1] += dt * 1.1;
      if (mp[i + 1] > 10) mp[i + 1] = -0.5;
    }
    this.mistPoints.geometry.attributes.position.needsUpdate = true;

    // Festival bonfire flicker
    const flame = this.festivalBonfire.getObjectByName('flame');
    if (flame) {
      const fScale = this.festivalActive ? 1.55 + Math.sin(this.elapsed * 14) * 0.28 : 0.8 + Math.sin(this.elapsed * 8) * 0.12;
      flame.scale.set(1, fScale, 1);
    }

    // Soaring birds
    for (const b of this.birds) {
      const u = b.userData;
      u.angle += u.speed * dt;
      b.position.set(
        Math.cos(u.angle) * u.radius,
        u.height + Math.sin(this.elapsed * 2 + u.angle * 3) * 1.4,
        Math.sin(u.angle) * u.radius,
      );
      b.rotation.y = -u.angle;
      const flap = Math.sin(this.elapsed * 7 + u.angle * 5) * 0.35;
      b.children[0].rotation.z = flap;
      b.children[1].rotation.z = -flap;
    }

    // Animate cricket ball & kids
    if (this.cricketBall) {
      const bounce = Math.abs(Math.sin(this.elapsed * 3.1));
      this.cricketBall.position.set(-10, groundHeightAt(-10, 18) + 0.15 + bounce * 1.2, 18 + Math.sin(this.elapsed * 1.55) * 3.6);
    }
    this.cricketKids.forEach((kid, idx) => {
      const swing = Math.sin(this.elapsed * 4 + idx * 1.7) * 0.45;
      kid.rightArm.rotation.x = swing;
    });

    // NPCs gentle idle/walk
    for (const n of this.npcActors) {
      n.phase += dt * 1.6;
      if (n.wander) {
        const nx = n.homeX + Math.sin(n.phase * 0.35) * 3.5;
        const nz = n.homeZ + Math.cos(n.phase * 0.35) * 2.5;
        n.actor.group.position.set(nx, groundHeightAt(nx, nz), nz);
        n.actor.leftLeg.rotation.x = Math.sin(n.phase * 2.4) * 0.35;
        n.actor.rightLeg.rotation.x = -Math.sin(n.phase * 2.4) * 0.35;
      } else {
        n.actor.leftArm.rotation.z = 0.06 + Math.sin(n.phase) * 0.05;
        n.actor.rightArm.rotation.z = -0.06 - Math.sin(n.phase) * 0.05;
      }
    }

    // Animals gently roaming village fields
    for (const a of this.animals) {
      a.angle += a.speed * dt * 0.5;
      const ax = a.homeX + Math.cos(a.angle) * a.radius;
      const az = a.homeZ + Math.sin(a.angle) * a.radius;
      a.mesh.position.set(ax, groundHeightAt(ax, az), az);
      a.mesh.rotation.y = -a.angle;
    }

    // Ambient highway traffic moving between Rajnandgaon & Raipur
    for (const tr of this.ambientTraffic) {
      tr.t = (tr.t + tr.speed * dt) % 1;
      const tx = 6 + tr.t * 28;
      const tz = -35 - tr.t * 105;
      tr.rig.root.position.set(tx, groundHeightAt(tx, tz) + 0.14, tz);
      tr.rig.root.rotation.y = 0.26;
      tr.rig.wheels.forEach((w) => {
        w.rotation.x -= dt * 10;
      });
    }

    // Crop growth
    advanceCropGrowth(this.cropPlots, dt, this.weather);
    if (Math.floor(this.elapsed * 2) !== Math.floor((this.elapsed - dt) * 2)) {
      this.syncCropVisuals();
    }

    // Active Player / Vehicle physics
    let enginePitch = 0;
    let speedRatio = 0;
    if (this.mode === 'playing' && this.modal.type === 'none') {
      const fwd = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
      const right = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
      const shift = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

      if (this.player.vehicleId) {
        const v = this.vehicles.find((x) => x.id === this.player.vehicleId);
        if (v) {
          const { impacted, impactSeverity } = stepVehiclePhysics(v, fwd, right, shift, dt);
          if (impacted) this.cameraTrauma = Math.min(1, this.cameraTrauma + impactSeverity * 0.6);
          this.player.x = v.x;
          this.player.y = v.y;
          this.player.z = v.z;
          this.player.yaw = v.yaw;
          // Gently align chase camera behind vehicle while moving
          if (Math.abs(v.speed) > 1.5 && !this.isDragging) {
            this.cameraYaw += wrapAngle(v.yaw - this.cameraYaw) * Math.min(1, dt * 3.8);
          }
          const spec = getVehicleSpec(v.type);
          enginePitch = spec.enginePitchBase;
          speedRatio = Math.min(1, Math.abs(v.speed) / (spec.topSpeedKmh / 3.6));
        }
      } else {
        stepPlayerMovement(
          this.player,
          { forward: fwd, right, run: shift, jumpPressed: this.jumpQueued },
          this.cameraYaw,
          dt,
        );
      }
      this.jumpQueued = false;

      // Track newly visited Chhattisgarh locations
      const nearLoc = findNearestLocation(this.player.x, this.player.z);
      if (Math.hypot(this.player.x - nearLoc.x, this.player.z - nearLoc.z) < nearLoc.radius * 0.9) {
        if (!this.visitedLocations.has(nearLoc.id)) {
          this.visitedLocations.add(nearLoc.id);
          this.showToast(`Discovered: ${nearLoc.name}`);
          this.progressMission('visit', 1, nearLoc.id);
        }
      }
    }

    // Sync player rig mesh
    this.playerRig.group.visible = !this.player.vehicleId && this.cameraMode !== 'first';
    this.playerRig.group.position.set(this.player.x, this.player.y, this.player.z);
    this.playerRig.group.rotation.y = this.player.yaw;
    this.playerRig.group.scale.set(1 / Math.sqrt(this.player.squashY), this.player.squashY, 1 / Math.sqrt(this.player.squashY));
    const speedH = Math.hypot(this.player.vx, this.player.vz);
    const swing = speedH > 0.3 && this.player.grounded ? Math.sin(this.player.walkPhase) * 0.58 : 0;
    this.playerRig.leftLeg.rotation.x = swing;
    this.playerRig.rightLeg.rotation.x = -swing;
    this.playerRig.leftArm.rotation.x = -swing * 0.75;
    this.playerRig.rightArm.rotation.x = swing * 0.75;

    // Sync all vehicle rigs
    for (const v of this.vehicles) {
      const rig = this.vehicleRigs.get(v.id);
      if (!rig) continue;
      rig.root.position.set(v.x, v.y, v.z);
      rig.root.rotation.y = v.yaw;
      rig.body.position.y = v.suspOffset;
      rig.body.rotation.x = v.pitchTilt;
      rig.body.rotation.z = v.rollTilt;
      rig.wheels.forEach((w) => {
        w.rotation.x = -v.wheelSpin;
      });
      rig.frontPivots.forEach((fp) => {
        fp.rotation.y = -v.steer * 0.65;
      });
      const isNightLight = this.hour < 6 || this.hour > 18.2 || v.headlightsOn;
      rig.headlightMeshes.forEach((hm) => {
        (hm.material as THREE.MeshStandardMaterial).emissiveIntensity = isNightLight ? 1.8 : 0.15;
      });
    }

    // Audio update
    const dChitra = Math.hypot(this.player.x - CHITRAKOTE_FALL.x, this.player.z - CHITRAKOTE_FALL.z);
    const dTirath = Math.hypot(this.player.x - TIRATHGARH_FALL.x, this.player.z - TIRATHGARH_FALL.z);
    const wfProx = Math.max(0, 1 - Math.min(dChitra, dTirath) / 68);
    this.audio.update(dt, this.weather, this.hour, wfProx, enginePitch, speedRatio, this.festivalActive);

    // Interaction prompt & throttled HUD updates (~10Hz)
    this.hudTimer += dt;
    if (this.hudTimer >= 0.1) {
      this.hudTimer = 0;
      this.currentPrompt = this.computePrompt();
      this.emitHud();
    }
    this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.6);
  }

  private updateCamera(dt: number): void {
    const damp = 1 - Math.exp(-8 * dt);

    if (this.mode === 'title') {
      // Sweeping golden-hour flyover across Rajnandgaon village square, mud houses, and banyan tree
      const t = this.elapsed * 0.1 + 0.45;
      const cx = Math.sin(t) * 36 - 4;
      const cz = Math.cos(t) * 36 + 10;
      const cy = Math.max(groundHeightAt(cx, cz) + 9.5, 13.8 + Math.sin(t * 1.3) * 1.8);
      this.camera.position.set(cx, cy, cz);
      this.camera.lookAt(4, 4.2, -10);
      return;
    }

    const activeVeh = this.player.vehicleId ? this.vehicles.find((v) => v.id === this.player.vehicleId) : null;
    const spec = activeVeh ? getVehicleSpec(activeVeh.type) : null;

    if (this.cameraMode === 'first') {
      const eyeY = activeVeh ? activeVeh.y + (spec?.seatHeight ?? 1.1) + 0.65 : this.player.y + 1.68;
      this.camera.position.set(this.player.x, eyeY, this.player.z);
      _v2.set(
        this.player.x - Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * 14,
        eyeY - Math.sin(this.cameraPitch) * 10,
        this.player.z - Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * 14,
      );
      this.camera.lookAt(_v2);
      return;
    }

    let dist = 8.4;
    let height = 3.8;
    let targetY = this.player.y + 1.4;
    let yaw = this.cameraYaw;

    if (this.cameraMode === 'driving' || activeVeh) {
      dist = (spec?.bodyLength ?? 4.2) * 1.9 + 2.8;
      height = (spec?.bodyHeight ?? 1.8) * 1.6 + 1.6;
      targetY = (activeVeh?.y ?? this.player.y) + 1.4;
    }
    if (this.cameraMode === 'cinematic') {
      yaw = this.elapsed * 0.25;
      dist = 18;
      height = 9.5;
    }

    const desiredX = this.player.x + Math.sin(yaw) * Math.cos(this.cameraPitch) * dist;
    const desiredZ = this.player.z + Math.cos(yaw) * Math.cos(this.cameraPitch) * dist;
    const desiredY = Math.max(groundHeightAt(desiredX, desiredZ) + 1.6, targetY + height * 0.72 + Math.sin(this.cameraPitch) * dist * 0.45);

    this.camera.position.lerp(_v1.set(desiredX, desiredY, desiredZ), damp);
    _v3.set(this.player.x, targetY, this.player.z);
    if (this.cameraTrauma > 0.01) {
      const shake = this.cameraTrauma * this.cameraTrauma * 0.4;
      _v3.x += (Math.random() - 0.5) * shake;
      _v3.y += (Math.random() - 0.5) * shake;
    }
    this.camera.lookAt(_v3);

    // Subtle speed FOV kick while driving
    const targetFov = activeVeh ? 58 + Math.min(12, Math.abs(activeVeh.speed) * 0.42) : 58;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov += (targetFov - this.camera.fov) * damp;
      this.camera.updateProjectionMatrix();
    }
  }

  private emitHud(): void {
    const loc = findNearestLocation(this.player.x, this.player.z);
    const activeVeh = this.player.vehicleId ? this.vehicles.find((v) => v.id === this.player.vehicleId) : null;
    const spec = activeVeh ? getVehicleSpec(activeVeh.type) : null;
    const speedKmh = activeVeh ? Math.abs(activeVeh.speed) * 3.6 : 0;

    const activeProg = this.missions.find((m) => m.status === 'active');
    const activeDef = activeProg ? MISSIONS.find((d) => d.id === activeProg.id) : null;

    const entities: MinimapEntity[] = [
      { x: this.player.x, z: this.player.z, kind: 'player', yaw: this.player.yaw },
    ];
    for (const v of this.vehicles) {
      if (v.owned) entities.push({ x: v.x, z: v.z, kind: 'vehicle' });
    }
    for (const n of NPC_PROFILES) {
      entities.push({ x: n.x, z: n.z, kind: 'npc' });
    }
    for (const c of this.cropPlots) {
      if (c.stage === 'ready') entities.push({ x: c.x, z: c.z, kind: 'crop' });
    }
    if (activeDef) {
      const mLoc = getLocationById(activeDef.locationId);
      entities.push({ x: mLoc.x, z: mLoc.z, kind: 'mission', label: activeDef.title });
    }

    this.onHudUpdate({
      mode: this.mode,
      cameraMode: this.cameraMode,
      locationId: loc.id,
      locationName: loc.name,
      locationHindi: loc.hindiName,
      weather: this.weather,
      season: this.season,
      day: this.day,
      hour: this.hour,
      festivalActive: this.festivalActive,
      festivalName: FESTIVALS[this.festivalIdx],
      money: Math.round(this.player.money),
      health: Math.round(this.player.health),
      maxHealth: this.player.maxHealth,
      stamina: Math.round(this.player.stamina),
      maxStamina: this.player.maxStamina,
      swimming: this.player.swimming,
      driving: Boolean(activeVeh),
      vehicleName: spec?.name ?? '',
      vehicleType: activeVeh?.type ?? null,
      speedKmh: Math.round(speedKmh),
      gear: activeVeh ? computeGear(activeVeh.speed * 3.6, activeVeh.speed < -0.5) : 'N',
      fuel: activeVeh ? Math.round(activeVeh.fuel) : 0,
      fuelCapacity: spec?.fuelCapacity ?? 100,
      damage: activeVeh ? Math.round(activeVeh.damage) : 0,
      headlightsOn: activeVeh?.headlightsOn ?? false,
      houseTier: this.houseTier,
      muted: this.audio.isMuted(),
      musicEnabled: this.audio.isMusicEnabled(),
      playerX: Math.round(this.player.x),
      playerY: Math.round(this.player.y),
      playerZ: Math.round(this.player.z),
      playerYaw: this.player.yaw,
      activeMissionTitle: activeDef?.title ?? 'Free Exploration',
      activeMissionProgress: activeDef && activeProg ? `${activeProg.progress}/${activeDef.targetCount}` : 'All done',
      activeMissionReward: activeDef?.rewardMoney ?? 0,
      missionsCompleted: this.missions.filter((m) => m.status === 'completed').length,
      totalMissions: MISSIONS.length,
      fishCaught: this.fishCaught,
      riceHarvested: this.riceHarvested,
      resourcesCollected: this.resourcesCollected,
      ownedVehicles: [...this.ownedVehicles],
      prompt: this.currentPrompt,
      toast: this.toast,
      dialogue: this.dialogue,
      modal: this.modal,
      inventory: this.inventory.map((i) => ({ ...i })),
      missions: this.missions.map((m) => ({ ...m })),
      cropPlots: this.cropPlots.map((p) => ({ ...p })),
      minimapEntities: entities,
      hasSave: this.hasSave,
      visitedLocations: Array.from(this.visitedLocations),
      discoveredCount: this.visitedLocations.size,
      isSoftwareGl: this.isSoftwareGl,
    });
  }

  private checkSavedState(): void {
    try {
      this.hasSave = Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      this.hasSave = false;
    }
  }

  public saveGame(): void {
    try {
      const invObj = {} as Record<InventoryItem['id'], number>;
      for (const i of this.inventory) invObj[i.id] = i.count;
      const data: SaveData = {
        version: 1,
        money: Math.round(this.player.money),
        day: this.day,
        hour: this.hour,
        season: this.season,
        weather: this.weather,
        houseTier: this.houseTier,
        ownedVehicles: this.ownedVehicles,
        fishCaught: this.fishCaught,
        riceHarvested: this.riceHarvested,
        resourcesCollected: this.resourcesCollected,
        inventory: invObj,
        missions: this.missions,
        cropPlots: this.cropPlots,
        visitedLocations: Array.from(this.visitedLocations),
        playerX: this.player.x,
        playerZ: this.player.z,
        playerYaw: this.player.yaw,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      this.hasSave = true;
    } catch {
      // ignore quota errors
    }
  }

  private loadSave(): void {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw) as SaveData;
      this.player.money = d.money ?? 2800;
      this.day = d.day ?? 1;
      this.hour = d.hour ?? 16.4;
      this.season = d.season ?? 'Spring';
      this.weather = d.weather ?? 'clear';
      this.houseTier = d.houseTier ?? 1;
      this.ownedVehicles = Array.isArray(d.ownedVehicles) ? d.ownedVehicles : [...INITIAL_OWNED_VEHICLES];
      this.fishCaught = d.fishCaught ?? 0;
      this.riceHarvested = d.riceHarvested ?? 0;
      this.resourcesCollected = d.resourcesCollected ?? 0;
      if (d.inventory) {
        for (const it of this.inventory) {
          if (typeof d.inventory[it.id] === 'number') it.count = d.inventory[it.id];
        }
      }
      if (Array.isArray(d.missions)) this.missions = d.missions;
      if (Array.isArray(d.cropPlots)) this.cropPlots = d.cropPlots;
      if (Array.isArray(d.visitedLocations)) this.visitedLocations = new Set(d.visitedLocations);
      for (const v of this.vehicles) v.owned = this.ownedVehicles.includes(v.type);
      this.player.x = d.playerX ?? 0;
      this.player.z = d.playerZ ?? 12;
      this.player.y = groundHeightAt(this.player.x, this.player.z);
      this.player.yaw = d.playerYaw ?? 0;
      this.updateHouseMesh();
      this.syncCropVisuals();
      this.syncLighting();
    } catch {
      // ignore bad save
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.clearInputs);
    document.removeEventListener('visibilitychange', this.clearInputs);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.resizeObserver?.disconnect();
    this.audio.dispose();
    this.tex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
