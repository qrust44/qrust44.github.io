/* fx.js: point at a heading and it gets encrypted, then decrypted again.
   A wave of cipher text runs over the letters from left to right, and right behind it
   the letters resolve back, one by one. The original text is put back exactly as it was,
   so translations and links are untouched. */
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const CIPHER = "ABCDEFabcdef0123456789+/=";
  // only the big headings: the small ones (cards, lists, the menu) stay still
  const SEL = "main h1, main .content h2, main .hero h2, .door-t";
  const busy = new WeakSet();
  const rnd = () => CIPHER[(Math.random() * CIPHER.length) | 0];
  function run(el) {
    // previews of documents you can download stay still: they show the final text
    if (busy.has(el) || el.closest("[data-doc]") || el.querySelector(".ch, input, svg, img")) return;
    // a long heading wraps over several lines, and changing letters would make the lines jump: it stays still
    if (el.textContent.trim().length > 32) return;
    busy.add(el);
    const html = el.innerHTML, label = el.textContent.trim();
    const setLabel = !el.hasAttribute("aria-label") && el.tagName !== "A";
    if (setLabel) el.setAttribute("aria-label", label);
    const cells = [], big = el.matches("main h1");   // the biggest headings get the full wave, the rest a short, light one
    (function walk(node) {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 3) {
          const f = document.createDocumentFragment();
          for (const c of n.textContent) {
            const s = document.createElement("span"); s.className = "fx-ch"; s.textContent = c; s.setAttribute("aria-hidden", "true");
            if (c.trim()) cells.push([s, c, big || Math.random() < .45]);   // on the smaller headings fewer than half the letters take part
            f.appendChild(s);
          }
          n.replaceWith(f);
        } else if (n.nodeType === 1 && !n.classList.contains("pxd")) walk(n);
      }
    })(el);
    const n = cells.length, t0 = performance.now();
    const dur = big ? Math.min(1300, 420 + n * 26) : Math.min(700, 280 + n * 14);
    function frame(now) {
      const p = (now - t0) / dur;
      cells.forEach(([s, c, on], i) => {
        if (!on) return;
        const x = i / Math.max(1, n - 1);
        const enc = p * 1.6 - x * .6;          // the cipher wave
        const dec = (p - .35) * 1.6 - x * .6;  // the decryption, right behind it
        if (dec >= 0) { s.textContent = c; s.className = "fx-ch"; }
        else if (enc >= 0) { s.textContent = rnd(); s.className = "fx-ch fx-enc"; }
      });
      if (p < 1.05) requestAnimationFrame(frame);
      else { el.innerHTML = html; if (setLabel) el.removeAttribute("aria-label"); setTimeout(() => busy.delete(el), 200); }
    }
    requestAnimationFrame(frame);
  }
  document.addEventListener("pointerover", e => {
    const el = e.target.closest && e.target.closest(SEL);
    if (el && !el.contains(e.relatedTarget)) run(el);
  });
})();
