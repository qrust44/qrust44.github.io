/* writing.js: the list of texts, filtered by topic. */
(function () {
  const bar = document.getElementById("tx-tags"), list = document.getElementById("texts"), none = document.getElementById("tx-none");
  if (!bar || !list) return;
  const show = tag => {
    let n = 0;
    list.querySelectorAll("li").forEach(li => { const on = !tag || li.dataset.tags.split(" ").includes(tag); li.hidden = !on; if (on) n++; });
    bar.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tag === tag)));
    none.hidden = n > 0;
  };
  bar.addEventListener("click", e => { const b = e.target.closest("button"); if (b) show(b.dataset.tag); });
  const m = location.hash.match(/^#t-([a-z]+)$/); if (m) show(m[1]);
})();
