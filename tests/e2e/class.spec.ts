/** class.spec.ts: a teacher and a student on two devices, with no server between them. */
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { fixFlashlight, flat } from './helpers';

test('a result travels from student to teacher as a file', async ({ browser }) => {
  const teacher = await (await browser.newContext()).newPage();
  await teacher.goto('/#/class');
  await teacher
    .getByLabel('Case to share')
    .selectOption({ label: 'The flashlight will not turn on' });
  await teacher.getByRole('button', { name: 'Make a class' }).click();
  await expect(teacher.getByRole('img', { name: 'Students scan this to play' })).toBeVisible();
  await teacher.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await teacher.getByRole('button', { name: 'Copy link' }).click();
  await expect(teacher.getByText('Link copied.')).toBeVisible();
  const link = await teacher.evaluate(() => navigator.clipboard.readText());

  const student = await (await browser.newContext()).newPage();
  await flat(student);
  await student.goto(link);
  await student.getByRole('button', { name: 'Start' }).click();
  await expect(student.getByRole('alert')).toContainText('Type a nickname');
  await student.getByLabel(/^Nickname/).fill('blue fox');
  await student.getByRole('button', { name: 'Start' }).click();
  // Everyone in class plays the same round for a result, so there is no coach here.
  await expect(student.getByRole('button', { name: 'How to play' })).toBeVisible();
  await expect(student.getByRole('button', { name: 'Turn coach off' })).toHaveCount(0);
  await fixFlashlight(student);
  await student.getByRole('button', { name: 'See how you did' }).click();
  const saving = student.waitForEvent('download');
  await student.getByRole('button', { name: 'Save as a file' }).click();
  const file = await (await saving).path();

  await teacher.getByLabel('Add result files').setInputFiles([
    { name: 'a.json', mimeType: 'application/json', buffer: readFileSync(file) },
    { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from('junk') },
  ]);
  await expect(teacher.getByText('Added 1 result. 1 file or code did not belong')).toBeVisible();
  await expect(teacher.getByRole('rowheader', { name: 'blue fox' })).toBeVisible();
  await expect(teacher.getByText('Talk about this next: replacing before testing.')).toBeVisible();
  const sheet = teacher.waitForEvent('download');
  await teacher.getByRole('button', { name: 'Save as a spreadsheet' }).click();
  expect(readFileSync(await (await sheet).path(), 'utf8')).toContain('blue fox');
});
