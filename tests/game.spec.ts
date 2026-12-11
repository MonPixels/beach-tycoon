import { expect, test, type Locator } from '@playwright/test';

declare global {
  interface Window {
    __BEACH_E2E__?: boolean;
    __beachDebug?: { fastForward: (seconds: number) => void };
  }
}

test.use({ hasTouch: true });

async function guestBody(guest: Locator) {
  return guest.evaluate(el => {
    const wrap = el.closest('.scene-wrap')!.getBoundingClientRect();
    const x = parseFloat((el as HTMLElement).style.left) / 100;
    const y = Number(el.getAttribute('data-y')) || (parseFloat((el as HTMLElement).style.top) / 100 + 0.05);
    return { x: wrap.x + wrap.width * x, y: wrap.y + wrap.height * (y + 24 / 700) };
  });
}

async function orderName(guest: Locator) {
  return (await guest.getAttribute('aria-label'))!.match(/^Serve (.+) to table/)![1];
}

test('food menu and visible guest body work on a short screen after resuming', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(() => { window.__BEACH_E2E__ = true; });
  await page.goto('/');
  await page.getByRole('button', { name: "Let's build!" }).click();
  await page.reload();
  const tray = await page.locator('.food-tray').boundingBox();
  expect.soft(tray!.y + tray!.height).toBeLessThanOrEqual(720);
  await page.evaluate(() => window.__beachDebug!.fastForward(9));
  const guest = page.locator('[data-guest]').first();
  await page.getByRole('button', { name: await orderName(guest), exact: true }).click();
  const point = await guestBody(guest);
  await page.mouse.click(point.x, point.y);
  await expect(page.getByRole('status')).toContainText('Delivering');
  await page.screenshot({ path: 'test-results/beach-short-screen.png', fullPage: true });
});

test('preparing, assigned and busy orders explain why delivery is blocked', async ({ page }) => {
  await page.addInitScript(() => { window.__BEACH_E2E__ = true; });
  await page.goto('/');
  await page.getByRole('button', { name: "Let's build!" }).click();
  await page.evaluate(() => window.__beachDebug!.fastForward(5.5));
  const first = page.locator('[data-guest]').first();
  await page.getByRole('button', { name: await orderName(first), exact: true }).click();
  await first.click();
  await expect(page.getByRole('status')).toContainText('Still preparing');
  await page.evaluate(() => window.__beachDebug!.fastForward(3.5));
  await first.click();
  await expect(page.getByRole('status')).toContainText('Delivering');
  await first.click();
  await expect(page.getByRole('status')).toContainText('already on its way');
  const second = page.locator('[data-guest]').nth(1);
  await page.getByRole('button', { name: await orderName(second), exact: true }).click();
  await second.click();
  await expect(page.getByRole('status')).toContainText('servers are busy');
});

for (const mobile of [false, true]) {
  test(`${mobile ? 'phone' : 'desktop'} food selection, manual delivery, payment and save`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    if (mobile) await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => { window.__BEACH_E2E__ = true; });
    await page.goto('/');
    await page.getByRole('button', { name: "Let's build!" }).click();
    const tray = await page.locator('.food-tray').boundingBox();
    expect(tray!.y + tray!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
    await page.evaluate(() => window.__beachDebug!.fastForward(9));
    await expect(page.locator('#money')).toHaveText('$25');
    const guest = page.locator('[data-guest]').first();
    const name = await orderName(guest);
    const tapGuest = async () => {
      if (!mobile) { await guest.click(); return; }
      const point = await guestBody(guest);
      await page.touchscreen.tap(point.x, point.y);
    };
    await tapGuest();
    await expect(page.getByRole('status')).toContainText('Choose a food');
    const wrong = page.locator('[data-food]').filter({ hasNotText: name }).first();
    if (mobile) await wrong.tap(); else await wrong.click();
    await tapGuest();
    await expect(page.getByRole('status')).toContainText('Not their order');
    const food = page.getByRole('button', { name, exact: true });
    if (mobile) await food.tap(); else await food.click();
    await tapGuest();
    await expect(page.getByRole('status')).toContainText('Delivering');
    await expect(page.locator('#money')).toHaveText('$25');
    await page.screenshot({ path: `test-results/beach-${mobile ? 'mobile' : 'desktop'}.png`, fullPage: true });
    await page.evaluate(() => window.__beachDebug!.fastForward(10));
    await expect(page.locator('#money')).not.toHaveText('$25');
    await page.locator('[data-building="juice"] [data-act="upgrade"]').click();
    await page.reload();
    await expect(page.locator('[data-building="juice"] .card-head')).toContainText('Lv.2');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator('#reset').click();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(page.locator('#modal')).toBeHidden();
    expect(errors).toEqual([]);
  });
}
