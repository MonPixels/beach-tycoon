import { expect, it } from 'vitest';
import { initialState, tick, serveCustomer } from '../src/game/economy';

it('waits for player input instead of serving automatically', () => {
  const s = initialState();
  tick(s, 120);
  expect(s.totalEarned).toBe(0);
  expect(s.money).toBe(initialState().money);
  expect(s.buildings.juice.servers.every(v => v.carryItem === null)).toBe(true);
});

it('rejects wrong food and delivers the chosen matching dish before payment', () => {
  const s = initialState();
  tick(s, 9);
  const guest = s.buildings.juice.customers.find(c => c.state === 'ordering' && c.timer === 0)!;
  expect(guest).toBeDefined();
  expect(serveCustomer(s, 'juice', guest.id, (guest.itemIdx + 1) % 3)).toBe(false);
  expect(guest.state).toBe('ordering');
  expect(serveCustomer(s, 'juice', guest.id, guest.itemIdx)).toBe(true);
  expect(s.buildings.juice.servers[0].carryItem).toBe(guest.itemIdx);
  expect(serveCustomer(s, 'juice', guest.id, guest.itemIdx)).toBe(false);
  expect(s.totalEarned).toBe(0);
  tick(s, 1);
  expect(s.totalEarned).toBe(0);
  tick(s, 8);
  expect(s.totalEarned).toBeGreaterThan(0);
  expect(guest.cashOnCounter).toBeGreaterThan(0);
});

it('rejects unprepared orders, missing guests, and locked venues', () => {
  const s = initialState(); tick(s, 1.5);
  const guest = s.buildings.juice.customers[0];
  expect(serveCustomer(s, 'juice', guest.id, guest.itemIdx)).toBe(false);
  expect(serveCustomer(s, 'juice', 999, 0)).toBe(false);
  expect(serveCustomer(s, 'club', 0, 0)).toBe(false);
});

it('removes departed guests and never charges for abandoned orders', () => {
  const s = initialState(); tick(s, 600);
  expect(s.totalEarned).toBe(0);
  expect(s.buildings.juice.customers.length).toBeLessThan(20);
  expect(s.buildings.juice.customers.every(c => c.y < 0.9)).toBe(true);
});
