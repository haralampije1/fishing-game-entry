// Fishing Life - Configuration
// All tuning numbers and colours in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, waterY: 400 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  x: 100,
  y: 340,
  width: 48,
  height: 64,
};

export const ROD = {
  length: 280,
  tipX: 130,
  tipY: 360,
  castSpeed: 1200,
  maxCastDistance: 500,
  reelSpeed: 400,
  tensionMax: 100,
  tensionPerSecond: 8,
  tensionReelBonus: 15,
};

export const FISH = {
  minSize: 20,
  maxSize: 80,
  minSpeed: 60,
  maxSpeed: 180,
  biteChance: 0.02,
  biteWindow: 1.5,
  fightDuration: { min: 3, max: 15 },
  species: [
    { name: 'Bluegill', minSize: 15, maxSize: 30, color: '#4a9b4a', value: 5, rarity: 0.35, fight: 0.3 },
    { name: 'Bass', minSize: 30, maxSize: 55, color: '#2d5a2d', value: 15, rarity: 0.25, fight: 0.6 },
    { name: 'Trout', minSize: 25, maxSize: 50, color: '#8b6b4a', value: 20, rarity: 0.20, fight: 0.7 },
    { name: 'Pike', minSize: 40, maxSize: 75, color: '#1a4a2e', value: 35, rarity: 0.12, fight: 0.85 },
    { name: 'Muskie', minSize: 55, maxSize: 100, color: '#0d3d1a', value: 60, rarity: 0.05, fight: 1.0 },
    { name: 'Golden Trout', minSize: 30, maxSize: 45, color: '#daa520', value: 100, rarity: 0.03, fight: 0.9 },
  ],
};

export const GEAR = {
  rods: [
    { id: 'bamboo', name: 'Bamboo Rod', castDist: 300, tensionCtrl: 0.8, price: 0 },
    { id: 'fiberglass', name: 'Fiberglass Rod', castDist: 400, tensionCtrl: 1.0, price: 50 },
    { id: 'graphite', name: 'Graphite Rod', castDist: 500, tensionCtrl: 1.3, price: 150 },
    { id: 'carbon', name: 'Carbon Pro', castDist: 600, tensionCtrl: 1.6, price: 400 },
  ],
  lines: [
    { id: 'mono6', name: '6lb Mono', strength: 50, visibility: 1.0, price: 0 },
    { id: 'mono10', name: '10lb Mono', strength: 70, visibility: 0.9, price: 20 },
    { id: 'fluoro', name: 'Fluorocarbon', strength: 80, visibility: 0.5, price: 60 },
    { id: 'braid', name: 'Braided Line', strength: 100, visibility: 0.7, price: 120 },
  ],
  lures: [
    { id: 'worm', name: 'Nightcrawler', attract: 1.0, depth: 'bottom', price: 5 },
    { id: 'spinner', name: 'Spinner', attract: 1.3, depth: 'mid', price: 15 },
    { id: 'crankbait', name: 'Crankbait', attract: 1.5, depth: 'mid', price: 30 },
    { id: 'topwater', name: 'Popper', attract: 1.8, depth: 'surface', price: 50 },
    { id: 'jig', name: 'Jig', attract: 1.4, depth: 'bottom', price: 25 },
  ],
};

export const TIME = {
  dawn: { start: 5, end: 8, multiplier: 1.5, name: 'Dawn' },
  morning: { start: 8, end: 12, multiplier: 1.0, name: 'Morning' },
  noon: { start: 12, end: 16, multiplier: 0.7, name: 'Midday' },
  evening: { start: 16, end: 20, multiplier: 1.4, name: 'Evening' },
  night: { start: 20, end: 5, multiplier: 1.2, name: 'Night' },
};

export const WEATHER = {
  clear: { name: 'Clear', fishActivity: 1.0, castAccuracy: 1.0, color: '#87ceeb' },
  overcast: { name: 'Overcast', fishActivity: 1.2, castAccuracy: 0.95, color: '#98a8b8' },
  rain: { name: 'Rain', fishActivity: 1.4, castAccuracy: 0.85, color: '#6a7a8a' },
  storm: { name: 'Storm', fishActivity: 0.5, castAccuracy: 0.6, color: '#3a4a5a' },
};

export const SPOTS = [
  { id: 'dock', name: 'Old Dock', x: 150, depth: 'shallow', fishDensity: 1.0, unlockCost: 0 },
  { id: 'lily', name: 'Lily Pads', x: 350, depth: 'shallow', fishDensity: 1.3, unlockCost: 100 },
  { id: 'drop', name: 'The Drop-off', x: 600, depth: 'deep', fishDensity: 1.5, unlockCost: 300 },
  { id: 'rocky', name: 'Rocky Point', x: 850, depth: 'mid', fishDensity: 1.4, unlockCost: 500 },
  { id: 'bridge', name: 'Bridge Shadow', x: 1100, depth: 'deep', fishDensity: 1.8, unlockCost: 1000 },
];

export const POOL_SIZE = 32;

export const PALETTE = {
  skyDawn: '#ff6b35',
  skyDay: '#4da6ff',
  skyDusk: '#ff4500',
  skyNight: '#0d1b3a',
  waterDeep: '#0d2b4a',
  waterMid: '#1a4a7a',
  waterShallow: '#2a6a9a',
  waterSurface: '#3a8acf',
  shore: '#2d2318',
  grass: '#1a3d1a',
  treeDark: '#0d1a0d',
  treeMid: '#1a2d1a',
  treeLight: '#2d4a2d',
  playerShirt: '#d44a2a',
  playerPants: '#1a1a2e',
  rod: '#8b5a2b',
  line: '#ffffff',
  bobber: '#ff3333',
  lure: '#ffd700',
  uiPanel: 'rgba(13, 20, 35, 0.92)',
  uiBorder: '#3a5a7a',
  uiText: '#eef1f5',
  uiMuted: '#8b9ab5',
  uiGold: '#ffd700',
  uiGreen: '#4ade80',
  uiRed: '#f87171',
  tensionLow: '#4ade80',
  tensionMed: '#fbbf24',
  tensionHigh: '#f87171',
  fishShadow: 'rgba(0, 0, 0, 0.3)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const SAVE_KEY = 'fishing-life.save.v1';