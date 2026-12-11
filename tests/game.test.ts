import { describe, expect, it } from 'vitest';
import { BUILDINGS, OBJECTIVES, type GameState } from '../src/game/balance';
import { hireStaff, initialState, loadGame, resetGame, saveGame, setPriceMult, tick, serveCustomer, unlockBuilding, upgradeBuilding, upgradeCost } from '../src/game/economy';

function play(s: GameState, seconds: number): void {
  for (let t = 0; t < seconds; t += 0.1) {
    tick(s, 0.1);
    for (const d of BUILDINGS) for (const c of s.buildings[d.id].customers) {
      serveCustomer(s, d.id, c.id, c.itemIdx);
    }
  }
}

describe('Beach Tycoon manual economy and progression', () => {
  it('starts with an affordable upgrade and earns through player-assigned owner deliveries', () => {
    const s = initialState();
    expect(s.buildings.juice.unlocked).toBe(true);
    expect(s.money).toBeGreaterThanOrEqual(upgradeCost(BUILDINGS[0], s.buildings.juice));
    play(s, 60);
    expect(s.money).toBeGreaterThan(initialState().money);
    expect(s.buildings.juice.staff).toBe(0);
  });

  it('hiring adds a server without allowing automatic orders', () => {
    const s = initialState(); hireStaff(s, 'juice'); tick(s, 60);
    expect(s.buildings.juice.servers).toHaveLength(2);
    expect(s.totalEarned).toBe(0);
    play(s, 120);
    expect(s.totalEarned).toBeGreaterThan(0);
  });

  it('reaches the club through assigned deliveries with a bounded simulation', () => {
    const s = initialState();
    expect(upgradeBuilding(s, 'juice')).toBe(true);
    setPriceMult(s, 'juice', 1.2);
    expect(s.buildings.juice.priceMult).toBe(1.2);
    for (const d of BUILDINGS) {
      for (let n = 0; n < 5000 && s.money < Math.max(d.unlockCost, d.staffCost); n++) play(s, 10);
      if (!s.buildings[d.id].unlocked) expect(unlockBuilding(s, d.id)).toBe(true);
      for (let n = 0; n < 1000 && s.money < d.staffCost; n++) play(s, 10);
      expect(hireStaff(s, d.id)).toBe(true);
    }
    expect(s.won).toBe(true);
    expect(OBJECTIVES.every(o => o.done(s))).toBe(true);
    expect(s.money).toBeGreaterThanOrEqual(0);
  });

  it('preserves progress but awards no automatic offline cash', () => {
    const mem = new Map<string, string>();
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); }, removeItem: (k: string) => { mem.delete(k); } };
    const s = initialState(); s.money = 500; s.savedAt = Date.now() - 60000;
    saveGame(s, storage);
    const key = mem.keys().next().value!;
    const raw = JSON.parse(mem.get(key)!); raw.savedAt = Date.now() - 60000;
    mem.set(key, JSON.stringify(raw));
    const loaded = loadGame(storage);
    expect(loaded.offlineEarned).toBe(0);
    expect(loaded.state.money).toBe(500);
    expect(resetGame(storage).money).toBe(initialState().money);
  });
});
