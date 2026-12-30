export type GameMode = 'title' | 'playing' | 'paused';

export type CameraMode = 'third' | 'first' | 'driving' | 'cinematic';

export type WeatherType = 'clear' | 'monsoon' | 'fog' | 'thunderstorm';

export type SeasonType = 'Summer' | 'Monsoon' | 'Winter' | 'Spring';

export type LocationId =
  | 'rajnandgaon'
  | 'chitrakote'
  | 'tirathgarh'
  | 'bastar'
  | 'kanger'
  | 'sirpur'
  | 'ambagarh'
  | 'raipur';

export type VehicleType =
  | 'scorpio'
  | 'thar'
  | 'dzire'
  | 'ertiga'
  | 'enfield'
  | 'splendor'
  | 'tractor'
  | 'bicycle'
  | 'bus'
  | 'truck';

export interface LocationDef {
  id: LocationId;
  name: string;
  hindiName: string;
  regionTag: string;
  x: number;
  z: number;
  radius: number;
  description: string;
  elevation: number;
  landmarkHeight: number;
}

export interface VehicleSpec {
  type: VehicleType;
  name: string;
  category: 'SUV' | 'Car' | 'Motorcycle' | 'Farm' | 'Bicycle' | 'Heavy';
  price: number;
  topSpeedKmh: number;
  accel: number;
  brake: number;
  turnRate: number;
  fuelCapacity: number;
  fuelBurnPerSec: number;
  maxDamage: number;
  color: string;
  accentColor: string;
  wheelRadius: number;
  wheelBase: number;
  trackWidth: number;
  bodyLength: number;
  bodyWidth: number;
  bodyHeight: number;
  suspensionStiffness: number;
  seatHeight: number;
  isOpenTwoWheeler?: boolean;
  enginePitchBase: number;
}

export interface VehicleState {
  id: string;
  type: VehicleType;
  owned: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number; // m/s signed
  steer: number;
  fuel: number;
  damage: number; // 0 = pristine, 100 = wrecked
  suspOffset: number;
  suspVel: number;
  pitchTilt: number;
  rollTilt: number;
  wheelSpin: number;
  headlightsOn: boolean;
}

export interface PlayerState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vy: number;
  vz: number;
  grounded: boolean;
  swimming: boolean;
  running: boolean;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  money: number;
  vehicleId: string | null;
  walkPhase: number;
  squashY: number;
}

export interface CropPlotState {
  id: string;
  label: string;
  x: number;
  z: number;
  stage: 'empty' | 'seeded' | 'growing' | 'ready';
  growth: number; // 0..1
  watered: boolean;
}

export interface InventoryItem {
  id: 'rice' | 'fish' | 'mahua' | 'bamboo' | 'tea' | 'seeds' | 'fuel_can' | 'repair_kit';
  name: string;
  hindiName: string;
  count: number;
  sellPrice: number;
  buyPrice: number;
}

export interface MissionDef {
  id: string;
  title: string;
  giver: string;
  locationId: LocationId;
  summary: string;
  objectiveType: 'talk' | 'visit' | 'fish' | 'harvest' | 'collect' | 'festival' | 'drive';
  targetId?: string;
  targetCount: number;
  rewardMoney: number;
  dialogueStart: string;
  dialogueComplete: string;
}

export interface MissionProgress {
  id: string;
  status: 'locked' | 'available' | 'active' | 'completed';
  progress: number;
}

export interface HouseTier {
  tier: number;
  name: string;
  price: number;
  description: string;
}

export interface NpcProfile {
  id: string;
  name: string;
  role: string;
  locationId: LocationId;
  x: number;
  z: number;
  yaw: number;
  shirtColor: string;
  clothColor: string;
  skinTone: string;
  greetingHi: string;
  greetingCg: string;
  englishSub: string;
  shopKind?: 'haat' | 'tea' | 'dealer' | 'petrol' | 'house';
}

export interface InteractionPrompt {
  id: string;
  key: 'E' | 'F';
  label: string;
  subLabel?: string;
  kind: 'vehicle' | 'npc' | 'crop' | 'fish' | 'resource' | 'house' | 'festival' | 'fuel' | 'shop';
  targetId: string;
}

export interface DialogueState {
  npcName: string;
  role: string;
  hindiLine: string;
  cgLine: string;
  englishLine: string;
  missionOfferId?: string;
  missionCompleteId?: string;
  shopKind?: NpcProfile['shopKind'];
  canClose: boolean;
}

export interface ActiveModal {
  type: 'none' | 'dialogue' | 'shop' | 'map' | 'missions' | 'inventory' | 'house' | 'dealer' | 'petrol';
  npcId?: string;
}

export interface MinimapEntity {
  x: number;
  z: number;
  kind: 'vehicle' | 'npc' | 'mission' | 'crop' | 'player';
  yaw?: number;
  label?: string;
}

export interface HudSnapshot {
  mode: GameMode;
  cameraMode: CameraMode;
  locationId: LocationId;
  locationName: string;
  locationHindi: string;
  weather: WeatherType;
  season: SeasonType;
  day: number;
  hour: number; // 0..24
  festivalActive: boolean;
  festivalName: string;
  money: number;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  swimming: boolean;
  driving: boolean;
  vehicleName: string;
  vehicleType: VehicleType | null;
  speedKmh: number;
  gear: string;
  fuel: number;
  fuelCapacity: number;
  damage: number;
  headlightsOn: boolean;
  houseTier: number;
  muted: boolean;
  musicEnabled: boolean;
  playerX: number;
  playerY: number;
  playerZ: number;
  playerYaw: number;
  activeMissionTitle: string;
  activeMissionProgress: string;
  activeMissionReward: number;
  missionsCompleted: number;
  totalMissions: number;
  fishCaught: number;
  riceHarvested: number;
  resourcesCollected: number;
  ownedVehicles: VehicleType[];
  prompt: InteractionPrompt | null;
  toast: string | null;
  dialogue: DialogueState | null;
  modal: ActiveModal;
  inventory: InventoryItem[];
  missions: MissionProgress[];
  cropPlots: CropPlotState[];
  minimapEntities: MinimapEntity[];
  hasSave: boolean;
  visitedLocations: LocationId[];
  discoveredCount: number;
  isSoftwareGl: boolean;
}

export interface SaveData {
  version: number;
  money: number;
  day: number;
  hour: number;
  season: SeasonType;
  weather: WeatherType;
  houseTier: number;
  ownedVehicles: VehicleType[];
  fishCaught: number;
  riceHarvested: number;
  resourcesCollected: number;
  inventory: Record<InventoryItem['id'], number>;
  missions: MissionProgress[];
  cropPlots: CropPlotState[];
  visitedLocations: LocationId[];
  playerX: number;
  playerZ: number;
  playerYaw: number;
}
