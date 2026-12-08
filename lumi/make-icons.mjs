// Vykreslí ikony sovičky Lumi do PNG (potřebuje Playwright).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = { globalThis: {} };
vm.createContext(ctx);
vm.runInContext(readFileSync('src/shared.js', 'utf8'), ctx);
const svg = ctx.lumiSvg(3, 'happy', 128);

const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of [16, 32, 48, 128]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">
    <div style="width:${size}px;height:${size}px;border-radius:${size * 0.24}px;background:radial-gradient(circle at 50% 30%,#3a3490,#15143a);display:grid;place-items:center">
    ${svg.replace(/width="128" height="128"/, `width="${size * 0.92}" height="${size * 0.92}"`)}</div></body></html>`);
  await page.screenshot({ path: `src/icons/icon${size}.png`, omitBackground: true });
}
await browser.close();
console.log('ikony hotové');
