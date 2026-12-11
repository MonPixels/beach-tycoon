import { BASE_PATIENCE, BUILDINGS, BuildingDef, BuildingId, BuildingState, Customer, GameState, MenuItem, OFFLINE_CAP_SEC, STARTING_MONEY } from './balance';

export const seatPosition = (seat: number) => ({ x: 0.23 + (seat % 4) * 0.18, y: 0.55 + Math.floor(seat / 4) * 0.18 });
export function initialState(): GameState {
  const buildings = {} as Record<BuildingId, BuildingState>;
  for (const d of BUILDINGS) buildings[d.id] = { unlocked: d.id === 'juice', level: 1, priceMult: 1, staff: 0, queue: 0, progress: 0, customers: [], servers: [], spawnTimer: 0, customerIdSeq: 0, serverIdSeq: 0 };
  return { money: STARTING_MONEY, totalEarned: 0, buildings, tutorialDone: false, won: false, muted: false, savedAt: Date.now() };
}
export const defOf = (id: BuildingId): BuildingDef => BUILDINGS.find(d => d.id === id)!;
export const upgradeCost = (d: BuildingDef, b: BuildingState) => Math.round(d.upgradeBase * 1.45 ** (b.level - 1));
export const staffHireCost = (d: BuildingDef, b: BuildingState) => Math.round(d.staffCost * 1.6 ** b.staff);
export const saleValue = (d: BuildingDef, b: BuildingState, item?: MenuItem) => +((item?.price ?? d.basePrice) * (1 + (b.level - 1) * 0.35) * b.priceMult).toFixed(2);
export const arrivalRate = (d: BuildingDef, b: BuildingState) => d.baseSpeed * (1 + (b.level - 1) * 0.25) * Math.max(0.35, 1.35 - b.priceMult * 0.35);
export const serverSpeed = (_d: BuildingDef, b: BuildingState) => 0.22 * (1 + (b.level - 1) * 0.15);
export const prepTime = (_d: BuildingDef, b: BuildingState, item: MenuItem) => item.prepTime / (1 + (b.level - 1) * 0.2 + b.staff * 0.08);
export const patienceFor = (_d: BuildingDef, b: BuildingState) => BASE_PATIENCE + b.level * 2 + b.staff * 1.5;
export const tipMult = (b: BuildingState) => 1 + (b.level - 1) * 0.1;
export function buildingNetPerSec(d: BuildingDef, b: BuildingState): number {
  if (!b.unlocked) return 0;
  const prep = d.menu.reduce((n, m) => n + prepTime(d, b, m), 0) / d.menu.length;
  const value = d.menu.reduce((n, m) => n + saleValue(d, b, m), 0) / d.menu.length;
  const rate = Math.min(arrivalRate(d, b), (b.staff + 1) / (prep + 3), d.seats / (prep + 9));
  return rate * value * 1.08 - b.staff * d.staffWage;
}
export const totalNetPerSec = (s: GameState) => BUILDINGS.reduce((n, d) => n + buildingNetPerSec(d, s.buildings[d.id]), 0);
export interface TickResult { sales: { id: BuildingId; amount: number; x: number; y: number }[]; angry: { id: BuildingId; x: number; y: number }[]; }
function move(p: { x: number; y: number }, x: number, y: number, step: number): boolean {
  const dx = x - p.x, dy = y - p.y, distance = Math.hypot(dx, dy);
  if (distance <= step) { p.x = x; p.y = y; return true; }
  p.x += dx / distance * step; p.y += dy / distance * step;
  return false;
}
export function serveCustomer(s: GameState, id: BuildingId, customerId: number, itemIdx: number): boolean {
  const b = s.buildings[id];
  const c = b.customers.find(c => c.id === customerId);
  const sv = b.servers.find(sv => sv.state === 'idle');
  if (!b.unlocked || !c || c.state !== 'ordering' || c.timer > 0 || c.itemIdx !== itemIdx || !sv) return false;
  c.state = 'waiting'; sv.targetCustomerId = c.id; sv.carryItem = itemIdx; sv.state = 'to-customer';
  return true;
}
export function tick(s: GameState, seconds: number): TickResult {
  const result: TickResult = { sales: [], angry: [] };
  for (let left = Math.max(0, seconds); left > 0.000001; left -= 0.1) {
    const dt = Math.min(0.1, left);
    for (const d of BUILDINGS) {
      const b = s.buildings[d.id];
      if (!b.unlocked) continue;
      // One owner always works; hiring adds parallel servers without a starting cash trap.
      while (b.servers.length < b.staff + 1) b.servers.push({ id: b.serverIdSeq++, building: d.id, x: 0.5, y: 0.35, tx: 0.5, ty: 0.35, state: 'idle', targetCustomerId: null, carryItem: null, speed: serverSpeed(d, b) });
      b.spawnTimer = Math.min(1, b.spawnTimer + arrivalRate(d, b) * dt);
      const occupied = b.customers.filter(c => !c.state.startsWith('leaving'));
      if (b.spawnTimer >= 1 && occupied.length < d.seats) {
        const seat = Array.from({ length: d.seats }, (_, i) => i).find(i => !occupied.some(c => c.seat === i))!;
        const pos = seatPosition(seat), patience = patienceFor(d, b), id = b.customerIdSeq++;
        b.customers.push({ id, building: d.id, itemIdx: Math.floor(Math.random() * d.menu.length), patience, maxPatience: patience, state: 'queuing', x: 0.96, y: 0.86, tx: pos.x, ty: pos.y, color: ['#d45f46', '#287d89', '#d8a83f', '#6f6697'][id % 4], cashOnCounter: 0, seat, timer: 0 });
        b.spawnTimer = 0;
      }
      for (const c of b.customers) {
        if (c.state === 'queuing' && move(c, c.tx, c.ty, dt * 0.2)) { c.state = 'ordering'; c.timer = prepTime(d, b, d.menu[c.itemIdx]); }
        if (c.state === 'ordering' || c.state === 'waiting') {
          c.timer = Math.max(0, c.timer - dt);
          c.patience -= dt;
          if (c.patience <= 0) { c.state = 'leaving-mad'; c.cashOnCounter = 0; result.angry.push({ id: d.id, x: c.x, y: c.y }); }
        }
        if (c.state === 'served') {
          c.timer -= dt;
          if (c.timer <= 0) {
            const amount = +(saleValue(d, b, d.menu[c.itemIdx]) * (1 + 0.15 * Math.max(0, c.patience / c.maxPatience))).toFixed(2);
            s.money += amount; s.totalEarned += amount; c.cashOnCounter = amount;
            c.state = 'leaving-happy'; c.timer = 2;
            result.sales.push({ id: d.id, amount, x: c.tx, y: c.ty });
          }
        }
        if (c.state.startsWith('leaving')) { c.timer = Math.max(0, c.timer - dt); if (!c.timer) move(c, 1.08, 0.86, dt * 0.2); }
      }
      for (const sv of b.servers) {
        sv.speed = serverSpeed(d, b);
        if (sv.state === 'idle') {
          move(sv, 0.5, 0.35, dt * sv.speed);
        } else {
          const c = b.customers.find(c => c.id === sv.targetCustomerId && c.state === 'waiting');
          if (!c || move(sv, c.x + 0.035, c.y, dt * sv.speed)) {
            if (c) { c.state = 'served'; c.timer = 3; }
            sv.state = 'idle'; sv.targetCustomerId = null; sv.carryItem = null;
          }
        }
      }
      b.customers = b.customers.filter(c => c.x < 1.04);
      s.money = Math.max(0, s.money - b.staff * d.staffWage * dt);
      b.queue = b.customers.filter(c => !c.state.startsWith('leaving')).length;
      b.progress = b.queue / d.seats;
    }
  }
  return result;
}
export function unlockBuilding(s: GameState, id: BuildingId): boolean {
  const d = defOf(id), b = s.buildings[id];
  if (b.unlocked || s.money < d.unlockCost) return false;
  s.money -= d.unlockCost; b.unlocked = true;
  if (id === 'club') s.won = true;
  return true;
}
export function upgradeBuilding(s: GameState, id: BuildingId): boolean {
  const b = s.buildings[id], cost = upgradeCost(defOf(id), b);
  if (!b.unlocked || s.money < cost) return false;
  s.money -= cost; b.level++; return true;
}
export function hireStaff(s: GameState, id: BuildingId): boolean {
  const b = s.buildings[id], cost = staffHireCost(defOf(id), b);
  if (!b.unlocked || s.money < cost) return false;
  s.money -= cost; b.staff++; return true;
}
export function setPriceMult(s: GameState, id: BuildingId, n: number): void { s.buildings[id].priceMult = Math.min(1.5, Math.max(0.8, +n.toFixed(2))); }
export const buildingMenu = (d: BuildingDef) => d.menu;
export const activeCustomerCount = (s: GameState, id: BuildingId) => s.buildings[id].customers.filter(c => !c.state.startsWith('leaving')).length;
const KEY = 'beach-tycoon-save-v2';
export function saveGame(s: GameState, storage: Pick<Storage, 'setItem'> = localStorage): void { s.savedAt = Date.now(); storage.setItem(KEY, JSON.stringify(s)); }
export function loadGame(storage: Pick<Storage, 'getItem'> = localStorage): { state: GameState; offlineEarned: number; offlineSec: number } {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return { state: initialState(), offlineEarned: 0, offlineSec: 0 };
    const parsed = JSON.parse(raw), state = initialState();
    for (const key of ['money', 'totalEarned', 'savedAt'] as const) if (Number.isFinite(parsed[key]) && parsed[key] >= 0) state[key] = parsed[key];
    for (const key of ['tutorialDone', 'won', 'muted'] as const) state[key] = parsed[key] === true;
    for (const d of BUILDINGS) {
      const old = parsed.buildings?.[d.id], b = state.buildings[d.id];
      if (!old) continue;
      b.unlocked = d.id === 'juice' || old.unlocked === true;
      b.level = Number.isFinite(old.level) ? Math.max(1, Math.min(100, Math.floor(old.level))) : 1;
      b.staff = Number.isFinite(old.staff) ? Math.max(0, Math.min(30, Math.floor(old.staff))) : 0;
      b.priceMult = Number.isFinite(old.priceMult) ? Math.max(0.8, Math.min(1.5, old.priceMult)) : 1;
    }
    const elapsed = Math.min(OFFLINE_CAP_SEC, Math.max(0, (Date.now() - state.savedAt) / 1000));
    const offlineEarned = 0;
    state.money += offlineEarned; state.totalEarned += offlineEarned;
    return { state, offlineEarned, offlineSec: Math.round(elapsed) };
  } catch { return { state: initialState(), offlineEarned: 0, offlineSec: 0 }; }
}
export function resetGame(storage: Pick<Storage, 'removeItem'> = localStorage): GameState { storage.removeItem(KEY); return initialState(); }
export function fmtMoney(n: number): string { return n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? '$' + (n / 1e3).toFixed(1) + 'k' : '$' + Math.floor(n).toLocaleString('en-US'); }
