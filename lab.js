/* Lab: "get them all" builds the zip right here in your browser from the files on this page. */
(function () {
  function loadZip() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    return new Promise((ok, fail) => { const s = document.createElement("script"); s.src = "vendor/jszip.min.js"; s.onload = () => ok(window.JSZip); s.onerror = fail; document.head.appendChild(s); });
  }
  const PACKS = {
    avatars: () => [...document.querySelectorAll(".av")].map(a => [a.getAttribute("href"), a.getAttribute("href").split("?")[0].replace("assets/lab/avatars/", "")]),
    logos: () => [...document.querySelectorAll(".lg figcaption a")].map(a => { const h = a.getAttribute("href"); return [h, h.split("/").pop()]; }),
    banners: () => [...document.querySelectorAll('.bn figcaption a[href*="/banners/"]')].map(a => { const u = a.getAttribute("href"), h = u.split("?")[0]; return [u, (/-x-/.test(h) ? "x-nostr/" : "youtube/") + h.split("/").pop()]; }),
  };
  document.querySelectorAll("[data-pack]").forEach(btn => btn.addEventListener("click", async e => {
    e.preventDefault(); if (btn.dataset.busy) return; btn.dataset.busy = "1";
    const label = btn.textContent, name = "hrot-" + btn.dataset.pack, list = PACKS[btn.dataset.pack]();
    try {
      const JSZip = await loadZip(), zip = new JSZip(), dir = zip.folder(name); let n = 0;
      for (const [url, path] of list) { btn.textContent = `zipping ${++n}/${list.length}…`; const r = await fetch(url); if (r.ok) dir.file(path, await r.arrayBuffer()); }
      const blob = await zip.generateAsync({ type: "blob" }), a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name + ".zip"; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (_) { btn.textContent = "couldn't zip here, click them one by one"; setTimeout(() => { btn.textContent = label; }, 3000); delete btn.dataset.busy; return; }
    btn.textContent = label; delete btn.dataset.busy;
  }));
})();
