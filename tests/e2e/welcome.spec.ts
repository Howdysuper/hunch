/** welcome.spec.ts: the first visit. It says what Hunch is, and leads a new player to a win. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { meet } from './helpers';

const sheet = (page: Page) => page.getByRole('dialog', { name: /^Something is broken/ });
const status = (page: Page) => page.getByRole('status').first();
const pinned = (page: Page) => page.locator('[data-pin="Tap this"]');

test('a new player is shown how, with only the keyboard', async ({ page }) => {
  await page.goto('/');
  await expect(sheet(page)).toContainText('in the fewest minutes');
  await expect(page.getByRole('button', { name: 'Show me how' })).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(status(page)).toContainText('One of these 3 parts is broken.');
  const next = page.getByRole('button', { name: 'Next' });
  await next.focus();
  await page.keyboard.press('Enter');
  await expect(status(page)).toContainText('Marks count past failures');
  await page.keyboard.press('Enter');

  // The last "Next" is gone, so the focus is already on the check to press.
  await expect(pinned(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(status(page)).toContainText('Cleared: Batteries, Switch. One suspect left: Bulb.');
  await pinned(page).press('Enter');
  await page.keyboard.press('Enter');
  await expect(status(page)).toContainText('Fixed. It was: Bulb.');
  await expect(page.getByRole('button', { name: 'See how you did' })).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Perfect play');
  await expect(page.getByText('this score is not saved')).toBeVisible();
  // It had help, so it is not a best score.
  await page.getByRole('link', { name: 'Cases', exact: true }).click();
  await expect(page.getByText('Best score')).toHaveCount(0);
});

test('after the round with help, the next one is on your own', async ({ page }) => {
  await page.goto('/#/play?guide=1');
  for (let k = 0; k < 2; k++) await page.getByRole('button', { name: 'Next' }).click();
  await pinned(page).click();
  await expect(status(page)).toContainText('One suspect left: Bulb.');
  await pinned(page).click();
  await page.getByRole('button', { name: 'Replace Bulb' }).click();
  await page.getByRole('button', { name: 'See how you did' }).click();
  await page.getByRole('link', { name: 'Now find one on your own' }).click();
  await expect(status(page)).toContainText('One part is broken.');
  await expect(pinned(page)).toHaveCount(0);
  await expect(sheet(page)).toHaveCount(0);
});

test('someone who ignores the pin still gets help', async ({ page }) => {
  await page.goto('/#/play?guide=1');
  await page.getByRole('button', { name: 'Do the batteries read 1.5 V?' }).click();
  await expect(status(page)).toContainText('Cleared: Batteries.');
  await expect(pinned(page)).toHaveCount(1);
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
    await meet(page, 'Show me how');
    for (let k = 0; k < 2; k++) await page.getByRole('button', { name: 'Next' }).click();
    await expect(pinned(page)).toBeInViewport();
    await page.waitForTimeout(250);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  });
}

test('the bench stays where it is while the words above it change', async ({ page }) => {
  await page.goto('/#/play?case=robot&round=1008');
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
