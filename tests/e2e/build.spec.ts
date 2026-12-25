/** build.spec.ts: draw a machine, play it, share it, and survive bad files and links. */
import { expect, test } from '@playwright/test';

test('five typed parts become a playable, graded case', async ({ page, context }) => {
  await page.goto('/#/build');
  await page.getByLabel(/^Type the parts in order/).fill('Outlet > Cord > Switch > Motor > Blade');
  await page.getByRole('button', { name: 'Draw it' }).click();
  await expect(page.getByRole('group', { name: 'Diagram: Blade is not working' })).toBeVisible();
  // Each name gets its own first numbers, and the page says that they are guesses.
  await expect(page.getByText('Hunch guessed the numbers from each name.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Motor .* fix 25 min/ })).toBeVisible();
  await expect(page.getByText(/5 suspects\. The best plan is \d+% faster/)).toBeVisible();
  await page.getByRole('button', { name: 'Show the best first move' }).click();
  await expect(page.locator('[data-pin="Best first move"]')).toBeVisible();

  await page.getByRole('button', { name: 'Share it' }).click();
  await expect(page.getByRole('img', { name: 'Scan to play this case' })).toBeVisible();
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Copy link' }).click();
  await expect(page.getByText('Link copied.')).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());

  const friend = await context.newPage();
  await friend.goto(link);
  await expect(friend.getByRole('heading', { name: 'Blade is not working' })).toBeVisible();
  await friend.getByRole('button', { name: 'Play it' }).click();
  await friend.getByRole('button', { name: 'Any power after the switch?' }).click();
  await expect(friend.getByRole('status').first()).toContainText('5 suspects became');
});

test('mistakes are explained next to the box that caused them', async ({ page }) => {
  await page.goto('/#/build?case=flashlight');
  const first = page.getByRole('group', { name: 'Batteries', exact: true });
  await first.getByLabel('Fed by').selectOption({ label: 'Bulb' });
  await expect(page.getByText(/ends up feeding itself/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play it' })).toBeDisabled();
  await first.getByLabel('Fed by').selectOption({ label: 'None (source)' });
  await expect(page.getByRole('button', { name: 'Play it' })).toBeEnabled();
  await first.getByLabel('Fix, min').fill('0');
  await expect(first.getByText('Use 1 to 240 minutes.')).toBeVisible();
});

test('damaged files and links cannot crash the app', async ({ page }) => {
  await page.goto('/#/open?c=garbage');
  await expect(page.getByRole('heading', { name: 'This link did not work' })).toBeVisible();
  await page.goto('/#/join?a=garbage');
  await expect(page.getByRole('heading', { name: 'This class link did not work' })).toBeVisible();
  await page.goto('/#/cases');
  const picker = page.getByLabel('Open a case file');
  for (const text of [
    '{"parts":[',
    '{"parts":[{"name":"<img src=x onerror=alert(1)>"}]}',
    '\u0000',
  ]) {
    await picker.setInputFiles({
      name: 'x.json',
      mimeType: 'application/json',
      buffer: Buffer.from(text),
    });
    await expect(page.getByRole('alert')).toContainText(/damaged/);
  }
});

test('the buttons for looking around never cover a check in the example', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 700 });
  await page.goto('/#/build');
  await expect(page.getByText('Drag to look around')).toBeVisible({ timeout: 20_000 });
  const bar = await page.getByRole('group', { name: 'Look around' }).boundingBox();
  for (const check of await page.locator('[data-move^="test-"]').all()) {
    const box = await check.boundingBox();
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(bar?.y ?? 0);
    expect(await check.evaluate((b) => b.scrollHeight - b.clientHeight)).toBeLessThanOrEqual(1);
  }
});

test('each part is one line, and its numbers stay under their headings', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 700 });
  await page.goto('/#/build');
  await page.getByLabel(/^Type the parts in order/).fill('Outlet > Fuse > Pump > Hose > Sprinkler');
  await page.getByRole('button', { name: 'Draw it' }).click();
  for (const field of ['Fed by', 'Fails', 'Check, min', 'Fix, min']) {
    const boxes = await page.getByLabel(field).all();
    expect(boxes).toHaveLength(5);
    const lefts = await Promise.all(boxes.map(async (b) => (await b.boundingBox())?.x ?? 0));
    expect(Math.max(...lefts) - Math.min(...lefts)).toBeLessThan(2);
  }
  // What people rarely change is behind "More", and it still works.
  await page.getByRole('button', { name: 'More about Fuse' }).click();
  await page.getByLabel('A good check clears').selectOption({ label: 'Only this part' });
  await expect(page.getByRole('button', { name: 'Is the fuse good by itself?' })).toBeVisible();
  await page.getByRole('button', { name: 'Remove Fuse' }).click();
  await expect(page.getByLabel('Fails')).toHaveCount(4);
});
