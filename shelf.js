/* Bookshelf: tap a spine, read what the book is. */
(function () {
  const shelf = document.getElementById("shelf"), card = document.getElementById("book-card");
  if (!shelf || !card) return;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  shelf.addEventListener("click", e => {
    const b = e.target.closest(".spine"); if (!b) return;
    const on = b.getAttribute("aria-pressed") === "true";
    shelf.querySelectorAll(".spine").forEach(x => x.setAttribute("aria-pressed", "false"));
    if (on) { card.innerHTML = '<p class="muted">Tap a spine to see what the book is and why it is here.</p>'; card.style.removeProperty("--c"); return; }
    b.setAttribute("aria-pressed", "true");
    const d = b.dataset;
    card.style.setProperty("--c", b.style.getPropertyValue("--c"));
    card.innerHTML = `<p class="book-meta">${esc(d.author)} · ${esc(d.year)}${d.free === "1" ? ' · <span class="book-free">free to read online</span>' : ""}</p>
      <h3>${esc(d.title)}</h3><p>${esc(d.note)}</p>`;
    card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
    if (card.getBoundingClientRect().bottom > innerHeight) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
})();
