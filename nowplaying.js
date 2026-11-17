/* "What I'm listening to": my listens, scrobbled to ListenBrainz (open source, run by the non-profit MetaBrainz).
   Nothing is fetched until you click, because this is the one place where the site talks to another server. */
(function () {
  const box = document.getElementById("np"); if (!box) return;
  const USER = box.dataset.user, API = "https://api.listenbrainz.org/1/user/" + encodeURIComponent(USER);
  const out = document.getElementById("np-out"), btn = document.getElementById("np-load"), auto = document.getElementById("np-auto");
  const esc = s => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const ago = ts => { const s = Math.max(1, Date.now() / 1000 - ts); return s < 3600 ? Math.round(s / 60) + " min ago" : s < 86400 ? Math.round(s / 3600) + " h ago" : Math.round(s / 86400) + " d ago"; };
  const row = (m, when, now) => {
    const art = m.mbid_mapping && m.mbid_mapping.caa_release_mbid ? `<img class="np-art" src="https://coverartarchive.org/release/${m.mbid_mapping.caa_release_mbid}/front-250" alt="" loading="lazy">` : `<span class="np-art np-blank" aria-hidden="true">♪</span>`;
    return `<li class="${now ? "np-now" : ""}">${art}<span class="np-t"><b>${esc(m.track_name)}</b><span>${esc(m.artist_name)}${m.release_name ? " · " + esc(m.release_name) : ""}</span></span><span class="np-when">${now ? '<i class="np-eq" aria-hidden="true"><i></i><i></i><i></i></i> now' : when}</span></li>`;
  };
  let timer = 0;
  async function load() {
    btn.disabled = true; btn.textContent = "Loading…";
    try {
      const [np, ls] = await Promise.all([fetch(API + "/playing-now").then(r => r.ok ? r.json() : null).catch(() => null), fetch(API + "/listens?count=6").then(r => { if (!r.ok) throw r.status; return r.json(); })]);
      const now = np && np.payload && np.payload.listens && np.payload.listens[0];
      const list = (ls.payload && ls.payload.listens) || [];
      out.innerHTML = list.length || now
        ? `<ul class="np-list">${now ? row(now.track_metadata, "", true) : ""}${list.slice(0, now ? 5 : 6).map(l => row(l.track_metadata, ago(l.listened_at))).join("")}</ul>`
        : `<p class="muted">Nothing here yet.</p>`;
      btn.textContent = "Refresh"; clearTimeout(timer); timer = setTimeout(load, 60000);
    } catch (e) {
      out.innerHTML = `<p class="muted">Couldn't reach ListenBrainz right now. You can see my listens on <a href="https://listenbrainz.org/user/${encodeURIComponent(USER)}/" rel="noopener">listenbrainz.org</a>.</p>`;
      btn.textContent = "Try again";
    }
    btn.disabled = false;
  }
  btn.addEventListener("click", load);
  let on = false; try { on = localStorage.getItem("qr:np") === "1"; } catch (e) {}
  auto.checked = on;
  auto.addEventListener("change", () => { try { auto.checked ? localStorage.setItem("qr:np", "1") : localStorage.removeItem("qr:np"); } catch (e) {} if (auto.checked) load(); });
  if (on) load();
})();
