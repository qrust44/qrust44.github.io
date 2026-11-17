/* "Download this site": zips every file of the site in your browser and saves it.
   Keep FILES in sync when you add or remove files. If zipping is not possible
   (for example when the site is opened straight from disk), it falls back to the repository. */
(function () {
  const FILES = [".well-known/nostr.json", "404.html", "assets/badge/qrust44-88x31.gif", "assets/badge/qrust44-88x31.png", "assets/cat/box-blink.png", "assets/cat/box.png", "assets/cat/head-blink.png", "assets/cat/head-l.png", "assets/cat/head-r.png", "assets/cat/head.png", "assets/cat/loaf-blink.png", "assets/cat/loaf.png", "assets/cat/lying-blink.png", "assets/cat/lying.png", "assets/cat/sit.png", "assets/cat/sleeping.png", "assets/cat/stretch-blink.png", "assets/cat/stretch.png", "assets/cat/walk-0.png", "assets/cat/walk-1.png", "assets/cat/walk-2.png", "assets/cat/walk-3.png", "assets/projects/kvadro-po.webp", "assets/qrust44.asc", "assets/projects/kvadro-pred.webp", "assets/shots/cider-1.webp", "assets/shots/cider-2.webp", "assets/shots/deadbeef-2.webp", "assets/shots/heroic-1.webp", "assets/shots/heroic-2.webp", "assets/shots/joplin-1.webp", "assets/shots/primal-1.webp", "assets/shots/trezor-suite-1.webp", "assets/shots/trezor-suite-2.webp", "assets/shots/trezor-suite-3.webp", "checksum.html", "checksum.js", "accounts.html", "accounts.js", "takeout.html", "takeout.js", "inheritance.html", "inheritance.js", "vendor/piexif.js", "vendor/LICENSE-piexif.txt", "contact.html", "digital-autonomy.html", "doc-check.html", "doccheck.js", "download.js", "eggs.js", "exit-plan.html", "exitplan.js", "favicon.svg", "filereader.js", "fonts/ibm-plex-sans-latin-400-normal.woff2", "fonts/ibm-plex-sans-latin-600-normal.woff2", "fonts/ibm-plex-sans-latin-400-italic.woff2", "fonts/ibm-plex-sans-latin-ext-400-normal.woff2", "fonts/ibm-plex-sans-latin-ext-600-normal.woff2", "fonts/ibm-plex-sans-latin-ext-400-italic.woff2", "fonts/ibm-plex-mono-latin-400-normal.woff2", "fonts/ibm-plex-mono-latin-700-normal.woff2", "fonts/ibm-plex-mono-latin-400-italic.woff2", "fonts/ibm-plex-mono-latin-ext-400-normal.woff2", "fonts/ibm-plex-mono-latin-ext-700-normal.woff2", "fonts/ibm-plex-mono-latin-ext-400-italic.woff2", "fonts/LICENSE-tiny5.txt", "fonts/tiny5-latin-400-normal.woff2", "fonts/tiny5-latin-ext-400-normal.woff2", "fonts/LICENSE-PixelifySans.txt", "fonts/pixelify-sans-latin-ext-wght-normal.woff2", "fonts/pixelify-sans-latin-wght-normal.woff2", "glossary.js", "home.js", "index.html", "keys.js", "lines.js", "link-cleaner.html", "linkclean.js", "linux-quiz.html", "mirrors.html", "nav.js", "tree.js", "refresh.css", "assets/ui/fade-v.png", "assets/ui/fade-h.png", "assets/ui/dots.png", "assets/ui/trio.png", "assets/art/moon.png", "assets/art/lock.png", "assets/art/globe.png", "assets/art/book.png", "assets/art/burst.png", "assets/art/heart.png", "assets/art/peace.png", "deco.js", "assets/lab/avatars/classic/06-ancap.png", "assets/lab/avatars/close-up/06-ancap.png", "lab.html", "lab.js", "colophon.html", "changelog.html", "og.jpg", "password.html", "password.js", "photo-check.html", "privacy.js", "promptcraft.html", "quiz.js", "reading.js", "research.html", "robots.txt", "script.js", "seasonal.js", "secret-note.html", "secretnote.js", "shelf.js", "sitemap.xml", "stack.js", "style.css", "symbol.js", "terminal.js", "vendor/LICENSE-jszip.txt", "vendor/LICENSE-pdfjs.txt", "vendor/eff-wordlist.js", "vendor/jszip.min.js", "vendor/pdf.min.js", "vendor/pdf.worker.min.js", "web-development.html", "what-sites-see.html", "ascii.html", "ascii.js", "assets/lab/avatars/classic/01-black.png", "assets/lab/avatars/classic/02-white.png", "assets/lab/avatars/classic/03-grey.png", "assets/lab/avatars/classic/04-transparent.png", "assets/lab/avatars/classic/05-viewfinder.png", "assets/lab/avatars/classic/07-bitcoin.png", "assets/lab/avatars/classic/08-monero.png", "assets/lab/avatars/classic/09-sky.png", "assets/lab/avatars/classic/10-meadow.png", "assets/lab/avatars/classic/11-sunset.png", "assets/lab/avatars/classic/12-colours.png", "assets/lab/avatars/classic/13-matrix.png", "assets/lab/avatars/classic/14-phosphor.png", "assets/lab/avatars/classic/15-binary.png", "assets/lab/avatars/classic/16-code-wall.png", "assets/lab/avatars/classic/17-glitch.png", "assets/lab/avatars/classic/18-head-only.png", "assets/lab/avatars/close-up/01-black.png", "assets/lab/avatars/close-up/02-white.png", "assets/lab/avatars/close-up/03-grey.png", "assets/lab/avatars/close-up/04-transparent.png", "assets/lab/avatars/close-up/05-viewfinder.png", "assets/lab/avatars/close-up/07-bitcoin.png", "assets/lab/avatars/close-up/08-monero.png", "assets/lab/avatars/close-up/09-sky.png", "assets/lab/avatars/close-up/10-meadow.png", "assets/lab/avatars/close-up/12-colours.png", "assets/lab/avatars/close-up/13-matrix.png", "assets/lab/avatars/close-up/14-phosphor.png", "assets/lab/avatars/close-up/15-binary.png", "assets/lab/avatars/close-up/16-code-wall.png", "assets/lab/avatars/close-up/17-glitch.png", "assets/lab/avatars/close-up/18-head-only.png", "assets/lab/banners/01-purple-x-1500x500.png", "assets/lab/banners/01-purple-youtube-2560x1440.png", "assets/lab/banners/02-yellow-x-1500x500.png", "assets/lab/banners/02-yellow-youtube-2560x1440.png", "assets/lab/banners/03-green-x-1500x500.png", "assets/lab/banners/03-green-youtube-2560x1440.png", "assets/lab/banners/04-aurora-x-1500x500.png", "assets/lab/banners/04-aurora-youtube-2560x1440.png", "assets/lab/banners/05-sunset-x-1500x500.png", "assets/lab/banners/05-sunset-youtube-2560x1440.png", "assets/lab/banners/06-topo-x-1500x500.png", "assets/lab/banners/06-topo-youtube-2560x1440.png", "assets/lab/banners/07-lava-x-1500x500.png", "assets/lab/banners/07-lava-youtube-2560x1440.png", "assets/lab/banners/08-black-and-white-x-1500x500.png", "assets/lab/banners/08-black-and-white-youtube-2560x1440.png", "assets/lab/banners/09-plasma-x-1500x500.png", "assets/lab/banners/09-plasma-youtube-2560x1440.png", "assets/lab/banners/10-space-x-1500x500.png", "assets/lab/banners/10-space-youtube-2560x1440.png", "assets/lab/banners/11-waves-x-1500x500.png", "assets/lab/banners/11-waves-youtube-2560x1440.png", "assets/lab/logos/1-trio-dark.png", "assets/lab/logos/1-trio-transparent.png", "assets/lab/logos/2-stack-dark.png", "assets/lab/logos/2-stack-transparent.png", "assets/lab/logos/3-glitch-dark.png", "assets/lab/logos/3-glitch-transparent.png", "assets/lab/logos/4-inline-dark.png", "assets/lab/logos/4-inline-transparent.png", "assets/lab/logos/5-sticker-dark.png", "assets/lab/logos/5-sticker-transparent.png", "avatar-maker.html", "avatar-maker.js", "badge-maker.html", "badge-maker.js", "banner-maker.html", "banner-maker.js", "collection.html", "collection.js", "music.html", "music.js", "nowplaying.js", "studio.js", "i18n.js", "i18n-run.js", "cs.js", "prefs.js", "ends.js", "go.js", "achievements.js", "achievements-page.js", "achievements.html", "wallpaper.html", "makers.html", "toys.html", "downloads.html", "site.html", "bit.css", "mono.css", "side.js", "fx.js", "assets/px/me.png", "assets/px/me-big.png", "assets/px/me-big-blink.png", "assets/px/desk-win.webp", "assets/px/desk-scr.webp", "fonts/redaction-latin-400-normal.woff2", "fonts/redaction-latin-400-italic.woff2", "assets/px/da-t.png", "assets/px/web-t.png", "assets/px/res-t.png", "assets/px/lab-t.png", "assets/px/con-t.png", "assets/px/site-t.png", "assets/px/door-t.png", "assets/px/desk.png", "assets/px/da.png", "assets/px/web.png", "assets/px/res.png", "assets/px/lab.png", "assets/px/con.png", "assets/px/site.png", "assets/px/fade.png", "fonts/redaction-10-latin-400-normal.woff2", "fonts/redaction-10-latin-700-normal.woff2", "fonts/redaction-10-latin-400-italic.woff2", "fonts/redaction-20-latin-400-normal.woff2", "fonts/redaction-35-latin-400-normal.woff2", "fonts/redaction-50-latin-400-normal.woff2", "fonts/departure-mono-400.woff2", "fonts/LICENSE-Redaction.txt", "fonts/LICENSE-DepartureMono.txt", "yarn.js", "sw.js", "manifest.webmanifest", "assets/ui/icon-192.png", "assets/ui/icon-512.png"];
  const btns = document.querySelectorAll("[data-download]");
  if (!btns.length) return;

  function note(msg) {
    const t = document.createElement("div");
    t.className = "egg-toast"; t.setAttribute("role", "status"); t.innerHTML = msg;
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add("in"));
    setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 500); }, 4200);
  }
  function loadZip() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    return new Promise((ok, fail) => {
      const s = document.createElement("script");
      s.src = "vendor/jszip.min.js"; s.onload = () => ok(window.JSZip); s.onerror = fail;
      document.head.appendChild(s);
    });
  }
  function repo() {
    const src = (typeof SITE !== "undefined" && SITE.source) || "";
    return /codeberg\.org\/[^/]+\/[^/]+/.test(src) ? src.replace(/\/$/, "") + "/archive/main.zip" : src;
  }

  async function run(btn) {
    if (btn.dataset.busy) return;
    btn.dataset.busy = "1";
    const label = btn.textContent;
    try {
      const JSZip = await loadZip();
      const zip = new JSZip(), dir = zip.folder("qrust44-site");
      let n = 0;
      for (const f of FILES) {
        btn.textContent = `Zipping ${++n}/${FILES.length}…`;
        const r = await fetch(f);
        if (!r.ok) continue;
        dir.file(f, await r.arrayBuffer());
      }
      if (!Object.keys(dir.files).length) throw new Error("nothing fetched");
      dir.file("README.txt", "This website, copied. No rights reserved: use it, change it, share it.\n");
      const blob = await zip.generateAsync({ type: "blob" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "qrust44-site.zip";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      note("<b>Copied.</b> The whole site is in your downloads. No rights reserved.");
    } catch (e) {
      const r = repo();
      note(r ? `Your browser blocked zipping here. Get the whole site from the <a href="${r}" rel="noopener">repository</a> instead.` : "Your browser blocked zipping here.");
    }
    btn.textContent = label; delete btn.dataset.busy;
  }
  btns.forEach(b => b.addEventListener("click", e => { e.preventDefault(); run(b); }));
})();
