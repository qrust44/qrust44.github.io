/* Tags that filter: click a topic tag (on a guide, on a text, or on a text's own page) and you get
   everything else in the same topic. A filter can also be opened from a link: ?topic=keys or ?tag=law. */
(function () {
  const q = new URLSearchParams(location.search);
  // the filters on this page: [the group of buttons, the attribute on its buttons, the query word]
  const SETS = [[".gfilter", "data-topic", "topic"], [".tfilter", "data-tag", "tag"]];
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
  // the texts filter
  const tf = document.querySelector(".tfilter");
  if (tf) {
    const cards = [...document.querySelectorAll("[data-tags]")];
    const btns = [...tf.querySelectorAll("button")];
    btns.forEach(b => {
      const t = b.dataset.tag, n = t ? cards.filter(c => c.dataset.tags.split(" ").includes(t)).length : cards.length;
      const s = b.querySelector("span"); if (s) s.textContent = n;
      b.addEventListener("click", () => {
        btns.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        cards.forEach(c => { c.hidden = !!t && !c.dataset.tags.split(" ").includes(t); });
      });
    });
  }
})();
