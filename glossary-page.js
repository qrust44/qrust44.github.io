/* The glossary page: every word the site explains, in one list you can search. */
(function () {
  const list = document.getElementById("gl-list"), q = document.getElementById("gl-q"), G = window.QR_GLOSSARY;
  if (!list || !G) return;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const words = Object.keys(G).sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
  list.innerHTML = words.map(w => `<div data-w="${esc((w + " " + G[w]).toLowerCase())}"><dt>${esc(w)}</dt><dd>${esc(G[w])}</dd></div>`).join("");
  q.addEventListener("input", () => { const v = q.value.trim().toLowerCase(); if (v.length > 1) window.qrAch && qrAch.unlock("words"); list.querySelectorAll("div").forEach(d => { d.hidden = !!v && !d.dataset.w.includes(v); }); });
})();
