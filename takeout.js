/* takeout.js: puts the dates (and, if you want, the places) back into photos from Google Takeout.
   Google keeps them in .json files next to each photo. This reads those files, writes the date into
   JPEG photos (EXIF) and sets the file date of everything else, then gives you a ZIP.
   Everything happens in your browser: nothing is uploaded. Uses piexifjs and JSZip (both MIT). */
(() => {
  const root = document.getElementById("to-app"); if (!root) return;
  const cs = () => document.documentElement.lang === "cs";
  const L = (en, c) => (cs() ? c : en);
  const $ = s => root.querySelector(s);
  const pick = $("#to-pick"), go = $("#to-go"), out = $("#to-out"), bar = $("#to-bar"), log = $("#to-log"), stat = $("#to-stat");
  const MEDIA = /\.(jpe?g|png|gif|webp|heic|heif|mp4|mov|m4v|3gp|avi|mkv)$/i;
  let files = [];
  const load = src => new Promise((ok, fail) => { if (src === "piexif" ? window.piexif : window.JSZip) return ok(); const s = document.createElement("script"); s.src = src === "piexif" ? "vendor/piexif.js" : "vendor/jszip.min.js"; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });

  pick.addEventListener("change", () => {
    files = [...pick.files];
    const media = files.filter(f => MEDIA.test(f.name)), json = files.filter(f => /\.json$/i.test(f.name));
    stat.textContent = L(`${media.length} photos and videos, ${json.length} .json files.`, `${media.length} fotek a videí, ${json.length} souborů .json.`);
    go.disabled = !media.length;
  });

  const dir = f => (f.webkitRelativePath || f.name).split("/").slice(0, -1).join("/");
  const base = f => f.name;
  const dup = n => { const m = /\((\d+)\)(?=\.[^.]+$)/.exec(n); return m ? m[1] : ""; };
  const clean = n => n.replace(/\(\d+\)(?=\.[^.]+$)/, "").replace(/-(edited|upraveno|bearbeitet|modifié)(?=\.[^.]+$)/i, "");
  const pad = n => String(n).padStart(2, "0");
  const exifDate = d => `${d.getFullYear()}:${pad(d.getMonth() + 1)}:${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const rat = x => { x = Math.abs(x); const d = Math.floor(x), m = Math.floor((x - d) * 60), s = Math.round(((x - d) * 60 - m) * 60 * 100); return [[d, 1], [m, 1], [s, 100]]; };
  const asBin = buf => { let s = ""; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return s; };
  const toBuf = bin => { const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };

  go.addEventListener("click", async () => {
    go.disabled = true; out.innerHTML = ""; log.textContent = "";
    const keepGeo = $("#to-geo").checked, over = $("#to-over").checked;
    try { await load("piexif"); await load("zip"); } catch (e) { stat.textContent = L("Couldn't load the helper scripts.", "Nepodařilo se načíst pomocné skripty."); go.disabled = false; return; }
    // index the .json files by folder and by the original file name stored inside them
    const idx = new Map();
    const jsons = files.filter(f => /\.json$/i.test(f.name));
    for (const j of jsons) {
      try {
        const o = JSON.parse(await j.text());
        if (!o || !o.title || !(o.photoTakenTime || o.creationTime)) continue;
        const k = dir(j) + "/" + o.title.toLowerCase();
        (idx.get(k) || idx.set(k, []).get(k)).push({ o, n: j.name });
      } catch (e) {}
    }
    const media = files.filter(f => MEDIA.test(f.name));
    let zip = new JSZip(), size = 0, part = 1, nDate = 0, nGeo = 0, nNone = 0, done = 0;
    const LIMIT = 900 * 1024 * 1024;
    const flush = async last => {
      if (!size && !last) return;
      if (!Object.keys(zip.files).length) return;
      stat.textContent = L(`Packing part ${part}…`, `Balím část ${part}…`);
      const blob = await zip.generateAsync({ type: "blob", compression: "STORE" });
      const a = document.createElement("a"); a.className = "btn"; a.href = URL.createObjectURL(blob);
      a.download = `photos-fixed-${part}.zip`; a.textContent = L(`Download part ${part} (${(blob.size / 1048576).toFixed(0)} MB)`, `Stáhnout část ${part} (${(blob.size / 1048576).toFixed(0)} MB)`);
      out.appendChild(a); zip = new JSZip(); size = 0; part++;
    };
    for (const f of media) {
      const k = dir(f) + "/" + clean(base(f)).toLowerCase();
      let c = idx.get(k) || [];
      if (c.length > 1) { const d = dup(base(f)); c = c.filter(x => (d ? x.n.includes(`(${d})`) : !/\(\d+\)/.test(x.n))).concat(c).slice(0, 1); }
      const meta = c[0] && c[0].o;
      let data = await f.arrayBuffer(), date = null;
      if (meta) {
        const ts = +((meta.photoTakenTime || meta.creationTime).timestamp || 0);
        if (ts > 0) date = new Date(ts * 1000);
        const g = [meta.geoData, meta.geoDataExif].find(g => g && (g.latitude || g.longitude));
        if (/\.jpe?g$/i.test(f.name) && (date || (keepGeo && g))) {
          try {
            const bin = asBin(data);
            let ex; try { ex = piexif.load(bin); } catch (e) { ex = { "0th": {}, Exif: {}, GPS: {} }; }
            ex.Exif = ex.Exif || {}; ex.GPS = ex.GPS || {};
            if (date && (over || !ex.Exif[piexif.ExifIFD.DateTimeOriginal])) {
              ex.Exif[piexif.ExifIFD.DateTimeOriginal] = exifDate(date); ex.Exif[piexif.ExifIFD.DateTimeDigitized] = exifDate(date); nDate++;
            }
            if (keepGeo && g && (over || !ex.GPS[piexif.GPSIFD.GPSLatitude])) {
              ex.GPS[piexif.GPSIFD.GPSLatitudeRef] = g.latitude < 0 ? "S" : "N"; ex.GPS[piexif.GPSIFD.GPSLatitude] = rat(g.latitude);
              ex.GPS[piexif.GPSIFD.GPSLongitudeRef] = g.longitude < 0 ? "W" : "E"; ex.GPS[piexif.GPSIFD.GPSLongitude] = rat(g.longitude); nGeo++;
            }
            delete ex.thumbnail; delete ex["1st"];
            data = toBuf(piexif.insert(piexif.dump(ex), bin)).buffer;
          } catch (e) { log.textContent += `${f.name}: ${L("couldn't write the date", "datum se nepodařilo zapsat")}\n`; }
        } else if (date) nDate++;
      } else { nNone++; log.textContent += `${f.webkitRelativePath || f.name}: ${L("no .json found, kept as it was", "chybí .json, nechávám beze změny")}\n`; }
      zip.file((f.webkitRelativePath || f.name), data, { date: date || new Date(f.lastModified), binary: true });
      size += data.byteLength; done++;
      bar.style.width = (100 * done / media.length).toFixed(1) + "%";
      if (done % 25 === 0) stat.textContent = L(`${done} of ${media.length}…`, `${done} z ${media.length}…`);
      if (size > LIMIT) await flush(false);
    }
    await flush(true);
    stat.textContent = L(`Done. ${nDate} dates put back, ${nGeo} places added, ${nNone} files without a .json.`, `Hotovo. ${nDate} dat vráceno, ${nGeo} míst doplněno, ${nNone} souborů bez .json.`);
    go.disabled = false;
  });
})();
