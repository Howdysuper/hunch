/** checkup.spec.ts: six machines, practice, six new machines, and results that can be saved. */
import { expect, test, type Page } from '@playwright/test';
import { fixFlashlight, flat, replace } from './helpers';

/** Answer all six machines. `last` replaces the broken part, and "best" makes the best move. */
async function answer(page: Page, moves: (() => Promise<void>)[]): Promise<void> {
  for (const [k, move] of moves.entries()) {
    await expect(page.getByText(`Machine ${k + 1} of 6`)).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await move();
  }
}

test('the checkup compares first moves before and after practice', async ({ page }) => {
  await flat(page);
  await page.goto('/#/checkup');
  const check = (name: string) => () => page.getByRole('button', { name }).click();
  await page.getByRole('button', { name: 'Start part 1' }).click();
  await answer(page, [
    () => replace(page, 'Signal light'),
    check('Is there sound after the microphone?'),
    check('Does the battery read 36 V?'),
    check('Does the video light on it blink?'),
    () => replace(page, 'Power bank'),
    () => replace(page, 'Controller'),
  ]);

  // The answers stay hidden, even after a reload.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Part 1 is saved. Now practice.',
  );
  await page.reload();
  await expect(page.getByText('Cases played since part 1: 0 of 3')).toBeVisible();
  await page.goto('/#/play?case=flashlight');
  await fixFlashlight(page);
  await expect(page.getByRole('button', { name: 'See how you did' })).toBeEnabled();
  await page.goto('/#/checkup');
  await expect(page.getByText('Cases played since part 1: 1 of 3')).toBeVisible();

  await page.getByRole('button', { name: 'Start part 2' }).click();
  await answer(page, [
    () => replace(page, 'Battery'),
    check('Is there water after the filter?'),
    check('Does the cabin light glow?'),
    check('Unscrew the tap: does water come out?'),
    check('Does the board send out sound?'),
    check('Does the board answer the button?'),
  ]);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Best first move: 1 of 6 before, 6 of 6 after',
  );
  await expect(page.getByText('1 player finished both parts.')).toBeVisible();

  const file = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save as a spreadsheet' }).click();
  expect((await file).suggestedFilename()).toBe('hunch-checkups.csv');

  // The next person starts with the other form, and is told nothing about the first.
  await page.getByRole('button', { name: 'Next person: start part 1' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The wall clock stopped');
});
