/* Collection: every line the typewriter on the home page has shown you, in six tiers of rarity.
   Remembered in this browser only. */
(function () {
  const box = document.getElementById("co-tiers"); if (!box || !window.QR_TIERS) return;
  const seen = () => new Set(window.qrLines ? qrLines.seen() : []);
  const CATS = ["sit", "loaf", "lying", "sleeping", "stretch", "box"];
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const total = QR_TIERS.reduce((a, t) => a + t.lines.length, 0);
  function render() {
    const got = seen(); let n = 0;
    box.innerHTML = QR_TIERS.map(t => {
      const have = t.lines.filter(l => got.has(l)).length; n += have;
      const odds = t.w ? t.lines.map(qrOdds).filter((v, i, a) => a.indexOf(v) === i).map(v => v.toLocaleString("en-US")).join(" or ") : Math.round(t.lines.length / t.weight).toLocaleString("en-US");
      const cards = t.lines.map((l, i) => got.has(l)
        ? `<li class="co-card got">${l === window.QR_RARE ? `<img src="assets/ui/trio.png" alt="" class="co-trio">` : `<img src="assets/cat/${CATS[(i + t.id.length) % CATS.length]}.png" alt="" class="co-cat">`}<q>${esc(l)}</q></li>`
        : `<li class="co-card"><span class="co-lock" aria-label="Not found yet">${"▒".repeat(Math.min(16, Math.max(5, l.length / 2 | 0)))}</span></li>`).join("");
      return `<section class="co-tier t-${t.id}"><h3><span class="co-badge">${t.name}</span> <span class="co-have">${have} / ${t.lines.length}</span> <span class="co-odds">each about 1 in ${odds} lines</span></h3><ul class="co-grid">${cards}</ul></section>`;
    }).join("");
    const pct = Math.round(n / total * 100);
    document.getElementById("co-count").textContent = `${n} / ${total}`;
    const bar = document.getElementById("co-bar"); bar.style.setProperty("--p", pct + "%"); bar.setAttribute("aria-valuenow", pct);
    const myth = window.QR_RARE;
    document.getElementById("co-msg").textContent = got.has(myth) ? "You found the mythic one. Peace, love, anarchy." : n === total - 1 ? "Everything but the rarest one. Good luck." : n === 0 ? "Nothing yet. Go to the home page and watch the line under my name." : n < 10 ? "A good start." : n < total / 2 ? "Keep going." : "More than half. Nice.";
  }
  // draw a line right here, at most one every 12 seconds, with the same odds as the home page
  const live = document.getElementById("co-live"), btn = document.getElementById("co-next");
  let last = "";
  btn.addEventListener("click", () => {
    if (btn.disabled) return;
    const l = (last = qrDraw(last)), t = qrTierOf(l);
    live.innerHTML = `<span class="tier-${t.id}">${esc(l)}</span> <span class="co-odds">${t.name}</span>` + (l === window.QR_RARE ? ` <img src="assets/ui/trio.png" alt="" class="rot-trio">` : "");
    if (window.qrLines) qrLines.mark(l); render();
    let s = 12; btn.disabled = true; const lab = "Draw a line";
    btn.textContent = `Next one in ${s}s`;
    const iv = setInterval(() => { if (--s <= 0) { clearInterval(iv); btn.disabled = false; btn.textContent = lab; } else btn.textContent = `Next one in ${s}s`; }, 1000);
  });
  document.getElementById("co-reset").addEventListener("click", () => {
    const sure = document.getElementById("co-sure");
    if (!sure.checked) { const lb = sure.closest("label"); lb.classList.add("shake"); setTimeout(() => lb.classList.remove("shake"), 500); return; }
    try { localStorage.removeItem("qr:seen"); } catch (e) {} location.reload();
  });
  render();
})();
