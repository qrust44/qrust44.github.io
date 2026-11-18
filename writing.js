/* writing.js: my texts, filtered by kind (essay, reaction, review, note) and by topic. */
(function () {
  const kinds = document.getElementById("tx-kinds"), tags = document.getElementById("tx-tags"), list = document.getElementById("texts"), none = document.getElementById("tx-none");
  if (!kinds || !tags || !list) return;
  let kind = "", tag = "";
  const show = () => {
    let n = 0;
    list.querySelectorAll("li").forEach(li => { const on = (!kind || li.dataset.kind === kind) && (!tag || (li.dataset.tags || "").split(" ").includes(tag)); li.hidden = !on; if (on) n++; });
    kinds.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.kind === kind)));
    tags.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tag === tag)));
    none.hidden = n > 0;
  };
  kinds.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { kind = b.dataset.kind; show(); } });
  tags.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { tag = b.dataset.tag; show(); } });
  const m = location.hash.match(/^#([tk])-([a-z]+)$/); if (m) { if (m[1] === "t") tag = m[2]; else kind = m[2]; }
  show();
})();
