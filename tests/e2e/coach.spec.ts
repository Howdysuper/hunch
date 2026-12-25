/** coach.spec.ts: after every move, Wren puts it next to the best one. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { flat, partBox, replace } from './helpers';

const ROBOT = '/#/play?case=robot&round=1008';
const coach = (page: Page) => page.getByRole('region', { name: 'Coach' });
const check = (page: Page, name: string) => page.getByRole('button', { name });

test('a slow move is put next to the faster one, on the strip and on the bench', async ({
  page,
}) => {
  await page.goto(ROBOT);
  await replace(page, 'Battery');
  await expect(coach(page)).toContainText('there was a faster move');
  await expect(coach(page)).toContainText('Battery had a 33% chance (6 of the 18 marks left).');
  await expect(coach(page)).toContainText('1 min sooner');
  await expect(page.locator('[data-pin="This was faster"]')).toContainText('Is the hub light on?');
  // It never stands in the way: the next move takes one press, and the old advice goes at once.
  await check(page, 'Is the hub light on?').click();
  await expect(page.locator('[data-pin]')).toHaveCount(0);
  await expect(coach(page)).toContainText('Best move!');
  await expect(coach(page)).not.toContainText('sooner');
  await page.keyboard.press('Escape');
  await expect(coach(page)).toHaveCount(0);
});

test('she steps aside when you open a part, so nothing covers "Replace"', async ({ page }) => {
  await flat(page);
  await page.goto(ROBOT);
  await replace(page, 'Battery');
  await expect(coach(page)).toBeVisible();
  // The lowest part on the screen, right above her strip.
  await partBox(page, 'Motor').click();
  await expect(coach(page)).toHaveCount(0);
  await check(page, 'Replace Motor').click();
  await expect(coach(page)).toContainText('Motor had');
});

test('a lucky repair is praised for nothing', async ({ page }) => {
  await flat(page);
  await page.goto(ROBOT);
  await replace(page, 'Motor cable');
  await expect(coach(page)).toContainText('It worked, but it was a gamble.');
  await page.getByRole('button', { name: 'See how you did' }).click();
  await expect(coach(page)).toHaveCount(0);
});

test('the coach can be turned off, and stays off', async ({ page }) => {
  await flat(page);
  await page.goto(ROBOT);
  await check(page, 'Turn coach off').click();
  await page.reload();
  await replace(page, 'Battery');
  await expect(page.getByRole('status').first()).toContainText('Battery was not the fault.');
  await page.waitForTimeout(1500);
  await expect(coach(page)).toHaveCount(0);
});

for (const width of [1366, 390, 320]) {
  test(`the coach fits ${width} pixels, and passes an accessibility scan`, async ({ page }) => {
    await flat(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 700 });
    await page.goto(ROBOT);
    await replace(page, 'Battery');
    await expect(coach(page)).toBeVisible();
    await expect(check(page, 'Got it')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('[data-pin="This was faster"]')).toBeInViewport({ ratio: 1 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0);
    const wide = await coach(page).evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(wide).toBeLessThanOrEqual(0);
    await page.waitForTimeout(250);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  });
}

test('at laptop height, Wren never stands in front of a part', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 700 });
  await page.goto('/#/play?demo=1');
  const strip = page.getByRole('region', { name: 'Wren shows you how' });
  await expect(strip).toContainText('Mhmm, let’s see');
  await expect
    .poll(async () => {
      const edge = (await strip.boundingBox())?.y ?? 0;
      const last = (await page.locator('[data-move]').last().boundingBox()) ?? { y: 0, height: 0 };
      return last.y + last.height <= edge;
    })
    .toBe(true);
});

for (const width of [1366, 1280, 1100])
  test(`on a screen ${width} wide, the words in the coach's bars never overlap`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    // Eight suspects, split 3 and 5: the most dots that a ready case can put in one bar.
    await page.goto('/#/play?case=vacuum&round=1008');
    await check(page, 'Is the power light on?').click();
    await expect(coach(page)).toContainText('on average');
    const spills = await coach(page)
      .locator('ul')
      .evaluateAll((bars) => bars.filter((b) => b.scrollWidth > b.clientWidth + 1).length);
    expect(spills).toBe(0);
  });

test.describe('without the offline copy', () => {
  // The offline copy would hand over the engine that this test takes away.
  test.use({ serviceWorkers: 'block' });
  test('if the engine breaks, the meter says so and the game goes on', async ({ page }) => {
    await page.route('**/solver.worker*', (route) => route.abort());
    await page.goto('/#/play?case=robot&round=1008');
    await page.getByRole('button', { name: 'Is the hub light on?' }).click();
    await expect(page.locator('[data-meter]')).toContainText('no answer');
    await page.getByRole('button', { name: /^Motor cable/ }).click();
    await expect(page.getByRole('button', { name: /^Replace Motor cable/ })).toBeVisible();
  });
});

test('the buttons for looking around never cover the question about a part', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 700 });
  await page.goto('/#/play?case=robot&round=1008');
  await expect(page.getByText('Drag to look around')).toBeVisible({ timeout: 20_000 });
  for (const part of ['Motor cable', 'Motor', 'Wheel coupler']) {
    await partBox(page, part).click();
    // A covered button can never be pressed, so waiting longer does not hide the problem.
    await page.getByRole('button', { name: 'Leave it' }).click({ timeout: 15_000 });
  }
});
