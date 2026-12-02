/* Keyboard shortcuts. Press ? for the list. Ignored while you type in a field. */
(function () {
  const GO = { h: ["index.html", "Home"], d: ["digital-autonomy.html", "Digital Autonomy"], b: ["bitcoin-monero.html", "Bitcoin & Monero"], w: ["web-development.html", "Web Development"],
               r: ["research.html", "Research & Writing"], c: ["contact.html", "Contact"], s: ["digital-autonomy.html#tools", "Tools"] };
  const LIST = [["?", "this list"], ["/", "go to a page"], ["g then h", "Home"], ["g then d", "Digital Autonomy"], ["g then s", "Tools"], ["g then w", "Web Development"],
                ["g then b", "Bitcoin & Monero"], ["g then r", "Research & Writing"], ["g then c", "Contact"], ["g then t", "Terminal"], ["v", "detective mode"], ["r", "retro mode: an old green monitor"],
                ["Esc", "close whatever is open"]];
  let dlg = null, g = 0;
  function help() {
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.className = "keys-dlg"; dlg.setAttribute("aria-label", "Keyboard shortcuts");
      dlg.innerHTML = `<div class="dlg-head"><h3>Keyboard shortcuts</h3><button class="btn ghost small" type="button">Close</button></div>
        <dl class="keys-list">${LIST.map(([k, d]) => `<div><dt>${k.split(" ").map(p => p === "then" || (p === "/" && k !== "/") ? `<span>${p}</span>` : `<kbd>${p}</kbd>`).join(" ")}</dt><dd>${d}</dd></div>`).join("")}</dl>`;
      document.body.appendChild(dlg);
      dlg.querySelector("button").addEventListener("click", () => dlg.close());
      dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
    }
    dlg.open ? dlg.close() : dlg.showModal();
  }
  function chapter(step) {
    const tabs = [...document.querySelectorAll(".chap-tabs a")];
    if (!tabs.length) return;
    const i = Math.max(0, tabs.findIndex(a => a.classList.contains("on")));
    const n = tabs[i + step]; if (n) n.click();
  }
  document.addEventListener("keydown", e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (document.documentElement.classList.contains("term-open")) return;
    const k = e.key;
    if (g && Date.now() - g < 1200) {
      g = 0;
      if (k === "t") { e.preventDefault(); if (window.qrTerminal) qrTerminal.open(); return; }
      const dest = GO[k.toLowerCase()];
      if (dest) { e.preventDefault(); location.href = dest[0]; }
      return;
    }
    if (k === "?") { e.preventDefault(); help(); }
    else if (k === "g") g = Date.now();
    else if (k === "v") detective();
    else if (k === "r") retro();
    else if (k === "Escape" && document.documentElement.classList.contains("detective")) detective();
    else if (k === "j") chapter(1);
    else if (k === "k") chapter(-1);
  });
  /* detective mode: the page goes cold blue and shows how it's built; everything you can use lights up */
  function detective() { if (document.documentElement.classList.toggle("detective")) window.qrAch && qrAch.unlock("detective"); }
  /* retro mode: the whole site on an old green monitor, remembered in this browser */
  function retro() { const on = document.documentElement.classList.toggle("crt"); if (on) window.qrAch && qrAch.unlock("retro"); try { localStorage.setItem("qr:crt", on ? "1" : "0"); } catch (e) {} if (window.qrToast) qrToast(on ? "<b>Retro mode.</b> Press <kbd>r</kbd> again to switch it off." : "Back to now."); }
  window.qrRetro = retro;
  /* near something hidden, the little sign next to my name starts to hum */
  const hum = () => { const h = document.documentElement; if (h.classList.contains("hum") || matchMedia("(prefers-reduced-motion: reduce)").matches) return; h.classList.add("hum"); setTimeout(() => h.classList.remove("hum"), 900); };
  document.addEventListener("pointerover", e => { const t = e.target; if (t && t.closest && t.closest("[data-medallion], .go input, .hx-cv, .credits-cipher, .ft-sig")) hum(); });
  window.qrKeys = help;
})();
