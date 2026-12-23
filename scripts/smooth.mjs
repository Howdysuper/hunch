/**
 * smooth.mjs
 * What it does: turns the bench by hand for a few seconds and prints how long each frame took.
 * Why it exists: "it feels smooth" is not a number. Run the site first, then
 * `node scripts/smooth.mjs http://localhost:5180`.
 */
import { chromium } from '@playwright/test';

const site = process.argv[2] ?? 'http://localhost:5180';
const browser = await chromium.launch({ channel: 'chrome', headless: false });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await page.addInitScript(() => localStorage.setItem('hunch-view', '{"wish":"bench"}'));
for (const id of ['flashlight', 'robot', 'greenhouse']) {
  await page.goto(`${site}/#/play?case=${id}&round=1008`);
  await page.locator('[data-bench="true"]').waitFor({ timeout: 30_000 });
  await page.waitForTimeout(2500);
  const box = await page.locator('canvas').boundingBox();
  await page.evaluate(() => {
    window.times = [];
    let last = 0;
    const next = (now) => {
      if (last) window.times.push(now - last);
      last = now;
      requestAnimationFrame(next);
    };
    requestAnimationFrame(next);
  });
  await page.mouse.move(box.x + 700, box.y + 250);
  await page.mouse.down();
  for (let k = 0; k < 240; k++) {
    const [x, y] = [220 * Math.sin(k / 30), 50 * Math.sin(k / 21)];
    await page.mouse.move(box.x + 700 + x, box.y + 250 + y);
    await page.waitForTimeout(12);
  }
  await page.mouse.up();
  const times = (await page.evaluate(() => window.times)).sort((a, b) => a - b);
  const at = (share) => times[Math.floor((times.length - 1) * share)].toFixed(1);
  const drawn = await page.locator('canvas').evaluate((c) => c.dataset.share);
  console.log(
    `${id}: middle ${at(0.5)} ms, slowest tenth over ${at(0.9)} ms, ${times.length} frames, share ${drawn}`,
  );
}
await browser.close();
