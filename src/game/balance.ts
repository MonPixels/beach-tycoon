export type BuildingId = 'juice' | 'smoothie' | 'cafe' | 'lounger' | 'bar' | 'club';

export interface MenuItem {
  name: string;
  emoji: string;
  price: number;
  prepTime: number; // seconds for a server to prepare & deliver
}

export interface BuildingDef {
  id: BuildingId;
  name: string;
  emoji: string;
  color: string;
  x: number;
  y: number;
  unlockCost: number;
  basePrice: number;
  baseSpeed: number; // customer arrival rate per second at level 1
  upgradeBase: number;
  staffCost: number;
  staffWage: number; // per second
  seats: number; // max simultaneous customers in queue
  menu: MenuItem[];
}

export interface Customer {
  id: number;
  building: BuildingId;
  itemIdx: number;
  patience: number; // seconds remaining before they leave unhappy
  maxPatience: number;
  state: 'queuing' | 'ordering' | 'waiting' | 'served' | 'leaving-happy' | 'leaving-mad';
  x: number;
  y: number;
  tx: number;
  ty: number;
  color: string;
  cashOnCounter: number;
  seat: number;
  timer: number;
}

export interface ServerEntity {
  id: number;
  building: BuildingId;
  x: number;
  y: number;
  tx: number;
  ty: number;
  state: 'idle' | 'to-customer' | 'delivering';
  targetCustomerId: number | null;
  carryItem: number | null; // itemIdx
  speed: number;
}

export interface BuildingState {
  unlocked: boolean;
  level: number;
  priceMult: number; // 0.8 .. 1.5
  staff: number;
  queue: number;
  progress: number;
  customers: Customer[];
  servers: ServerEntity[];
  spawnTimer: number;
  customerIdSeq: number;
  serverIdSeq: number;
}

export interface GameState {
  money: number;
  totalEarned: number;
  buildings: Record<BuildingId, BuildingState>;
  tutorialDone: boolean;
  won: boolean;
  muted: boolean;
  savedAt: number;
}

export const STARTING_MONEY = 25;
export const OFFLINE_CAP_SEC = 3600 * 4;
export const BASE_PATIENCE = 20; // seconds a customer waits before leaving unhappy

const MENU_JUICE: MenuItem[] = [
  { name: 'Orange Juice', emoji: '🧃', price: 3, prepTime: 2 },
  { name: 'Lemonade', emoji: '🍋', price: 4, prepTime: 2.5 },
  { name: 'Coconut Water', emoji: '🥥', price: 5, prepTime: 3 },
];

const MENU_SMOOTHIE: MenuItem[] = [
  { name: 'Berry Smoothie', emoji: '🥤', price: 8, prepTime: 3 },
  { name: 'Tropical Bowl', emoji: '🥭', price: 11, prepTime: 4 },
  { name: 'Green Detox', emoji: '🥬', price: 9, prepTime: 3.5 },
];

const MENU_CAFE: MenuItem[] = [
  { name: 'Espresso', emoji: '☕', price: 22, prepTime: 3 },
  { name: 'Croissant', emoji: '🥐', price: 18, prepTime: 4 },
  { name: 'Club Sandwich', emoji: '🥪', price: 28, prepTime: 5 },
  { name: 'Ice Cream', emoji: '🍦', price: 15, prepTime: 2.5 },
];

const MENU_LOUNGER: MenuItem[] = [
  { name: 'Lounger + Umbrella', emoji: '🏖️', price: 65, prepTime: 5 },
  { name: 'Cabana Day', emoji: '⛱️', price: 90, prepTime: 7 },
  { name: 'Towel Set', emoji: '🧺', price: 40, prepTime: 3 },
];

const MENU_BAR: MenuItem[] = [
  { name: 'Mojito', emoji: '🍸', price: 180, prepTime: 6 },
  { name: 'Fish Tacos', emoji: '🌮', price: 140, prepTime: 8 },
  { name: 'Grilled Prawns', emoji: '🦐', price: 220, prepTime: 10 },
  { name: 'Cocktail Pitcher', emoji: '🍹', price: 260, prepTime: 7 },
];

const MENU_CLUB: MenuItem[] = [
  { name: 'Lobster Platter', emoji: '🦞', price: 600, prepTime: 12 },
  { name: 'Champagne Bottle', emoji: '🍾', price: 450, prepTime: 8 },
  { name: 'Sushi Tower', emoji: '🍣', price: 520, prepTime: 11 },
  { name: 'VIP Cabana', emoji: '🌴', price: 800, prepTime: 15 },
];

export const BUILDINGS: BuildingDef[] = [
  { id: 'juice',    name: 'Juice Stand',        emoji: '🍹', color: '#ff8a3d', x: 0.16, y: 0.62, unlockCost: 0,     basePrice: 3,   baseSpeed: 0.7, upgradeBase: 15,   staffCost: 20,    staffWage: 0.3,  seats: 3, menu: MENU_JUICE },
  { id: 'smoothie', name: 'Smoothie Kiosk',     emoji: '🥤', color: '#ff4d8d', x: 0.32, y: 0.56, unlockCost: 90,    basePrice: 8,   baseSpeed: 0.8, upgradeBase: 60,   staffCost: 140,   staffWage: 1.0,  seats: 4, menu: MENU_SMOOTHIE },
  { id: 'cafe',     name: 'Beach Café',         emoji: '☕', color: '#c47d3b', x: 0.48, y: 0.62, unlockCost: 400,   basePrice: 22,  baseSpeed: 0.9, upgradeBase: 260,  staffCost: 500,   staffWage: 3.5,  seats: 5, menu: MENU_CAFE },
  { id: 'lounger',  name: 'Sun-Lounger Rental', emoji: '🏖️', color: '#2ec4b6', x: 0.64, y: 0.56, unlockCost: 1800,  basePrice: 65,  baseSpeed: 1.0, upgradeBase: 1100, staffCost: 2200,  staffWage: 1.2,   seats: 4, menu: MENU_LOUNGER },
  { id: 'bar',      name: 'Sunset Beach Bar',   emoji: '🍸', color: '#8b5cf6', x: 0.80, y: 0.62, unlockCost: 7500,  basePrice: 180, baseSpeed: 1.1, upgradeBase: 4500, staffCost: 9000,  staffWage: 4.0,   seats: 6, menu: MENU_BAR },
  { id: 'club',     name: 'Palm Beach Club',    emoji: '🌴', color: '#f59e0b', x: 0.50, y: 0.43, unlockCost: 30000, basePrice: 600, baseSpeed: 1.4, upgradeBase: 18000,staffCost: 35000, staffWage: 12,  seats: 8, menu: MENU_CLUB },
];

export const OBJECTIVES: { text: string; done: (s: GameState) => boolean }[] = [
  { text: 'Upgrade the Juice Stand to level 2', done: s => s.buildings.juice.level >= 2 },
  { text: 'Hire your first server at the Juice Stand', done: s => s.buildings.juice.staff >= 1 },
  { text: 'Open the Smoothie Kiosk ($90)', done: s => s.buildings.smoothie.unlocked },
  { text: 'Open the Beach Café ($400)', done: s => s.buildings.cafe.unlocked },
  { text: 'Open the Sun-Lounger Rental ($1,800)', done: s => s.buildings.lounger.unlocked },
  { text: 'Open the Sunset Beach Bar ($7,500)', done: s => s.buildings.bar.unlocked },
  { text: 'Grand final: Open the Palm Beach Club ($30,000)', done: s => s.buildings.club.unlocked },
];
