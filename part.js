/* One chapter on a page of its own (My stack, Guides, Makers…), so it can be bookmarked without the rest.
   The chapter isn't copied: it's read from its section page each time, so the two can never drift apart.
   Then the section page's own scripts run on it, in the same order, exactly as they would there. */
(function () {
  const box = document.getElementById("part");
  if (!box) return;
  const src = box.dataset.src, ch = box.dataset.ch;
  fetch(src, { cache: "no-cache" }).then(r => r.ok ? r.text() : Promise.reject(r.status)).then(html => {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const h2 = doc.getElementById(ch); if (!h2) throw new Error("no chapter " + ch);
    const nodes = []; for (let n = h2.nextElementSibling; n && n.tagName !== "H2"; n = n.nextElementSibling) nodes.push(n);
    const frag = document.createDocumentFragment(); nodes.forEach(n => frag.appendChild(document.importNode(n, true)));
    box.querySelectorAll(".part-wait").forEach(n => n.remove());
    box.appendChild(frag);
    // links to other chapters of the section page go back to it; links within this chapter stay here
    box.querySelectorAll('a[href^="#"]').forEach(a => { const id = a.getAttribute("href").slice(1); if (id && !box.querySelector("#" + CSS.escape(id))) a.setAttribute("href", src + "#" + id); });
    box.querySelectorAll(".own-page").forEach(n => n.remove());
    // the section page's scripts, in order
    const list = [...doc.querySelectorAll("script[src]")].map(s => s.getAttribute("src")).filter(s => s !== "symbol.js" && s !== "part.js");
    (function next(i) {
      if (i >= list.length) { document.dispatchEvent(new Event("DOMContentLoaded")); if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); } return; }
      const s = document.createElement("script"); s.src = list[i]; s.onload = s.onerror = () => next(i + 1); document.body.appendChild(s);
    })(0);
  }).catch(() => {
    box.querySelectorAll(".part-wait").forEach(n => { n.innerHTML = `This part couldn't load here. <a href="${src}#${ch}">Open it on its section page</a>.`; });
  });
})();
