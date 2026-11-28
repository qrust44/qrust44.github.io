/* news.js: the home page's "What's new", read from the changelog, so it's never out of date.
   Only the newest few entries; if the changelog can't be loaded, the link to it stays. */
(() => {
  const box = document.getElementById("news"); if (!box) return;
  fetch("changelog.html").then(r => (r.ok ? r.text() : Promise.reject())).then(html => {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const month = doc.querySelector("main h2");
    const items = [...doc.querySelectorAll("main ul.log > li")].slice(0, 4);
    if (!items.length) return;
    box.innerHTML = "";
    items.forEach(li => {
      const k = li.querySelector(".lg-k"), kind = k ? k.textContent.trim() : "";
      if (k) k.remove();
      li.querySelectorAll("a[href]").forEach(a => a.setAttribute("href", a.getAttribute("href")));   // same folder, links work as they are
      const row = document.createElement("li");
      row.className = "news-" + (kind === "fix" ? "fix" : "new");
      row.innerHTML = `<span class="news-k">${kind === "fix" ? "better" : "new"}</span><span class="news-t">${li.innerHTML.trim()}</span>`;
      box.appendChild(row);
    });
    box.dataset.month = month ? month.textContent.trim() : "";
  }).catch(() => {});
})();
