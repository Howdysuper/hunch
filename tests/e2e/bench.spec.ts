/** bench.spec.ts: the 3D bench plays the same game, and gets out of the way when it should. */
import { expect, test, type Page } from '@playwright/test';
import { READY_CASES } from '../../src/cases';
import { partBox, replace } from './helpers';

/**
 * Ask for 3D instead of waiting for "fast enough". GitHub's computers have no graphics chip, and
 * drawing every moving picture there takes minutes. So there each move is drawn once, at its end.
 */
async function askFor(page: Page, wish: 'bench' | 'flat'): Promise<void> {
  if (process.env.CI) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(
    (w) => localStorage.setItem('hunch-view', JSON.stringify({ wish: w })),
    wish,
  );
}

const board = (page: Page) => page.getByRole('group', { name: /^Diagram/ });
/** The picture of a part on the flat board, but not of the foam it sits in. */
const photo = (page: Page, k: number) => board(page).locator('img:not([src*="-tray"])').nth(k);
const inBench = (page: Page): Promise<void> =>
  expect(board(page)).toHaveAttribute('data-bench', 'true', {
    timeout: process.env.CI ? 60_000 : 25_000,
  });

/** Replace suspects in order until the machine works. Without a mouse if `keys` is true. */
async function fixIt(page: Page, names: string[], keys: boolean): Promise<void> {
  for (const name of names) {
    const box = partBox(page, name);
    if (!(await box.count()) || (await box.isDisabled())) continue;
    if ((await box.getAttribute('data-state')) !== 'suspect') continue;
    const confirm = page
      .getByRole('group', { name: /^Replace/ })
      .getByRole('button')
      .first();
    if (keys) {
      await box.press('Enter');
      await expect(confirm).toBeFocused(); // so the next press needs no Tab
      await page.keyboard.press('Enter');
    } else {
      await box.click();
      await confirm.click();
    }
    // The question closes in the same step that updates every label, so wait for that.
    await expect(confirm).toBeHidden();
  }
  await expect(page.getByRole('button', { name: 'See how you did' })).toBeVisible();
}

READY_CASES.forEach((r, k) => {
  const keys = k % 2 === 1;
  test(`3D: ${r.id} can be fixed with the ${keys ? 'keyboard' : 'mouse'}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await askFor(page, 'bench');
    await page.goto(`/#/play?case=${r.id}&round=1008`);
    await inBench(page);
    await fixIt(
      page,
      r.drawing.parts.map((p) => p.name),
      keys,
    );
    expect(errors).toEqual([]);
  });
});

test('switching to flat and back moves no buttons', async ({ page }) => {
  await askFor(page, 'bench');
  await page.goto('/#/play?case=robot&round=1008');
  await inBench(page);
  const inThree = await partBox(page, 'Motor').boundingBox();
  await page.getByRole('button', { name: 'Flat view' }).click();
  await expect(page.locator('canvas')).toHaveCount(0);
  expect(await partBox(page, 'Motor').boundingBox()).toEqual(inThree);
  await page.getByRole('button', { name: '3D view' }).click();
  await inBench(page);
  expect(await partBox(page, 'Motor').boundingBox()).toEqual(inThree);
});

test('without 3D on the device, the flat board stays and nothing breaks', async ({ page }) => {
  await askFor(page, 'bench');
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/#/play?case=flashlight');
  await page.waitForTimeout(2500);
  await expect(board(page)).toHaveAttribute('data-bench', 'false');
  await replace(page, 'Batteries');
  await expect(page.getByRole('status').first()).not.toContainText('One part is broken');
});

/** Moving pictures drawn so far. */
const frames = async (page: Page): Promise<number> =>
  Number(await page.locator('canvas').getAttribute('data-frames'));
/** Wait until nothing moves and the picture is finished. */
const rests = (page: Page): Promise<void> =>
  expect(page.locator('canvas')).toHaveAttribute('data-resting', 'true', { timeout: 25_000 });

test('with reduced motion, a move draws the result at once and then rests', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await askFor(page, 'bench');
  await page.goto('/#/play?case=robot&round=1008');
  await inBench(page);
  await rests(page);
  const before = await frames(page);
  await page.getByRole('button', { name: 'Is the hub light on?' }).click();
  await page.waitForTimeout(1000);
  await rests(page);
  const after = await frames(page);
  expect(after).toBeGreaterThan(before);
  expect(after - before).toBeLessThan(8); // pointing at the check, then running it
  await page.waitForTimeout(1000);
  expect(await frames(page)).toBe(after);
});

test('a bench at rest draws nothing, to save the battery', async ({ page }) => {
  await askFor(page, 'bench');
  await page.goto('/#/play?case=robot&round=1008');
  await inBench(page);
  await rests(page);
  const before = await frames(page);
  await page.waitForTimeout(1000);
  expect(await frames(page)).toBe(before);
});

test('you can look around, press a part there, and come back', async ({ page }) => {
  await askFor(page, 'bench');
  await page.goto('/#/play?case=robot&round=1008');
  await inBench(page);
  await rests(page);
  const home = await partBox(page, 'Motor').boundingBox();
  await page.getByRole('button', { name: 'Turn left' }).click();
  await rests(page);
  expect(await partBox(page, 'Motor').boundingBox()).not.toEqual(home);
  // A label is only a name now, but it still works.
  await partBox(page, 'Motor').click();
  await expect(page.getByRole('group', { name: 'Replace Motor?' })).toBeVisible();
  await page.keyboard.press('Escape');
  // Only a move turns the bench back. Other buttons on the page leave it as it is.
  await page.getByRole('button', { name: 'Turn coach off' }).click();
  await rests(page);
  await page.getByRole('button', { name: 'Back to the bench' }).click();
  await rests(page);
  await page.mouse.move(2, 2);
  await expect.poll(() => partBox(page, 'Motor').boundingBox()).toEqual(home);
});

test('dragging turns the bench, and a short press picks the part under it', async ({ page }) => {
  await askFor(page, 'bench');
  await page.goto('/#/play?case=robot&round=1008');
  await inBench(page);
  await rests(page);
  const label = await partBox(page, 'Motor').boundingBox();
  if (!label) throw new Error('The motor has no label');
  const [x, y] = [label.x + label.width / 2, label.y - 30];
  await page.mouse.click(x, y);
  await expect(page.getByRole('group', { name: 'Replace Motor?' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, { steps: 5 });
  await page.mouse.move(x + 120, y - 20, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole('button', { name: 'Back to the bench' })).toBeVisible();
});

test('3D works with no network', async ({ page, context }) => {
  await askFor(page, 'bench');
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  await inBench(page);
});

test('the review can be dragged through time, up to the fixed machine', async ({ page }) => {
  await askFor(page, 'flat');
  await page.goto('/#/play?case=flashlight&round=1008');
  await fixIt(page, ['Batteries', 'Switch', 'Bulb'], false);
  await page.getByRole('button', { name: 'See how you did' }).click();
  const slider = page.getByRole('slider', { name: 'Drag to go back in time' });
  await slider.press('End');
  await expect(page.getByRole('heading', { name: 'Fixed', exact: true })).toBeVisible();
  await expect(page.getByText('the best plan had already fixed it')).toBeVisible();
  await slider.press('Home');
  await expect(page.getByRole('heading', { name: /^Before move 1 of/ })).toBeVisible();
});

test('a chosen shape is saved and shared', async ({ page }) => {
  await askFor(page, 'flat');
  await page.goto('/#/build');
  await page.getByRole('button', { name: 'Start from this one' }).click();
  await page
    .getByRole('button', { name: /^More about/ })
    .nth(2)
    .click();
  await page.getByLabel('Shape').selectOption('motor');
  await expect(photo(page, 2)).toHaveAttribute('src', '/pictures/motor.webp');
  await page.getByRole('button', { name: 'Play it' }).click();
  await expect(photo(page, 2)).toHaveAttribute('src', '/pictures/motor.webp');
});
