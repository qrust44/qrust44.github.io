// The share preview (og.jpg, 1200 × 630) that iMessage, Signal, X and others show for a link to the site.
// Draws og.html (the desk from assets/px/desk.png and the site's fonts) and saves it to the site root.
// Run from the site's root folder with a local server on port 8044: node tools/og/make.js
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto("http://localhost:8044/tools/og/og.html"); await p.waitForTimeout(1200);
  await p.screenshot({ path: "og.jpg", type: "jpeg", quality: 88 }); await b.close();
})();
