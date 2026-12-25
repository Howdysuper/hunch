/** quality.spec.ts: offline use, accessibility, zoom, and reduced motion. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { fixFlashlight, flat, meet, partBox } from './helpers';

const SCREENS = [
  'play',
  'play?case=greenhouse',
  'play?lesson=use-it',
  'play?demo=1',
  'cases',
  'build',
  'build?case=coffee',
  'class',
  'how',
  'checkup',
  'call?round=1234',
  'open?c=bad',
];

async function finishFlashlight(page: Page): Promise<void> {
  await fixFlashlight(page);
  await page.getByRole('button', { name: 'See how you did' }).click();
  await expect(page.getByRole('region', { name: 'Your moves' })).toBeVisible();
}

test('builds, plays and reviews a case with no network', async ({ page, context }) => {
  await flat(page);
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  await meet(page);
  await finishFlashlight(page);
  await page.getByRole('link', { name: 'Build your own machine' }).click();
  await page.getByLabel(/^Type the parts in order/).fill('Tank > Pump > Hose');
  await page.getByRole('button', { name: 'Draw it' }).click();
  await page.getByRole('button', { name: 'Play it' }).click();
  await page.getByRole('button', { name: 'Any flow after the pump?' }).click();
  await expect(page.getByRole('status').first()).toContainText('3 suspects became');
});

/** Problems an accessibility scan can find. People still need to test it too. */
async function problems(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`);
}

for (const hash of SCREENS) {
  test(`${hash} passes an accessibility scan`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/#/${hash}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForTimeout(250);
    expect(await problems(page)).toEqual([]);
  });
}

test('the review passes an accessibility scan', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/play?case=flashlight');
  await finishFlashlight(page);
  expect(await problems(page)).toEqual([]);
});

// 1366 pixels at 200% zoom is 683. 320 is the narrowest phone, and 1280 at 400% zoom.
for (const width of [683, 390, 320]) {
  test(`fits ${width} pixels without sideways scrolling`, async ({ page }) => {
    await flat(page);
    await page.setViewportSize({ width, height: 700 });
    const wide = (): Promise<number> =>
      page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    for (const hash of SCREENS) {
      await page.goto(`/#/${hash}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.waitForTimeout(150);
      expect(await wide(), hash).toBeLessThanOrEqual(0);
    }
    await page.goto('/#/play?case=flashlight');
    await finishFlashlight(page);
    expect(await wide(), 'review').toBeLessThanOrEqual(0);
  });
}

test('does not animate when the device asks for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/play?case=robot&round=1008');
  await page.getByRole('button', { name: 'Is the hub light on?' }).click();
  const time = await partBox(page, 'Battery').evaluate(
    (el) => getComputedStyle(el).transitionDuration,
  );
  expect(new Set(time.split(', '))).toEqual(new Set(['0s']));
});
