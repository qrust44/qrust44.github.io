/* Bookshelf: tap a spine, read what the book is. Tap a topic above the shelf to light up the books about it. */
(function () {
  const shelf = document.getElementById("shelf"), card = document.getElementById("book-card");
  if (!shelf || !card) return;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  shelf.addEventListener("click", e => {
    const b = e.target.closest(".spine"); if (!b) return;
    const on = b.getAttribute("aria-pressed") === "true";
    shelf.querySelectorAll(".spine").forEach(x => x.setAttribute("aria-pressed", "false"));
    if (on) { card.innerHTML = '<p class="muted">Click a book to see what it is.</p>'; card.style.removeProperty("--c"); return; }
    b.setAttribute("aria-pressed", "true");
    const d = b.dataset;
    // every real book opened once: Bookworm
    if (!d.letter) { try { const seen = JSON.parse(localStorage.getItem("qr:books") || "[]"); if (!seen.includes(d.title)) { seen.push(d.title); localStorage.setItem("qr:books", JSON.stringify(seen)); } if (shelf.querySelectorAll(".spine:not([data-letter])").length <= seen.length) window.qrAch && qrAch.unlock("books"); } catch (e) {} }
    if (d.letter) { card.innerHTML = '<p class="book-meta">No title, no author</p><h3>A thin, empty book</h3><p>Something fell out of it when you opened it.</p>'; return; }
    card.style.setProperty("--c", b.style.getPropertyValue("--c"));
    // each topic links to the texts on the same topic, when there are any
    const tf = document.querySelector(".tfilter");
    const tagLinks = (d.tags || "").split(" ").filter(Boolean).map(t => {
      const sb = document.querySelector(`#shelf-tags [data-tag="${t}"]`), name = esc(sb ? sb.textContent : t);
      return tf && tf.querySelector(`[data-tag="${t}"]`) ? `<a class="book-tag" href="research.html?tag=${t}#texts" data-tag="${t}" title="Texts on this topic">${name}</a>` : name;
    });
    // the year is shown only when the book has one; the note is mine, and its place is there even before I write it
    card.innerHTML = `<p class="book-meta">${[esc(d.author), d.year ? esc(d.year) : "", d.free === "1" ? '<span class="book-free">free to read online</span>' : "", tagLinks.join(", ")].filter(Boolean).join(" · ")}</p>
      <h3${b.lang ? ` lang="${b.lang}"` : ""}>${esc(d.title)}</h3>
      <div class="book-note"><p class="book-note-k">My take</p>${d.note ? `<p>${esc(d.note)}</p>` : '<p class="muted">A few words on this one are on the way.</p>'}</div>`;
    card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
    if (card.getBoundingClientRect().bottom > innerHeight) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  // a topic in the card opens the texts on that topic, right here on the page
  card.addEventListener("click", e => {
    const a = e.target.closest(".book-tag"), tf = document.querySelector(".tfilter"); if (!a || !tf) return;
    const btn = tf.querySelector(`[data-tag="${a.dataset.tag}"]`); if (!btn) return;
    e.preventDefault(); btn.click();
    history.replaceState(null, "", `?tag=${a.dataset.tag}#texts`);
    document.getElementById("texts").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  const tags = document.getElementById("shelf-tags");
  if (tags) tags.addEventListener("click", e => {
    const b = e.target.closest("[data-tag]"); if (!b) return;
    const t = b.dataset.tag;
    tags.querySelectorAll("[data-tag]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    shelf.querySelectorAll(".spine").forEach(s => s.classList.toggle("dim", !!t && !(s.dataset.tags || "").split(" ").includes(t)));
  });
})();
