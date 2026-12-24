/** call.spec.ts: "Call it" asks five questions, explains mistakes, and works with the keyboard. */
import { expect, test } from '@playwright/test';
import { makeCalls } from '../../src/game/call';
import { has } from '../../src/engine/solver';

const calls = makeCalls(1234);

test('five calls: one wrong with reasons, four right', async ({ page }) => {
  await page.goto('/#/call?round=1234');
  for (const [k, { round, before, after }] of calls.entries()) {
    await expect(page.getByText(`Call ${k + 1} of 5`)).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    const answer = page.getByRole('button', { name: 'Check my answer' });
    await expect(answer).toBeDisabled();
    const cross = (i: number) => page.locator(`[data-move="swap-${i}"]`);
    const parts = round.c.parts.map((_, i) => i).filter((i) => has(before, i));
    if (k === 0) {
      // Cross off the broken part, which is always a mistake.
      await cross(round.fault).press('Enter');
      await expect(cross(round.fault)).toHaveAttribute('aria-pressed', 'true');
      await answer.press('Enter');
      await expect(page.getByRole('heading', { level: 2 })).toContainText('Not quite.');
      await expect(page.getByText('So it is still a suspect.')).toBeVisible();
    } else {
      for (const i of parts.filter((i) => !has(after, i))) await cross(i).click();
      await answer.click();
      await expect(page.getByRole('heading', { level: 2 })).toContainText('You called it.');
    }
    await page.getByRole('button', { name: k === 4 ? 'See how you did' : 'Next machine' }).click();
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You called 4 of 5');
  await page.getByRole('button', { name: '5 more' }).click();
  await expect(page.getByText('Call 1 of 5')).toBeVisible();
});
