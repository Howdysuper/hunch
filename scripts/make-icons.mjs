// make-icons.mjs: draws public/icons/icon.svg at the sizes phones ask for.
// Run it once after changing the icon: node scripts/make-icons.mjs
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';

const dir = new URL('../public/icons/', import.meta.url);
const svg = readFileSync(new URL('icon.svg', dir), 'utf8');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
for (const [size, name] of [
  [192, 'icon-192.png'],
  [512, 'icon-512.png'],
  [512, 'icon-maskable-512.png'],
]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0">${svg.replace('<svg ', `<svg width="${size}" `)}`);
  await page.screenshot({
    path: new URL(name, dir).pathname.replace(/^\/(\w:)/, '$1').replaceAll('%20', ' '),
  });
}
await browser.close();
