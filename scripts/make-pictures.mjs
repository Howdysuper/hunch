/**
 * make-pictures.mjs
 * What it does: opens design/pictures.html and saves a photo of every 3D part and machine to public/pictures.
 * Why it exists: the flat view shows the same parts as the bench. Run it after changing a part:
 * start `npm run dev -- --port 5180`, then `npm run pictures`.
 */
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
await page.goto(`${process.argv[2] ?? 'http://localhost:5180'}/design/pictures.html`);
await page.waitForFunction(() => 'pictures' in window, null, { timeout: 60_000 });
const pictures = await page.evaluate(() => window.pictures);
let total = 0;
for (const [name, url] of Object.entries(pictures)) {
  const bytes = Buffer.from(url.split(',')[1], 'base64');
  writeFileSync(`public/pictures/${name}.webp`, bytes);
  total += bytes.length;
}
console.log(`${Object.keys(pictures).length} pictures, ${Math.round(total / 1024)} KB`);
await browser.close();
