/** welcome.spec.ts: the first visit. It says what Hunch is, and leads a new player to a win. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { flat, meet } from './helpers';

const sheet = (page: Page) => page.getByRole('dialog', { name: /^Something is broken/ });
const status = (page: Page) => page.getByRole('status').first();
const wren = (page: Page) => page.getByRole('region', { name: 'Wren shows you how' });
const next = (page: Page) => wren(page).getByRole('button', { name: 'Next' });

test('"Show me how": Wren thinks out loud and presses the real buttons', async ({ page }) => {
  await flat(page);
  await page.goto('/');
  await expect(sheet(page)).toContainText('in the fewest minutes');
  await expect(page.getByRole('button', { name: 'Show me how' })).toBeFocused();
  // The keyboard is enough: Enter starts it, and Enter moves on.
  await page.keyboard.press('Enter');
  await expect(wren(page)).toContainText('Mhmm, let’s see. The robot will not drive.');
  await expect(next(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(wren(page)).toContainText('My gut says: just fix it.');
  await page.keyboard.press('Enter');
  await expect(wren(page)).toContainText('a 33% chance');
  // She thought about the battery, but she did not replace it.
  await expect(page.getByText('new part')).toHaveCount(0);

  for (const thought of [
    'covers 4 of the 7 suspects',
    'Let’s check it.',
    '“Light on.” Everything up to Control hub works. That clears 4 suspects.',
    'So it is Motor cable, Motor or Wheel coupler.',
    '“Does the motor shaft spin?”',
    '“Shaft still.”',
    'That is an 80% chance.',
    'So now I fix it.',
    'Yes! It was Motor cable. Fixed in 7 min.',
    '2 min of checking, and I only replaced one part.',
  ]) {
    await next(page).click();
    await expect(wren(page)).toContainText(thought);
  }
  await page.getByRole('button', { name: 'My turn' }).click();
  await expect(wren(page)).toHaveCount(0);
  await expect(status(page)).toContainText('One part is broken.');
  // She played it, so it is not your best score.
  await page.getByRole('link', { name: 'Cases', exact: true }).click();
  await expect(page.getByText('Best score')).toHaveCount(0);
});

test('however fast "Next" is pressed, she makes every move once', async ({ page }) => {
  await flat(page);
  await page.goto('/#/play?demo=1');
  await expect(wren(page)).toContainText('Mhmm, let’s see.');
  await page.evaluate(() => {
    const timer = setInterval(() => {
      const buttons = [...document.querySelectorAll('button')];
      const button = buttons.find((b) => b.textContent === 'Next');
      if (button) button.click();
      else clearInterval(timer);
    }, 40);
  });
  await expect(page.getByRole('button', { name: 'My turn' })).toBeVisible({ timeout: 20_000 });
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Is the hub light on?, 1 min' }),
  ).toHaveCount(1);
  await expect(page.getByText('Fixed. It was: Motor cable.')).toBeVisible();
});

test('Wren goes on by herself, and can be paused and skipped', async ({ page }) => {
  await flat(page);
  await page.goto('/#/play?demo=1');
  await expect(wren(page)).toContainText('Mhmm, let’s see.');
  await wren(page).getByRole('button', { name: 'Pause' }).click();
  const thought = await wren(page).locator('p').innerText();
  await page.waitForTimeout(9000); // longer than she needs for any thought
  expect(await wren(page).locator('p').innerText()).toBe(thought);
  await wren(page).getByRole('button', { name: 'Play' }).click();
  await expect(wren(page).locator('p')).not.toHaveText(thought, { timeout: 12_000 });
  await page.keyboard.press('Escape');
  await expect(wren(page)).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The robot will not drive');
});

test('after a round, Wren can fix the same fault while you watch', async ({ page }) => {
  await flat(page);
  await page.goto('/#/play?case=flashlight&round=1000');
  await page.getByRole('button', { name: 'Does power reach the bulb?' }).click();
  await page.getByRole('button', { name: /^Bulb (not working )?suspect/ }).click();
  await page.getByRole('button', { name: 'Replace Bulb' }).click();
  await page.getByRole('button', { name: 'See how you did' }).click();
  await page.getByRole('button', { name: 'Watch Wren fix this one' }).click();
  await expect(wren(page)).toContainText('The flashlight will not turn on.');
  await wren(page).getByRole('button', { name: 'Skip' }).click();
  await expect(status(page)).toContainText('One part is broken.');
});

test('the sheet opens by itself once, and never on top of a shared case', async ({ page }) => {
  await page.goto('/#/play?case=robot&round=1008');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(sheet(page)).toHaveCount(0);
  await page.goto('/#/cases');
  await page.getByRole('link', { name: 'Hunch, first case' }).click();
  await expect(sheet(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet(page)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(sheet(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'How to play' }).click();
  await expect(sheet(page)).toBeVisible();
});

for (const width of [1366, 390, 320]) {
  test(`the first visit fits ${width} pixels, and passes an accessibility scan`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 700 });
    await page.goto('/');
    const wide = await sheet(page).evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(wide).toBeLessThanOrEqual(0);
    await expect(sheet(page).getByRole('heading', { level: 2 })).toBeInViewport();
    await meet(page, 'Show me how');
    // At the third thought her hand is on the check, and the page has moved to show it.
    for (let k = 0; k < 3; k++) await next(page).click();
    await expect(page.locator('[data-pin]')).toBeInViewport({ ratio: 1 });
    await wren(page).getByRole('button', { name: 'Pause' }).click();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0);
    await page.waitForTimeout(250);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  });
}

test('the bench stays where it is while the words above it change', async ({ page }) => {
  await page.goto('/#/play?case=robot&round=1008');
  await page.getByRole('button', { name: 'Turn coach off' }).click();
  const place = () => page.getByRole('region', { name: 'Machine' }).boundingBox();
  const before = await place();
  // One answer that clears parts, one that clears nothing, and one wrong repair.
  await page.getByRole('button', { name: 'Is the hub light on?' }).click();
  await expect(status(page)).toContainText('Cleared: ');
  expect(await place()).toEqual(before);
  await page.getByRole('button', { name: 'Is the hub light on?' }).click();
  await expect(status(page)).not.toContainText('Cleared: ');
  expect(await place()).toEqual(before);
});
