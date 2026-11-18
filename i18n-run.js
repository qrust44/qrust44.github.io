/* Runs right after cs.js: translates the page, then keeps translating whatever scripts add later. */
(function () {
  const r = document.documentElement;
  if (r.getAttribute("lang") !== "cs" || !window.QR_CS) { r.classList.remove("i18n-wait"); return; }
  const D = QR_CS, norm = s => s.replace(/<abbr class="gl"[^>]*>(.*?)<\/abbr>/g, "$1").replace(/\s+/g, " ").trim();
  const INLINE = new Set(["A", "B", "I", "EM", "STRONG", "CODE", "KBD", "SPAN", "BR", "SMALL", "SUP", "SUB", "Q", "ABBR", "MARK", "S", "U", "TIME", "WBR"]);
  const SKIP = "script, style, svg, pre, code, kbd, textarea, :not(html)[lang='cs'], [data-no-i18n], #rot, .term";
  const ATTRS = ["title", "aria-label", "placeholder", "alt", "data-d", "data-alt", "data-note", "data-title", "data-gl"];
  // texts that scripts build with numbers in them
  const RULES = [
    [/^\/ (\d+) chapters on this page$/, (m, n) => `/ ${n} ${n < 5 ? "kapitoly" : "kapitol"} na této stránce`],
    [/^each about 1 in (.+) lines$/, (m, n) => `každá zhruba 1 z ${n.replace(/,/g, " ").replace(" or ", " nebo ")} hlášek`],
    [/^Next one in (\d+)s$/, (m, n) => `Další za ${n} s`],
    [/^(\d+) \/ (\d+) steps done$/, (m, a, b) => `Hotovo ${a} / ${b} kroků`],
    [/^(\d+) × (\d+) characters$/, (m, a, b) => `${a} × ${b} znaků`],
    [/^(\d+) directories, (\d+) files$/, (m, a, b) => `${a} složek, ${b} souborů`],
    [/^(\d+) pages and places$/, (m, a) => `${a} stránek a míst`],
    [/^about ([\d.,]+) (seconds|minutes|hours|days|years|thousand years|million years|billion years)$/, (m, n, u) => `zhruba ${n.replace(/,/g, " ").replace(".", ",")} ${{ seconds: "sekund", minutes: "minut", hours: "hodin", days: "dní", years: "let", "thousand years": "tisíc let", "million years": "milionů let", "billion years": "miliard let" }[u]}`],
    [/^(\d+) min ago$/, (m, a) => `před ${a} min`], [/^(\d+) h ago$/, (m, a) => `před ${a} h`], [/^(\d+) d ago$/, (m, a) => `před ${a} d`],
  ];
  const lookAttr = k => { const m = k.match(/^(Open|Close) (.+)$/); return D[k] || (m && D[m[2]] ? (m[1] === "Open" ? "Otevřít " : "Zavřít ") + D[m[2]] : null) || look(k); };
  const look = k => { if (D[k]) return D[k]; for (const [re, f] of RULES) { const m = k.match(re); if (m) return f(...m); } return null; };
  function unit(el) {
    let text = false;
    for (const n of el.childNodes) {
      if (n.nodeType === 3) { if (n.nodeValue.trim()) text = true; }
      else if (n.nodeType === 1) { if (!INLINE.has(n.tagName) || n.querySelector("div, p, ul, ol, li, button, img, svg, canvas, input")) return false; }
    }
    return text;
  }
  function tr(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.closest && root.closest(SKIP)) return;
    const els = [root, ...root.querySelectorAll("*")];
    for (const el of els) {
      if (el.closest(SKIP)) continue;
      for (const a of ATTRS) { const v = el.getAttribute(a); if (v) { const t = lookAttr(norm(v)); if (t && t !== v) el.setAttribute(a, t); } }
      if (el.dataset.i18n === "1") continue;
      if (unit(el)) {
        const key = norm(el.innerHTML), t = look(key);
        if (t) { if (norm(t) !== key) { if (el.children.length) el.innerHTML = t; else el.textContent = t.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">"); } el.dataset.i18n = "1"; continue; }
        // a small label in front (like "new" in the changelog), then the sentence: translate both parts
        const f = el.firstElementChild;
        if (f && f.tagName === "SPAN" && el.firstChild === f) {
          const rest = norm(el.innerHTML.slice(f.outerHTML.length)), t2 = look(rest);
          if (t2) { const lab = look(norm(f.innerHTML)); if (lab) f.textContent = lab; f.dataset.i18n = "1"; el.innerHTML = f.outerHTML + " " + t2; el.dataset.i18n = "1"; continue; }
        }
      }
      // no whole-sentence match: try its own bits of text one by one (e.g. "Next →" + a chapter name)
      for (const n of el.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) { const t = look(norm(n.nodeValue)); if (t) { const v = n.nodeValue.replace(n.nodeValue.trim(), t.replace(/&amp;/g, "&")); if (v !== n.nodeValue) n.nodeValue = v; } }
    }
  }
  tr(document.body);
  document.title = D[norm(document.title)] || document.title.replace(/^(.*) — qRust44$/, (m, a) => (D[a] ? D[a] + " — qRust44" : m));
  r.classList.remove("i18n-wait");
  let busy = false;
  new MutationObserver(ms => {
    if (busy) return; busy = true;
    for (const m of ms) {
      if (m.type === "childList") m.addedNodes.forEach(n => { if (n.nodeType === 1) tr(n); else if (n.parentElement && !n.parentElement.closest(SKIP)) { delete n.parentElement.dataset.i18n; tr(n.parentElement); } });
      else if (m.type === "characterData" && m.target.parentElement) { delete m.target.parentElement.dataset.i18n; tr(m.target.parentElement); }
    }
    busy = false;
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  dispatchEvent(new Event("qr:i18n"));
})();
