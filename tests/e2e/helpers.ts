/** helpers.ts: finding things the way a person using a screen reader would. */
import type { Locator, Page } from '@playwright/test';

/** A part on the diagram. "Motor" must not also find "Motor cable". */
export const partBox = (page: Page, name: string): Locator =>
  page.getByRole('button', {
    name: new RegExp(`^${name} (not working )?(suspect|cleared|new part|fixed)`),
  });

/** Close the welcome sheet, which opens by itself on the first visit. */
export const meet = (page: Page, button = 'Just let me play'): Promise<void> =>
  page.getByRole('button', { name: button }).click();

/** Replace a part: press it, then confirm. */
export async function replace(page: Page, name: string): Promise<void> {
  await partBox(page, name).click();
  await page.getByRole('button', { name: `Replace ${name}` }).click();
}

/** Replace each part of the flashlight in turn until it works. */
export async function fixFlashlight(page: Page): Promise<void> {
  for (const part of ['Batteries', 'Switch', 'Bulb']) {
    if (await partBox(page, part).isDisabled()) return;
    await replace(page, part);
  }
}
