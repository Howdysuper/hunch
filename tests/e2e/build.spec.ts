/** build.spec.ts: draw a machine, play it, share it, and survive bad files and links. */
import { expect, test } from '@playwright/test';

test('five typed parts become a playable, graded case', async ({ page, context }) => {
  await page.goto('/#/build');
  await page.getByLabel(/^Type the parts in order/).fill('Outlet > Cord > Switch > Motor > Blade');
  await page.getByRole('button', { name: 'Draw it' }).click();
  await expect(page.getByRole('group', { name: 'Diagram: Blade is not working' })).toBeVisible();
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
  await friend.getByRole('button', { name: /as far as the switch/ }).click();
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
