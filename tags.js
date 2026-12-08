/* Tags that filter: click a topic tag (on a guide, on a text, or on a text's own page) and you get
   everything else in the same topic. A filter can also be opened from a link: ?topic=keys or ?tag=law. */
(function () {
  const q = new URLSearchParams(location.search);
  // the filters on this page: [the group of buttons, the attribute on its buttons, the query word]
  const SETS = [[".gfilter:not(.lfilter)", "data-topic", "topic"], [".tfilter", "data-tag", "tag"], [".lfilter", "data-lang", "lang"]];
  function pick(set, value, scroll) {
    const box = document.querySelector(set[0]); if (!box) return false;
    const b = [...box.querySelectorAll("button")].find(x => x.getAttribute(set[1]) === value); if (!b) return false;
    b.click();
    if (scroll) box.scrollIntoView({ block: "start", behavior: "smooth" });
    return true;
  }
  SETS.forEach(set => { const v = q.get(set[2]); if (v) setTimeout(() => pick(set, v, true), 120); });
  // a guide's tag sits in its summary: clicking it filters instead of opening the guide
  document.querySelectorAll("details[data-topic] .gtag").forEach(t => {
    t.setAttribute("role", "button"); t.tabIndex = 0; t.title = "Show every guide on this topic";
    const go = e => { e.preventDefault(); e.stopPropagation(); pick(SETS[0], t.closest("details").dataset.topic, true); };
    t.addEventListener("click", go);
    t.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") go(e); });
  });
  // an item is hidden when any filter leaves it out (topic and language work together)
  const show = c => { c.hidden = c.dataset.offTag === "1" || c.dataset.offLang === "1"; };
  // the language filter: All / CZ / EN, for anything with lang="cs" (everything else counts as English)
  document.querySelectorAll(".lfilter").forEach(lf => {
    const items = [...document.querySelectorAll(lf.dataset.items)], langOf = c => (c.getAttribute("lang") || "en").slice(0, 2);
    const btns = [...lf.querySelectorAll("button")];
    btns.forEach(b => {
      const l = b.dataset.lang, n = l ? items.filter(c => langOf(c) === l).length : items.length;
      const s = b.querySelector(".n"); if (s) s.textContent = n;
      if (!n) { b.disabled = true; b.title = l === "cs" ? "Nothing in Czech yet" : "Nothing in English yet"; }
      b.addEventListener("click", () => {
        btns.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        items.forEach(c => { c.dataset.offLang = l && langOf(c) !== l ? "1" : ""; show(c); });
      });
    });
  });
  // the texts filter
  const tf = document.querySelector(".tfilter");
  if (tf) {
    const cards = [...document.querySelectorAll(".tcards [data-tags]")];
    const btns = [...tf.querySelectorAll("button")];
    btns.forEach(b => {
      const t = b.dataset.tag, n = t ? cards.filter(c => c.dataset.tags.split(" ").includes(t)).length : cards.length;
      const s = b.querySelector("span"); if (s) s.textContent = n;
      b.addEventListener("click", () => {
        btns.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        cards.forEach(c => { c.dataset.offTag = !!t && !c.dataset.tags.split(" ").includes(t) ? "1" : ""; show(c); });
      });
    });
  }
})();
