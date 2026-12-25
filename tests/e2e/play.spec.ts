/** play.spec.ts: a whole game with the mouse, and another with only the keyboard. */
import { expect, test, type Page } from '@playwright/test';
import { meet, replace } from './helpers';

/** Round 1008 of the robot case hides the fault in the motor cable. */
const ROBOT = '/#/play?case=robot&round=1008';

const check = (page: Page, name: string) => page.getByRole('button', { name });
const status = (page: Page) => page.getByRole('status').first();

test('under the welcome sheet is a case, and a first move takes one click', async ({ page }) => {
  await page.goto('/');
  await meet(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'The flashlight will not turn on',
  );
  await check(page, 'Does power reach the bulb?').click();
  await expect(status(page)).toContainText('3 suspects became');
});

test('the example game from the brief, with the mouse', async ({ page }) => {
  await page.goto(ROBOT);
  await replace(page, 'Battery');
  await expect(status(page)).toContainText('Battery was not the fault. 7 suspects became 6.');
  await check(page, 'Is the battery strong enough?').click();
  await check(page, 'Is the hub light on?').click();
  await expect(status(page)).toContainText('Light on. 6 suspects became 3.');
  await replace(page, 'Motor');
  await check(page, 'Does power reach the motor?').click();
  await replace(page, 'Motor cable');
  await expect(status(page)).toContainText('Fixed. It was: Motor cable.');

  await page.getByRole('button', { name: 'See how you did' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Fixed in 29 min. The best plan takes 7 min.',
  );
  await expect(page.getByText('39', { exact: true })).toBeVisible();
  // It opens on the most expensive move, and shows the better one on the diagram.
  await expect(page.getByRole('heading', { name: 'Before move 4 of 6' })).toBeVisible();
  await expect(page.locator('[data-pin="Better move"]')).toContainText(
    'Does the motor shaft spin?',
  );
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Before move 5 of 6' })).toBeVisible();
  await expect(page.getByText('13.4 min')).toBeVisible();
});

test('a perfect game with only the keyboard', async ({ page }) => {
  await page.goto(ROBOT);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  /** Press a key until the wanted button has the focus. */
  const reach = async (label: RegExp, key: string): Promise<void> => {
    for (let k = 0; k < 40; k++) {
      const now = await page.evaluate(() => document.activeElement?.textContent);
      if (label.test(now ?? '')) return;
      await page.keyboard.press(key);
    }
    throw new Error(`Could not reach ${label}`);
  };
  await reach(/^Battery(suspect|cleared)/, 'Tab');
  await reach(/^Is the hub light on/, 'ArrowRight');
  await page.keyboard.press('Enter');
  await reach(/^Does the motor shaft spin/, 'ArrowRight');
  await page.keyboard.press('Enter');
  await expect(status(page)).toContainText('Shaft still. 3 suspects became 2.');
  // Open a part, change your mind, and the focus comes back to it.
  await reach(/^Motor(suspect|cleared)/, 'ArrowLeft');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await reach(/^Motor cable(suspect|cleared)/, 'ArrowLeft');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(status(page)).toContainText('Fixed. It was: Motor cable.');
  await expect(page.getByRole('button', { name: 'See how you did' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Every move was the best one');
});

test('the list view plays the same game', async ({ page }) => {
  await page.goto(ROBOT);
  await page.getByRole('button', { name: 'Show as a list' }).click();
  await page.getByRole('button', { name: 'Check Is the hub light on?' }).click();
  await expect(status(page)).toContainText('Light on. 7 suspects became 3.');
  await expect(page.getByText('Fed by Control hub.')).toBeVisible();
  await page.getByRole('button', { name: 'Replace Motor cable 5 min' }).click();
  await expect(status(page)).toContainText('Fixed. It was: Motor cable.');
});

test('a lesson starts with a move already made, then suggests what to practice', async ({
  page,
}) => {
  await page.goto('/#/play?lesson=keep-list');
  await expect(status(page)).toContainText('One check is already done for you. 3 suspects left.');
  // The horn worked, so the battery is fine. Replacing it is the mistake this lesson is about.
  await replace(page, 'Battery');
  await replace(page, 'Wire');
  await page.getByRole('button', { name: 'See how you did' }).click();
  await expect(
    page.getByText('Battery was already cleared, so 3 min went to a part'),
  ).toBeVisible();
  await expect(page.getByText('The idea:')).toBeVisible();
  await page.getByRole('link', { name: 'Cases', exact: true }).click();
  await expect(page.getByRole('heading', { name: /^Work on this next/ })).toBeVisible();
});

test('a link to a case that is not here says so, and never opens another one', async ({ page }) => {
  await page.goto('/#/play?case=toaster');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'There is no case called “toaster”',
  );
  await page.getByRole('link', { name: 'See all the cases' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cases');
});

test('on a small laptop the whole robot case fits without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 700 });
  await page.goto(ROBOT);
  await expect(page.getByText('Round 1008')).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(700);
});

test('on a phone every part has its name in the picture, clear of the buttons', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/#/play?case=vacuum&round=1008');
  const names = page.locator('[class*="names"] > span');
  await expect(names).toHaveText([
    'Cord',
    'Switch',
    'Circuit board',
    'Motor',
    'Filter',
    'Dust bag',
    'Hose',
    'Brush head',
  ]);
  const last = await names.last().boundingBox();
  const buttons = await page.getByRole('button', { name: 'Turn left' }).boundingBox();
  expect(last && buttons && last.y + last.height <= buttons.y).toBe(true);
});
