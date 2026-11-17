/* The language switch in the header: English or Czech. */
(function () {
  const r = document.documentElement, T = s => (window.qrT ? qrT(s) : s);
  const set = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} };
  const wrap = document.querySelector(".site-header .wrap"); if (!wrap) return;
  const box = document.createElement("div"); box.className = "hdr-tools";
  const light = () => r.getAttribute("data-theme") === "light", cs = () => r.getAttribute("lang") === "cs";
  box.innerHTML = `<button type="button" class="ht-b ht-lang" data-act="lang"><span data-l="en">EN</span><span data-l="cs">CZ</span></button>`;
  const anchor = wrap.querySelector(".map-btn") || null; anchor ? wrap.insertBefore(box, anchor) : wrap.appendChild(box);
  function paint() {
    const l = box.querySelector('[data-act="lang"]'); l.dataset.on = cs() ? "cs" : "en"; l.setAttribute("aria-label", cs() ? "Switch to English" : "Přepnout do češtiny"); l.title = l.getAttribute("aria-label");
  }
  box.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.act === "lang") { const to = cs() ? "en" : "cs"; set("qr:lang", to === "cs" ? "cs" : ""); if (window.qrAch) qrAch.unlock("lang"); location.reload(); return; }
    paint();
  });
  paint(); addEventListener("qr:i18n", paint);
  // closed fold-outs would be missing on paper: open them for printing, close them again after
  let opened = [];
  addEventListener("beforeprint", () => { opened = [...document.querySelectorAll("main details:not([open])")]; opened.forEach(d => d.open = true); });
  addEventListener("afterprint", () => { opened.forEach(d => d.open = false); opened = []; });
})();
