// Vykreslí ikony Hráze do PNG (potřebuje Playwright).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = { globalThis: {} };
vm.createContext(ctx);
vm.runInContext(readFileSync('src/shared.js', 'utf8'), ctx);
const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of [16, 32, 48, 128]) {
  // Hlava bobra 16×16 v celých násobcích, ať pixely zůstanou ostré.
  const scale = Math.max(1, Math.floor(size / 16));
  const inner = 16 * scale;
  const svg = ctx.beaverSvg('calm', inner, 'head');
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">
    <div style="width:${size}px;height:${size}px;background:#0c0b10;display:grid;place-items:center;border-radius:${size >= 48 ? size * 0.12 : 0}px">${svg}</div></body></html>`);
  await page.screenshot({ path: `src/icons/icon${size}.png`, omitBackground: true });
}
await browser.close();
console.log('ikony hotové');
