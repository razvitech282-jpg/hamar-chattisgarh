import type {
  CropPlotState,
  HouseTier,
  InventoryItem,
  LocationDef,
  LocationId,
  MissionDef,
  NpcProfile,
  SeasonType,
  VehicleSpec,
  VehicleType,
} from './types';

export const WORLD_RADIUS = 250;
export const WATER_LEVEL = 0.0;
export const CHITRAKOTE_FALL = { x: -118, z: -22, width: 32, height: 15, poolY: -1.6 };
export const TIRATHGARH_FALL = { x: -162, z: 105, width: 20, height: 18, poolY: -2.0 };
export const MOHLA_LAKE = { x: -118, z: -135, radius: 26 };

export const LOCATIONS: LocationDef[] = [
  {
    id: 'rajnandgaon',
    name: 'Rajnandgaon Village',
    hindiName: 'राजनांदगांव ग्राम',
    regionTag: 'Village Heart',
    x: 0,
    z: 0,
    radius: 52,
    description: 'Traditional mud and tiled homes around a central banyan square, chai tapri, hand pump, haat market, and cricket pitch.',
    elevation: 2.8,
    landmarkHeight: 16,
  },
  {
    id: 'chitrakote',
    name: 'Chitrakote Waterfall',
    hindiName: 'चित्रकोट जलप्रपात',
    regionTag: 'Indravati Gorge',
    x: -118,
    z: -22,
    radius: 42,
    description: 'The horseshoe cascade on the Indravati River with roaring mist, rocky viewpoint, turquoise plunge pool, and fishing ghat.',
    elevation: 2.2,
    landmarkHeight: 20,
  },
  {
    id: 'tirathgarh',
    name: 'Tirathgarh Waterfall',
    hindiName: 'तीरथगढ़ जलप्रपात',
    regionTag: 'Munga Bahar',
    x: -160,
    z: 102,
    radius: 38,
    description: 'Stepped whitewater tiers dropping through mossy limestone ledges with a timber bridge and cool forest spray.',
    elevation: 3.0,
    landmarkHeight: 22,
  },
  {
    id: 'bastar',
    name: 'Bastar Tribal Village',
    hindiName: 'बस्तर आदिवासी ग्राम',
    regionTag: 'Dandakaranya',
    x: -18,
    z: 126,
    radius: 44,
    description: 'Gond and Muria huts adorned with crisp white geometric motifs, Devgudi shrine, terracotta pillars, and dense Sal groves.',
    elevation: 3.8,
    landmarkHeight: 18,
  },
  {
    id: 'kanger',
    name: 'Kanger Valley Park',
    hindiName: 'कांगेर घाटी राष्ट्रीय उद्यान',
    regionTag: 'Bamboo & Sal',
    x: 112,
    z: 112,
    radius: 44,
    description: 'Towering bamboo corridors, limestone cave arches, deer glades, and emerald forest streams.',
    elevation: 4.5,
    landmarkHeight: 24,
  },
  {
    id: 'sirpur',
    name: 'Sirpur Historical Village',
    hindiName: 'सिरपुर ऐतिहासिक ग्राम',
    regionTag: 'Mahanadi Bank',
    x: 136,
    z: -48,
    radius: 40,
    description: 'Ancient terracotta red-brick temple ruins rising above quiet river ghats and pillared courtyards.',
    elevation: 3.4,
    landmarkHeight: 21,
  },
  {
    id: 'ambagarh',
    name: 'Ambagarh Chowki & Mohla',
    hindiName: 'अंबागढ़ चौकी व मोहला',
    regionTag: 'Terraced Hills',
    x: -98,
    z: -124,
    radius: 42,
    description: 'Rolling laterite ridges, serene lotus pond, red-soil dirt roads, and lush emerald paddy terraces.',
    elevation: 4.8,
    landmarkHeight: 19,
  },
  {
    id: 'raipur',
    name: 'Raipur City',
    hindiName: 'रायपुर नगर',
    regionTag: 'Ghadi Chowk',
    x: 34,
    z: -156,
    radius: 52,
    description: 'Paved highway hub featuring the iconic Ghadi Chowk clock tower, petrol pump, vehicle showroom, and city bazaar.',
    elevation: 3.2,
    landmarkHeight: 26,
  },
];

export const VEHICLE_SPECS: Record<VehicleType, VehicleSpec> = {
  scorpio: {
    type: 'scorpio',
    name: 'Mahindra Scorpio',
    category: 'SUV',
    price: 9500,
    topSpeedKmh: 120,
    accel: 10.5,
    brake: 16,
    turnRate: 1.9,
    fuelCapacity: 60,
    fuelBurnPerSec: 0.24,
    maxDamage: 100,
    color: '#2c3035',
    accentColor: '#c9ced4',
    wheelRadius: 0.44,
    wheelBase: 2.68,
    trackWidth: 1.66,
    bodyLength: 4.5,
    bodyWidth: 1.88,
    bodyHeight: 1.75,
    suspensionStiffness: 14,
    seatHeight: 1.0,
    enginePitchBase: 62,
  },
  thar: {
    type: 'thar',
    name: 'Mahindra Thar',
    category: 'SUV',
    price: 8200,
    topSpeedKmh: 112,
    accel: 11.2,
    brake: 16,
    turnRate: 2.15,
    fuelCapacity: 55,
    fuelBurnPerSec: 0.26,
    maxDamage: 100,
    color: '#8f2920',
    accentColor: '#232325',
    wheelRadius: 0.46,
    wheelBase: 2.45,
    trackWidth: 1.68,
    bodyLength: 3.98,
    bodyWidth: 1.86,
    bodyHeight: 1.82,
    suspensionStiffness: 13,
    seatHeight: 1.02,
    enginePitchBase: 68,
  },
  dzire: {
    type: 'dzire',
    name: 'Maruti Swift Dzire',
    category: 'Car',
    price: 5400,
    topSpeedKmh: 118,
    accel: 9.8,
    brake: 15,
    turnRate: 2.1,
    fuelCapacity: 42,
    fuelBurnPerSec: 0.16,
    maxDamage: 100,
    color: '#e5e3de',
    accentColor: '#50565d',
    wheelRadius: 0.34,
    wheelBase: 2.45,
    trackWidth: 1.54,
    bodyLength: 4.0,
    bodyWidth: 1.72,
    bodyHeight: 1.48,
    suspensionStiffness: 16,
    seatHeight: 0.72,
    enginePitchBase: 82,
  },
  ertiga: {
    type: 'ertiga',
    name: 'Maruti Ertiga',
    category: 'Car',
    price: 6800,
    topSpeedKmh: 114,
    accel: 9.0,
    brake: 15,
    turnRate: 1.85,
    fuelCapacity: 45,
    fuelBurnPerSec: 0.18,
    maxDamage: 100,
    color: '#4e6378',
    accentColor: '#cfd5db',
    wheelRadius: 0.35,
    wheelBase: 2.74,
    trackWidth: 1.58,
    bodyLength: 4.38,
    bodyWidth: 1.74,
    bodyHeight: 1.62,
    suspensionStiffness: 15,
    seatHeight: 0.78,
    enginePitchBase: 76,
  },
  enfield: {
    type: 'enfield',
    name: 'Royal Enfield Classic',
    category: 'Motorcycle',
    price: 2400,
    topSpeedKmh: 96,
    accel: 12.2,
    brake: 15,
    turnRate: 2.6,
    fuelCapacity: 15,
    fuelBurnPerSec: 0.08,
    maxDamage: 100,
    color: '#2e3f35',
    accentColor: '#c9a66b',
    wheelRadius: 0.35,
    wheelBase: 1.42,
    trackWidth: 0.4,
    bodyLength: 2.16,
    bodyWidth: 0.78,
    bodyHeight: 1.08,
    suspensionStiffness: 17,
    seatHeight: 0.8,
    isOpenTwoWheeler: true,
    enginePitchBase: 46,
  },
  splendor: {
    type: 'splendor',
    name: 'Hero Splendor',
    category: 'Motorcycle',
    price: 900,
    topSpeedKmh: 76,
    accel: 9.5,
    brake: 14,
    turnRate: 2.8,
    fuelCapacity: 11,
    fuelBurnPerSec: 0.045,
    maxDamage: 100,
    color: '#1e242c',
    accentColor: '#b32824',
    wheelRadius: 0.32,
    wheelBase: 1.24,
    trackWidth: 0.36,
    bodyLength: 1.98,
    bodyWidth: 0.72,
    bodyHeight: 1.02,
    suspensionStiffness: 18,
    seatHeight: 0.78,
    isOpenTwoWheeler: true,
    enginePitchBase: 74,
  },
  tractor: {
    type: 'tractor',
    name: 'Swaraj Tractor',
    category: 'Farm',
    price: 4200,
    topSpeedKmh: 46,
    accel: 6.5,
    brake: 14,
    turnRate: 1.65,
    fuelCapacity: 65,
    fuelBurnPerSec: 0.22,
    maxDamage: 100,
    color: '#22599c',
    accentColor: '#d99926',
    wheelRadius: 0.68,
    wheelBase: 2.15,
    trackWidth: 1.65,
    bodyLength: 3.45,
    bodyWidth: 1.95,
    bodyHeight: 2.25,
    suspensionStiffness: 11,
    seatHeight: 1.45,
    enginePitchBase: 36,
  },
  bicycle: {
    type: 'bicycle',
    name: 'Desi Atlas Bicycle',
    category: 'Bicycle',
    price: 150,
    topSpeedKmh: 28,
    accel: 6.8,
    brake: 12,
    turnRate: 3.0,
    fuelCapacity: 100,
    fuelBurnPerSec: 0,
    maxDamage: 100,
    color: '#2e5d3a',
    accentColor: '#c2c6c9',
    wheelRadius: 0.34,
    wheelBase: 1.08,
    trackWidth: 0.3,
    bodyLength: 1.72,
    bodyWidth: 0.56,
    bodyHeight: 0.98,
    suspensionStiffness: 20,
    seatHeight: 0.76,
    isOpenTwoWheeler: true,
    enginePitchBase: 0,
  },
  bus: {
    type: 'bus',
    name: 'CG Express Bus',
    category: 'Heavy',
    price: 12500,
    topSpeedKmh: 84,
    accel: 5.5,
    brake: 13,
    turnRate: 1.25,
    fuelCapacity: 120,
    fuelBurnPerSec: 0.38,
    maxDamage: 100,
    color: '#c87728',
    accentColor: '#2c4f7a',
    wheelRadius: 0.52,
    wheelBase: 4.5,
    trackWidth: 2.15,
    bodyLength: 7.4,
    bodyWidth: 2.38,
    bodyHeight: 2.95,
    suspensionStiffness: 12,
    seatHeight: 1.55,
    enginePitchBase: 42,
  },
  truck: {
    type: 'truck',
    name: 'Highway Lorry Truck',
    category: 'Heavy',
    price: 11200,
    topSpeedKmh: 78,
    accel: 5.0,
    brake: 12,
    turnRate: 1.2,
    fuelCapacity: 140,
    fuelBurnPerSec: 0.42,
    maxDamage: 100,
    color: '#9e3226',
    accentColor: '#e4b342',
    wheelRadius: 0.54,
    wheelBase: 4.2,
    trackWidth: 2.15,
    bodyLength: 6.9,
    bodyWidth: 2.35,
    bodyHeight: 2.9,
    suspensionStiffness: 11,
    seatHeight: 1.5,
    enginePitchBase: 38,
  },
};

export const INITIAL_OWNED_VEHICLES: VehicleType[] = [
  'enfield',
  'thar',
  'tractor',
  'bicycle',
];

export const HOUSE_TIERS: HouseTier[] = [
  {
    tier: 0,
    name: 'Empty Family Plot',
    price: 0,
    description: 'Cleared red-earth courtyard near the paddy fields ready for your first village home.',
  },
  {
    tier: 1,
    name: 'Mud & Khapra Hut',
    price: 1200,
    description: 'Cool whitewashed mud walls, ochre base trim, wooden verandah posts, and terracotta tiled roof.',
  },
  {
    tier: 2,
    name: 'Brick Courtyard Home',
    price: 3500,
    description: 'Solid brick home with paved courtyard, porch roof, tulsi planter, and warm lantern glow.',
  },
  {
    tier: 3,
    name: 'Rajnandgaon Villa Haveli',
    price: 7500,
    description: 'Two-storey rural mansion with arched verandah, roof terrace, painted parapet, and private driveway.',
  },
];

export const DEFAULT_INVENTORY: InventoryItem[] = [
  { id: 'rice', name: 'Dhan (Rice)', hindiName: 'धान', count: 4, sellPrice: 180, buyPrice: 220 },
  { id: 'seeds', name: 'Paddy Seeds', hindiName: 'धान बीज', count: 6, sellPrice: 35, buyPrice: 60 },
  { id: 'fish', name: 'River Fish', hindiName: 'मछली', count: 2, sellPrice: 220, buyPrice: 260 },
  { id: 'mahua', name: 'Mahua Flowers', hindiName: 'महुआ फूल', count: 3, sellPrice: 140, buyPrice: 180 },
  { id: 'bamboo', name: 'Bastar Bamboo', hindiName: 'बांस', count: 2, sellPrice: 160, buyPrice: 210 },
  { id: 'tea', name: 'Masala Chai', hindiName: 'मसाला चाय', count: 3, sellPrice: 20, buyPrice: 30 },
  { id: 'fuel_can', name: 'Diesel / Petrol Can', hindiName: 'ईंधन डिब्बा', count: 2, sellPrice: 90, buyPrice: 140 },
  { id: 'repair_kit', name: 'Mechanic Kit', hindiName: 'मरम्मत किट', count: 1, sellPrice: 120, buyPrice: 190 },
];

export const DEFAULT_CROP_PLOTS: CropPlotState[] = [
  { id: 'plot-1', label: 'East Paddy 1', x: 24, z: 24, stage: 'ready', growth: 1, watered: true },
  { id: 'plot-2', label: 'East Paddy 2', x: 35, z: 24, stage: 'growing', growth: 0.65, watered: true },
  { id: 'plot-3', label: 'East Paddy 3', x: 24, z: 36, stage: 'seeded', growth: 0.25, watered: false },
  { id: 'plot-4', label: 'East Paddy 4', x: 35, z: 36, stage: 'empty', growth: 0, watered: false },
  { id: 'plot-5', label: 'Mohla Terrace 1', x: -72, z: -102, stage: 'ready', growth: 1, watered: true },
  { id: 'plot-6', label: 'Mohla Terrace 2', x: -60, z: -102, stage: 'growing', growth: 0.5, watered: true },
];

export const MISSIONS: MissionDef[] = [
  {
    id: 'm1_sarpanch',
    title: 'Meet Sarpanch Ramnath',
    giver: 'Sarpanch Ramnath',
    locationId: 'rajnandgaon',
    summary: 'Greet the village elder beneath the banyan tree in Rajnandgaon square.',
    objectiveType: 'talk',
    targetId: 'sarpanch',
    targetCount: 1,
    rewardMoney: 500,
    dialogueStart: 'Jay Johar sangi! Go see the village square and greet everyone.',
    dialogueComplete: 'Shabash! Aaj se tu hamar gaon ke apan beta haavas. Take ₹500 for your journey.',
  },
  {
    id: 'm2_harvest',
    title: 'Harvest the Golden Paddy',
    giver: 'Kisan Bhupat',
    locationId: 'rajnandgaon',
    summary: 'Harvest 2 ripe rice plots in the green fields east of the village.',
    objectiveType: 'harvest',
    targetCount: 2,
    rewardMoney: 750,
    dialogueStart: 'Dhan pak ke taiyar haave! Go harvest two paddy plots.',
    dialogueComplete: 'Kya baat hai! Fresh Chhattisgarh rice is ready for the haat.',
  },
  {
    id: 'm3_chitrakote',
    title: 'Visit Chitrakote Waterfall',
    giver: 'Chaiwala Ramesh',
    locationId: 'chitrakote',
    summary: 'Drive west along the Indravati track to witness the roaring horseshoe waterfall.',
    objectiveType: 'visit',
    targetId: 'chitrakote',
    targetCount: 1,
    rewardMoney: 900,
    dialogueStart: 'Take the Thar or Enfield west — Chitrakote looks grand in the mist!',
    dialogueComplete: 'You heard the thunder of Chitrakote! Truly the jewel of Bastar.',
  },
  {
    id: 'm4_fish',
    title: 'Catch River Fish',
    giver: 'Fisherwoman Kaveri',
    locationId: 'chitrakote',
    summary: 'Fish from the Indravati plunge pool, Mohla lotus lake, or Sirpur ghat (catch 3 fish).',
    objectiveType: 'fish',
    targetCount: 3,
    rewardMoney: 1000,
    dialogueStart: 'Nadi mein badi rohu aur katla machhli haave. Try fishing near the ghat!',
    dialogueComplete: 'Badhiya shikar! Sell these fresh fish at the Haat for a handsome price.',
  },
  {
    id: 'm5_bastar',
    title: 'Explore Bastar & Collect Mahua',
    giver: 'Tribal Elder Manglu',
    locationId: 'bastar',
    summary: 'Visit Bastar tribal village and gather 3 Mahua/Bamboo bundles from the Sal forest.',
    objectiveType: 'collect',
    targetCount: 3,
    rewardMoney: 1200,
    dialogueStart: 'Hamar Bastar ke jungle mein mahua aur baans bahut milthe.',
    dialogueComplete: 'Jay Budhadev! May the forest always bless your home.',
  },
  {
    id: 'm6_sirpur',
    title: 'Pilgrimage to Sirpur & Kanger',
    giver: 'Historian Devendra',
    locationId: 'sirpur',
    summary: 'Journey east to the ancient brick temple of Sirpur.',
    objectiveType: 'visit',
    targetId: 'sirpur',
    targetCount: 1,
    rewardMoney: 1400,
    dialogueStart: 'Sirpur holds 7th-century red-brick temples beside the Mahanadi.',
    dialogueComplete: 'What timeless craftsmanship! You have seen the soul of Chhattisgarh.',
  },
  {
    id: 'm7_festival',
    title: 'Celebrate Bastar Madai Festival',
    giver: 'Sarpanch Ramnath',
    locationId: 'bastar',
    summary: 'Trigger the village Madai Festival (from the bottom dock or Bastar shrine) to enjoy music and drums.',
    objectiveType: 'festival',
    targetCount: 1,
    rewardMoney: 1800,
    dialogueStart: 'Gaon mein Madai mela lagaye ke samay aa gaye haave!',
    dialogueComplete: 'Hurrah! The Mandar drums echo across the valley tonight!',
  },
];

export const NPC_PROFILES: NpcProfile[] = [
  {
    id: 'sarpanch',
    name: 'Sarpanch Ramnath',
    role: 'Village Elder',
    locationId: 'rajnandgaon',
    x: 4,
    z: -10,
    yaw: 0.2,
    shirtColor: '#f2eee4',
    clothColor: '#d9cbb4',
    skinTone: '#9a6845',
    greetingHi: 'नमस्ते भाई! हमारे गाँव में आपका स्वागत है।',
    greetingCg: 'जय जोहार संगी! कइसे हस? आज मौसम बढ़िया हावे।',
    englishSub: 'Jay Johar friend! How are you? The weather is lovely today.',
  },
  {
    id: 'chaiwala',
    name: 'Ramesh Chaiwala',
    role: 'Tea Stall Owner',
    locationId: 'rajnandgaon',
    x: -14,
    z: -14,
    yaw: 0.9,
    shirtColor: '#d87a38',
    clothColor: '#4c5258',
    skinTone: '#8f5d3c',
    greetingHi: 'गरम अदरक-इलायची चाय पी लो भाई, थकान उतर जाएगी!',
    greetingCg: 'गरम-गरम चाय पी ले संगी, खेत ले आ के ताजगी मिल जही!',
    englishSub: 'Have a hot ginger-cardamom chai, it will refresh you right away!',
    shopKind: 'tea',
  },
  {
    id: 'haat_vendor',
    name: 'Sunita Bai',
    role: 'Haat Market Trader',
    locationId: 'rajnandgaon',
    x: -17,
    z: 8,
    yaw: 1.5,
    shirtColor: '#b5333f',
    clothColor: '#d99e30',
    skinTone: '#966240',
    greetingHi: 'ताज़ा धान, मछली और महुआ यहाँ बेचो या बीज खरीदो।',
    greetingCg: 'हाट बाजार खुल गे हावे! अपन धान अउ मछली इहाँ बेंच ले।',
    englishSub: 'The village market is open! Sell your rice and fish or buy seeds here.',
    shopKind: 'haat',
  },
  {
    id: 'kisan',
    name: 'Kisan Bhupat',
    role: 'Rice Farmer',
    locationId: 'rajnandgaon',
    x: 20,
    z: 20,
    yaw: -1.1,
    shirtColor: '#ede8da',
    clothColor: '#7a6345',
    skinTone: '#8b5a3a',
    greetingHi: 'छत्तीसगढ़ को धान का कटोरा ऐसे ही नहीं कहते!',
    greetingCg: 'धान के कटोरा हर हमर पहचान आय! कटाई के बेरा हो गे।',
    englishSub: 'Chhattisgarh is called the Rice Bowl of India for a reason!',
  },
  {
    id: 'builder',
    name: 'Mistri Mohan',
    role: 'Village Mason',
    locationId: 'rajnandgaon',
    x: 15,
    z: -24,
    yaw: -2.4,
    shirtColor: '#5c7288',
    clothColor: '#3e4246',
    skinTone: '#925f3f',
    greetingHi: 'मिट्टी का खपरा घर हो या बड़ा हवेली, हम सब बना देंगे।',
    greetingCg: 'अपन घर बनवाना हावे का? खपरा छत ले हवेली तक सब बन जही।',
    englishSub: 'Want to build or upgrade your village house? From mud hut to haveli!',
    shopKind: 'house',
  },
  {
    id: 'kaveri',
    name: 'Kaveri Didi',
    role: 'Indravati Fisher',
    locationId: 'chitrakote',
    x: -102,
    z: -12,
    yaw: -1.8,
    shirtColor: '#2c7e7e',
    clothColor: '#d45a3d',
    skinTone: '#8c5a38',
    greetingHi: 'चित्रकोट के झरने की आवाज़ सुनकर मन शांत हो जाता है।',
    greetingCg: 'चित्रकोट के पानी म बहुत मछली मिलथे संगी, बंसी डार के देख!',
    englishSub: 'The Indravati waters teem with fish — cast a line near the ghat!',
  },
  {
    id: 'manglu',
    name: 'Manglu Dada',
    role: 'Bastar Tribal Elder',
    locationId: 'bastar',
    x: -14,
    z: 118,
    yaw: 3.0,
    shirtColor: '#e8d7bc',
    clothColor: '#8d3625',
    skinTone: '#825132',
    greetingHi: 'बस्तर के साल वन और मड़ई मेले की परंपरा सबसे अनोखी है।',
    greetingCg: 'जय बूढ़ादेव! हमर बस्तर गांव म तोर स्वागत हावे।',
    englishSub: 'Jay Budhadev! Welcome to our Bastar village beneath the Sal canopy.',
  },
  {
    id: 'devendra',
    name: 'Pandit Devendra',
    role: 'Sirpur Scholar',
    locationId: 'sirpur',
    x: 126,
    z: -42,
    yaw: -1.4,
    shirtColor: '#e39638',
    clothColor: '#f0e8d8',
    skinTone: '#a2714d',
    greetingHi: 'यह लाल ईंटों का मंदिर सातवीं शताब्दी की धरोहर है।',
    greetingCg: 'सिरपुर के ये मंदिर हमर पुरखा मन के महान कला आय।',
    englishSub: 'These red-brick temples of Sirpur are timeless heritage beside the river.',
  },
  {
    id: 'dealer',
    name: 'Vikram Motors',
    role: 'Raipur Auto Showroom',
    locationId: 'raipur',
    x: 52,
    z: -144,
    yaw: -2.0,
    shirtColor: '#2c486b',
    clothColor: '#22262b',
    skinTone: '#a87854',
    greetingHi: 'स्कॉर्पियो, थार, बुलेट, ट्रैक्टर या ट्रक — सब उपलब्ध है!',
    greetingCg: 'गाड़ी लेना हावे? एक से बढ़के एक सवारी खड़ा हावे।',
    englishSub: 'Looking for a Scorpio, Thar, Royal Enfield, Tractor, or Bus? All ready!',
    shopKind: 'dealer',
  },
  {
    id: 'petrol_mgr',
    name: 'Prakash Yadav',
    role: 'Highway Petrol Pump',
    locationId: 'raipur',
    x: 14,
    z: -136,
    yaw: 0.5,
    shirtColor: '#1f5c96',
    clothColor: '#1c2530',
    skinTone: '#966242',
    greetingHi: 'टंकी फुल करवानी है या गाड़ी की सर्विस? तुरंत हो जाएगा।',
    greetingCg: 'पेट्रोल-डीजल भरवा ले अउ गाड़ी ल चकाचक करवा ले!',
    englishSub: 'Need a full tank or quick repair on the highway? Happy to help!',
    shopKind: 'petrol',
  },
];

export const RESOURCE_NODES = [
  { id: 'res-1', kind: 'mahua' as const, label: 'Mahua Tree', x: -30, z: 112 },
  { id: 'res-2', kind: 'mahua' as const, label: 'Mahua Grove', x: -4, z: 138 },
  { id: 'res-3', kind: 'bamboo' as const, label: 'Bamboo Clump', x: 96, z: 102 },
  { id: 'res-4', kind: 'bamboo' as const, label: 'Kanger Bamboo', x: 118, z: 124 },
  { id: 'res-5', kind: 'mahua' as const, label: 'Mohla Forest Tree', x: -132, z: -102 },
  { id: 'res-6', kind: 'bamboo' as const, label: 'Tirathgarh Bamboo', x: -145, z: 86 },
];

export const FISHING_SPOTS = [
  { id: 'fish-chitrakote', label: 'Indravati Plunge Pool', x: -102, z: -22 },
  { id: 'fish-mohla', label: 'Mohla Lotus Pond', x: -100, z: -130 },
  { id: 'fish-sirpur', label: 'Mahanadi River Ghat', x: 152, z: -56 },
  { id: 'fish-tirathgarh', label: 'Tirathgarh Pool', x: -144, z: 100 },
];

export const SEASONS: SeasonType[] = ['Spring', 'Summer', 'Monsoon', 'Winter'];

export const FESTIVALS = [
  'Bastar Madai Mela',
  'Hareli Agricultural Festival',
  'Chhattisgarh Rajyotsava',
  'Pola Bullock Festival',
];

// Road segments forming a natural connected rural & highway network
export interface RoadSegment {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  kind: 'highway' | 'dirt';
}

export const ROADS: RoadSegment[] = [
  // Highway: Rajnandgaon -> Raipur
  { x1: 0, z1: -20, x2: 24, z2: -90, width: 9.5, kind: 'highway' },
  { x1: 24, z1: -90, x2: 34, z2: -156, width: 10.5, kind: 'highway' },
  // Highway: Raipur -> Sirpur
  { x1: 34, z1: -142, x2: 96, z2: -102, width: 8.5, kind: 'highway' },
  { x1: 96, z1: -102, x2: 136, z2: -48, width: 8.0, kind: 'dirt' },
  // Rajnandgaon -> Village Square loop
  { x1: -28, z1: 0, x2: 28, z2: 0, width: 8.0, kind: 'dirt' },
  { x1: 0, z1: -24, x2: 0, z2: 42, width: 8.0, kind: 'dirt' },
  // Rajnandgaon -> Chitrakote Waterfall
  { x1: -28, z1: 0, x2: -88, z2: -18, width: 7.5, kind: 'dirt' },
  // Chitrakote -> Tirathgarh Waterfall
  { x1: -92, z1: -6, x2: -128, z2: 52, width: 7.0, kind: 'dirt' },
  { x1: -128, z1: 52, x2: -150, z2: 96, width: 7.0, kind: 'dirt' },
  // Rajnandgaon -> Bastar Tribal Village
  { x1: 0, z1: 42, x2: -14, z2: 118, width: 7.5, kind: 'dirt' },
  // Bastar -> Kanger Valley
  { x1: -14, z1: 118, x2: 54, z2: 118, width: 7.0, kind: 'dirt' },
  { x1: 54, z1: 118, x2: 112, z2: 112, width: 7.0, kind: 'dirt' },
  // Bastar -> Tirathgarh
  { x1: -14, z1: 118, x2: -90, z2: 112, width: 7.0, kind: 'dirt' },
  { x1: -90, z1: 112, x2: -148, z2: 100, width: 7.0, kind: 'dirt' },
  // Kanger -> Sirpur
  { x1: 112, z1: 112, x2: 128, z2: 30, width: 7.0, kind: 'dirt' },
  { x1: 128, z1: 30, x2: 136, z2: -48, width: 7.0, kind: 'dirt' },
  // Rajnandgaon -> Ambagarh Chowki & Mohla
  { x1: -20, z1: -18, x2: -64, z2: -76, width: 7.2, kind: 'dirt' },
  { x1: -64, z1: -76, x2: -98, z2: -120, width: 7.2, kind: 'dirt' },
  // Mohla -> Raipur
  { x1: -98, z1: -120, x2: -32, z2: -138, width: 7.2, kind: 'dirt' },
  { x1: -32, z1: -138, x2: 26, z2: -146, width: 7.6, kind: 'highway' },
];

export function distanceToSegment(px: number, pz: number, s: RoadSegment): number {
  const dx = s.x2 - s.x1;
  const dz = s.z2 - s.z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return Math.hypot(px - s.x1, pz - s.z1);
  const t = Math.max(0, Math.min(1, ((px - s.x1) * dx + (pz - s.z1) * dz) / lenSq));
  return Math.hypot(px - (s.x1 + t * dx), pz - (s.z1 + t * dz));
}

export function getRoadFactor(x: number, z: number): { onRoad: boolean; kind: 'none' | 'highway' | 'dirt'; blend: number } {
  let minD = Infinity;
  let bestKind: 'none' | 'highway' | 'dirt' = 'none';
  let bestW = 0;
  for (let i = 0; i < ROADS.length; i++) {
    const r = ROADS[i];
    const d = distanceToSegment(x, z, r);
    if (d < r.width * 0.72 && d < minD) {
      minD = d;
      bestKind = r.kind;
      bestW = r.width * 0.5;
    }
  }
  if (bestKind === 'none') return { onRoad: false, kind: 'none', blend: 0 };
  const blend = Math.max(0, Math.min(1, 1 - (minD - bestW * 0.7) / (bestW * 0.75)));
  return { onRoad: minD <= bestW, kind: bestKind, blend };
}

// Deterministic smooth noise for terrain
function hash2(ix: number, iz: number): number {
  const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm(x: number, z: number): number {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 3; i++) {
    v += amp * smoothNoise(x * freq, z * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return v;
}

export function isInWater(x: number, z: number): { inWater: boolean; surfaceY: number } {
  // Chitrakote plunge pool
  const dChitra = Math.hypot(x - (CHITRAKOTE_FALL.x + 12), z - CHITRAKOTE_FALL.z);
  if (dChitra < 22) return { inWater: true, surfaceY: -1.1 };

  // Indravati river winding from Chitrakote westward/southwest
  if (x < -104 && x > -220) {
    const riverCenterZ = -22 + Math.sin((x + 118) * 0.045) * 14;
    if (Math.abs(z - riverCenterZ) < 12) return { inWater: true, surfaceY: -1.1 };
  }

  // Tirathgarh plunge pool
  const dTirath = Math.hypot(x - (TIRATHGARH_FALL.x + 10), z - TIRATHGARH_FALL.z);
  if (dTirath < 17) return { inWater: true, surfaceY: -1.2 };

  // Mohla Lotus Pond
  const dMohla = Math.hypot(x - MOHLA_LAKE.x, z - MOHLA_LAKE.z);
  if (dMohla < MOHLA_LAKE.radius) return { inWater: true, surfaceY: 0.45 };

  // Mahanadi River flowing behind Sirpur east edge
  const mahanadiCenterX = 166 + Math.sin(z * 0.025) * 14;
  if (Math.abs(x - mahanadiCenterX) < 18 && z < 80 && z > -180) {
    return { inWater: true, surfaceY: -0.35 };
  }

  return { inWater: false, surfaceY: -10 };
}

export function groundHeightAt(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);

  // Rolling base countryside elevation
  let h = 2.4 + (fbm(x * 0.012, z * 0.012) - 0.5) * 4.2 + (fbm(x * 0.032, z * 0.032) - 0.5) * 1.1;

  // Flatten hub towns/villages gently for realistic Indian rural architecture grounding
  for (let i = 0; i < LOCATIONS.length; i++) {
    const loc = LOCATIONS[i];
    const d = Math.hypot(x - loc.x, z - loc.z);
    if (d < loc.radius) {
      const t = Math.max(0, Math.min(1, 1 - d / loc.radius));
      const smooth = t * t * (3 - 2 * t);
      h = h * (1 - smooth * 0.78) + loc.elevation * (smooth * 0.78);
    }
  }

  // Smooth rice fields east of Rajnandgaon
  if (x > 16 && x < 54 && z > 10 && z < 52) {
    h = h * 0.2 + 2.15 * 0.8;
  }

  // Chitrakote rocky gorge plateau & plunge pool carving
  const dChitraPool = Math.hypot(x - (CHITRAKOTE_FALL.x + 12), z - CHITRAKOTE_FALL.z);
  if (dChitraPool < 28) {
    const t = Math.max(0, 1 - dChitraPool / 28);
    h = Math.min(h, 2.2 - t * 5.2);
  }
  // Dramatic cliff shelf behind Chitrakote waterfall
  if (x < CHITRAKOTE_FALL.x - 4 && x > CHITRAKOTE_FALL.x - 36 && Math.abs(z - CHITRAKOTE_FALL.z) < 28) {
    const ridge = Math.max(0, 1 - Math.abs(z - CHITRAKOTE_FALL.z) / 28);
    h = Math.max(h, 2.6 + ridge * 13.5);
  }

  // Tirathgarh stepped waterfall cliff & pool
  const dTirathPool = Math.hypot(x - (TIRATHGARH_FALL.x + 10), z - TIRATHGARH_FALL.z);
  if (dTirathPool < 22) {
    const t = Math.max(0, 1 - dTirathPool / 22);
    h = Math.min(h, 2.6 - t * 5.8);
  }
  if (x < TIRATHGARH_FALL.x - 2 && x > TIRATHGARH_FALL.x - 32 && Math.abs(z - TIRATHGARH_FALL.z) < 24) {
    const ridge = Math.max(0, 1 - Math.abs(z - TIRATHGARH_FALL.z) / 24);
    h = Math.max(h, 3.0 + ridge * 16.0);
  }

  // Mohla Lotus Pond depression
  const dMohla = Math.hypot(x - MOHLA_LAKE.x, z - MOHLA_LAKE.z);
  if (dMohla < MOHLA_LAKE.radius + 8) {
    const t = Math.max(0, 1 - dMohla / (MOHLA_LAKE.radius + 8));
    h -= t * t * 3.8;
  }

  // Mahanadi river bed east of Sirpur
  const mahanadiCenterX = 166 + Math.sin(z * 0.025) * 14;
  const dm = Math.abs(x - mahanadiCenterX);
  if (dm < 26 && z < 90 && z > -190) {
    const t = 1 - dm / 26;
    h -= t * t * 4.4;
  }

  // Natural perimeter hills / mountain ranges (Eastern Ghats / Maikal / Bastar hills)
  if (distFromCenter > 215) {
    const edge = (distFromCenter - 215) / 140;
    const hillWave = 0.65 + 0.35 * Math.sin(Math.atan2(z, x) * 7 + 1.2);
    h += edge * edge * 48 * hillWave + fbm(x * 0.015, z * 0.015) * edge * 24;
  }

  return h;
}

export function findNearestLocation(x: number, z: number): LocationDef {
  let best = LOCATIONS[0];
  let bestD = Infinity;
  for (let i = 0; i < LOCATIONS.length; i++) {
    const loc = LOCATIONS[i];
    const d = Math.hypot(x - loc.x, z - loc.z);
    if (d < bestD) {
      bestD = d;
      best = loc;
    }
  }
  return best;
}

export function getLocationById(id: LocationId): LocationDef {
  return LOCATIONS.find((l) => l.id === id) ?? LOCATIONS[0];
}

export function getVehicleSpec(type: VehicleType): VehicleSpec {
  return VEHICLE_SPECS[type];
}

export function getSeasonForDay(day: number): SeasonType {
  return SEASONS[(Math.max(1, day) - 1) % SEASONS.length];
}
