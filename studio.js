/* Studio: a little step sequencer. You place the notes, your browser plays them with 8-bit sounds.
   Your song is kept in this browser and can be shared as a link. Nothing is uploaded. */
(function () {
  const $ = s => document.querySelector(s);
  const roll = $("#st-roll"); if (!roll || !window.qrChip) return;
  const { play } = qrChip;

  /* ---------- music theory, the friendly kind ---------- */
  const SCALES = {
    penta: { name: "Pentatonic", s: [0, 2, 4, 7, 9] }, minpenta: { name: "Minor pentatonic", s: [0, 3, 5, 7, 10] },
    major: { name: "Major", s: [0, 2, 4, 5, 7, 9, 11] }, minor: { name: "Minor", s: [0, 2, 3, 5, 7, 8, 10] },
    dorian: { name: "Dorian", s: [0, 2, 3, 5, 7, 9, 10] }, phrygian: { name: "Dark", s: [0, 1, 3, 5, 7, 8, 10] }, blues: { name: "Blues", s: [0, 3, 5, 6, 7, 10] },
  };
  const KEYS = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
  const INST = { lead: { name: "Melody", base: 60, rows: 14 }, arp: { name: "Bleeps", base: 72, rows: 14 }, bass: { name: "Bass", base: 36, rows: 10 } };
  const DRUMS = [["kick", "Kick"], ["snare", "Snare"], ["hat", "Hi-hat"]];
  const midi = (inst, row) => { const sc = SCALES[S.scale].s, n = sc.length; return INST[inst].base + S.key + sc[row % n] + 12 * Math.floor(row / n); };
  const name = m => KEYS[m % 12].replace("♯", "#").replace("♭", "b") + (Math.floor(m / 12) - 1);

  /* ---------- the song ---------- */
  const EMPTY = () => ({ v: 1, bpm: 112, swing: 0, key: 0, scale: "minpenta", steps: 16, lead: [], arp: [], bass: [], kick: [], snare: [], hat: [] });
  let S = EMPTY(), cur = "lead";
  const undo = [];
  const snap = () => { undo.push(JSON.stringify(S)); if (undo.length > 80) undo.shift(); };
  const enc = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const dec = t => JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, "+").replace(/_/g, "/")))));
  function valid(o) { return o && Array.isArray(o.lead) && Array.isArray(o.kick) && SCALES[o.scale] && [16, 32].includes(o.steps); }
  try { const m = location.hash.match(/beat=([\w-]+)/); if (m) { const o = dec(m[1]); if (valid(o)) S = Object.assign(EMPTY(), o); } else { const o = JSON.parse(localStorage.getItem("qr:studio") || "null"); if (valid(o)) S = Object.assign(EMPTY(), o); } } catch (e) {}
  const save = () => { try { localStorage.setItem("qr:studio", JSON.stringify(S)); } catch (e) {} };

  /* ---------- drawing the grid ---------- */
  let cells = {};
  function build() {
    const inst = INST[cur], rows = inst.rows, steps = S.steps;
    roll.style.setProperty("--steps", steps);
    let h = "";
    for (let r = rows - 1; r >= 0; r--) {
      const m = midi(cur, r), root = (m - S.key) % 12 === 0;
      h += `<div class="st-lab${root ? " root" : ""}">${name(m)}</div>`;
      for (let s = 0; s < steps; s++) h += `<div class="st-c${s % 4 === 0 ? " beat" : ""}${root ? " root" : ""}" data-s="${s}" data-r="${r}"></div>`;
    }
    h += `<div class="st-sep"></div>`;
    DRUMS.forEach(([k, l]) => { h += `<div class="st-lab drum">${l}</div>`; for (let s = 0; s < steps; s++) h += `<div class="st-c drum${s % 4 === 0 ? " beat" : ""}" data-s="${s}" data-d="${k}"></div>`; });
    roll.innerHTML = h;
    cells = {}; roll.querySelectorAll(".st-c").forEach(c => { cells[(c.dataset.d || "m") + ":" + c.dataset.s + ":" + (c.dataset.r || "")] = c; });
    paint();
  }
  function paint() {
    roll.querySelectorAll(".st-c").forEach(c => { c.className = c.className.replace(/ (on|hold|ghost|g-\w+)/g, ""); });
    Object.keys(INST).forEach(k => { if (k === cur) return; S[k].forEach(([s, r]) => { const target = Math.max(0, Math.min(INST[cur].rows - 1, Math.round((midi(k, r) - midi(cur, 0)) / 12 * SCALES[S.scale].s.length))); const c = cells["m:" + s + ":" + target]; if (c) c.classList.add("ghost", "g-" + k); }); });
    S[cur].forEach(([s, r, l]) => { for (let i = 0; i < l; i++) { const c = cells["m:" + (s + i) + ":" + r]; if (c) c.classList.add(i ? "hold" : "on"); } });
    DRUMS.forEach(([k]) => S[k].forEach(s => { const c = cells[k + ":" + s + ":"]; if (c) c.classList.add("on"); }));
    roll.dataset.inst = cur;
    save();
  }

  /* ---------- editing: click to add or remove, drag right to make a note longer ---------- */
  let drag = null;
  roll.addEventListener("pointerdown", e => {
    const c = e.target.closest(".st-c"); if (!c) return; e.preventDefault();
    const s = +c.dataset.s;
    snap();
    if (c.dataset.d) {
      const arr = S[c.dataset.d], i = arr.indexOf(s);
      drag = { drum: c.dataset.d, add: i < 0 };
      i < 0 ? arr.push(s) : arr.splice(i, 1);
      if (i < 0) preview(c.dataset.d, 0);
    } else {
      const r = +c.dataset.r, arr = S[cur];
      const hit = arr.findIndex(([ns, nr, nl]) => nr === r && s >= ns && s < ns + nl);
      if (hit >= 0) { arr.splice(hit, 1); drag = null; }
      else { const n = [s, r, 1]; arr.push(n); drag = { note: n }; preview(cur, r); }
    }
    roll.setPointerCapture(e.pointerId); paint();
  });
  roll.addEventListener("pointermove", e => {
    if (!drag) return;
    const c = document.elementFromPoint(e.clientX, e.clientY); if (!c || !c.classList.contains("st-c")) return;
    const s = +c.dataset.s;
    if (drag.note) { const l = Math.max(1, Math.min(S.steps - drag.note[0], s - drag.note[0] + 1)); if (l !== drag.note[2]) { drag.note[2] = l; paint(); } }
    else if (drag.drum && c.dataset.d === drag.drum) { const arr = S[drag.drum], i = arr.indexOf(s); if (drag.add && i < 0) arr.push(s); else if (!drag.add && i >= 0) arr.splice(i, 1); paint(); }
  });
  addEventListener("pointerup", () => { drag = null; });

  /* ---------- sound ---------- */
  let ac = null, master = null, timer = 0, step = 0, nextT = 0, playing = false;
  const mute = {};
  function ctx() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .8; master.connect(ac.destination); } ac.resume(); return ac; }
  function preview(inst, r) { const a = ctx(), t = a.currentTime + .01; if (DRUMS.some(d => d[0] === inst)) play(a, master, { v: inst, t: 0 }, t, .1, {}); else play(a, master, { v: inst, n: midi(inst, r), l: 2 }, t, .09, {}); }
  const stepDur = () => 60 / S.bpm / 4;
  function notesAt(s) {
    const out = [];
    Object.keys(INST).forEach(k => S[k].forEach(([ns, r, l]) => { if (ns === s) out.push({ v: k, n: midi(k, r), l }); }));
    DRUMS.forEach(([k]) => { if (S[k].includes(s)) out.push({ v: k }); });
    return out;
  }
  const marks = [];
  function tick() {
    const d = stepDur();
    while (nextT < ac.currentTime + .12) {
      const sw = step % 2 ? S.swing * d * .5 : 0;
      notesAt(step).forEach(n => play(ac, master, n, nextT + sw, d, mute));
      marks.push([nextT + sw, step]);
      step = (step + 1) % S.steps; nextT += d;
    }
  }
  let head = -1;
  function frame() {
    if (!playing) return;
    while (marks.length && marks[0][0] <= ac.currentTime) head = marks.shift()[1];
    roll.querySelectorAll(".st-c.now").forEach(c => c.classList.remove("now"));
    roll.querySelectorAll(`.st-c[data-s="${head}"]`).forEach(c => c.classList.add("now"));
    requestAnimationFrame(frame);
  }
  const playBtn = $("#st-play");
  function start() { ctx(); if (window.qrRadioStop) qrRadioStop(); step = 0; marks.length = 0; nextT = ac.currentTime + .05; playing = true; timer = setInterval(tick, 25); tick(); frame(); playBtn.textContent = "■ Stop"; playBtn.setAttribute("aria-pressed", "true"); }
  function stop() { playing = false; clearInterval(timer); roll.querySelectorAll(".st-c.now").forEach(c => c.classList.remove("now")); playBtn.textContent = "▶ Play"; playBtn.setAttribute("aria-pressed", "false"); }
  playBtn.addEventListener("click", () => (playing ? stop() : start()));
  addEventListener("keydown", e => { if (e.code === "Space" && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName) && roll.getBoundingClientRect().top < innerHeight) { e.preventDefault(); playing ? stop() : start(); } });
  addEventListener("pagehide", stop);

  /* ---------- ideas to start from ---------- */
  function rnd(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0) / 4294967296; }
  const TEMPLATES = {
    house: () => ({ bpm: 122, scale: "minor", key: 9, kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], snare: [4, 12], bass: [[0, 0, 2], [3, 0, 1], [6, 2, 2], [10, 0, 1], [12, 4, 2]], arp: [[0, 7, 1], [2, 9, 1], [4, 11, 1], [6, 9, 1], [8, 7, 1], [10, 9, 1], [12, 11, 1], [14, 12, 1]], lead: [] }),
    lofi: () => ({ bpm: 78, swing: .45, scale: "dorian", key: 2, kick: [0, 7, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], bass: [[0, 0, 3], [7, 3, 2], [10, 4, 3]], lead: [[2, 9, 2], [5, 8, 1], [6, 7, 3], [12, 5, 2], [14, 7, 2]], arp: [] }),
    chase: () => ({ bpm: 150, scale: "phrygian", key: 4, kick: [0, 3, 8, 11], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], bass: [[0, 0, 1], [2, 0, 1], [4, 1, 1], [6, 0, 1], [8, 0, 1], [10, 0, 1], [12, 5, 1], [14, 4, 1]], lead: [[0, 7, 2], [3, 8, 1], [4, 9, 3], [8, 11, 2], [11, 10, 1], [12, 8, 4]], arp: [] }),
    sunny: () => ({ bpm: 108, scale: "penta", key: 7, kick: [0, 8, 10], snare: [4, 12], hat: [2, 6, 10, 14], bass: [[0, 0, 2], [4, 3, 2], [8, 4, 2], [12, 3, 2]], lead: [[0, 5, 1], [1, 6, 1], [2, 7, 2], [6, 6, 1], [8, 8, 3], [12, 7, 1], [13, 6, 1], [14, 5, 2]], arp: [] }),
  };
  function surprise() {
    const r = rnd(Date.now()), pick = a => a[Math.floor(r() * a.length)], sc = pick(Object.keys(SCALES)), n = SCALES[sc].s.length;
    const o = { bpm: 84 + Math.floor(r() * 70), swing: r() < .3 ? .35 : 0, scale: sc, key: Math.floor(r() * 12), steps: 16,
      kick: pick([[0, 8], [0, 6, 8], [0, 4, 8, 12], [0, 8, 10]]), snare: pick([[4, 12], [12], [4, 12, 15]]), hat: pick([[2, 6, 10, 14], [0, 2, 4, 6, 8, 10, 12, 14], [0, 4, 8, 12]]), lead: [], arp: [], bass: [] };
    const roots = [0, pick([3, 4, 5]), pick([2, 4, 5]), 0];
    roots.forEach((d, b) => { o.bass.push([b * 4, d % INST.bass.rows, pick([2, 3, 4])]); });
    let s = 0, deg = n + Math.floor(r() * n);
    while (s < 16) { const l = pick([1, 1, 2, 2, 3]); if (r() < .75) o.lead.push([s, Math.max(0, Math.min(13, deg)), Math.min(l, 16 - s)]); deg += pick([-2, -1, -1, 0, 1, 1, 2]); s += l; }
    if (r() < .5) for (let k = 0; k < 16; k += 2) o.arp.push([k, n + [0, 2, 4, 2][(k / 2) % 4] % 14, 1]);
    return o;
  }
  function load(o) { snap(); S = Object.assign(EMPTY(), o); sync(); build(); }
  document.querySelectorAll("[data-tpl]").forEach(b => b.addEventListener("click", () => load(b.dataset.tpl === "surprise" ? surprise() : TEMPLATES[b.dataset.tpl]())));

  /* ---------- controls ---------- */
  function sync() {
    $("#st-bpm").value = S.bpm; $("#st-bpm-v").textContent = S.bpm; $("#st-swing").value = S.swing; $("#st-key").value = S.key; $("#st-scale").value = S.scale;
    document.querySelectorAll('[data-seg="inst"] button').forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === cur)));
    document.querySelectorAll('[data-seg="steps"] button').forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.v === S.steps)));
  }
  $("#st-key").innerHTML = KEYS.map((k, i) => `<option value="${i}">${k}</option>`).join("");
  $("#st-scale").innerHTML = Object.entries(SCALES).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join("");
  $("#st-bpm").addEventListener("input", e => { S.bpm = +e.target.value; $("#st-bpm-v").textContent = S.bpm; save(); });
  $("#st-swing").addEventListener("input", e => { S.swing = +e.target.value; save(); });
  $("#st-key").addEventListener("change", e => { S.key = +e.target.value; build(); });
  $("#st-scale").addEventListener("change", e => { S.scale = e.target.value; build(); });
  document.querySelectorAll('[data-seg="inst"] button').forEach(b => b.addEventListener("click", () => { cur = b.dataset.v; sync(); build(); }));
  document.querySelectorAll('[data-seg="steps"] button').forEach(b => b.addEventListener("click", () => {
    snap(); const n = +b.dataset.v;
    if (n === 32 && S.steps === 16) { // double the loop: copy the first half
      Object.keys(INST).forEach(k => S[k] = S[k].concat(S[k].map(([s, r, l]) => [s + 16, r, l])));
      DRUMS.forEach(([k]) => S[k] = S[k].concat(S[k].map(s => s + 16)));
    } else if (n === 16) { Object.keys(INST).forEach(k => S[k] = S[k].filter(([s]) => s < 16).map(([s, r, l]) => [s, r, Math.min(l, 16 - s)])); DRUMS.forEach(([k]) => S[k] = S[k].filter(s => s < 16)); }
    S.steps = n; sync(); build();
  }));
  document.querySelectorAll("[data-smute]").forEach(c => c.addEventListener("change", () => { mute[c.dataset.smute] = !c.checked; }));
  $("#st-undo").addEventListener("click", () => { const u = undo.pop(); if (u) { S = JSON.parse(u); sync(); build(); } });
  $("#st-clear").addEventListener("click", () => { snap(); const keep = { bpm: S.bpm, key: S.key, scale: S.scale, steps: S.steps, swing: S.swing }; S = Object.assign(EMPTY(), keep); build(); });
  $("#st-share").addEventListener("click", () => {
    const url = location.href.split("#")[0] + "#beat=" + enc(S);
    try { history.replaceState(null, "", url); } catch (e) {}
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => { $("#st-share").textContent = "Link copied ✓"; }).catch(() => { $("#st-share").textContent = "Link is in the address bar"; }).finally(() => setTimeout(() => { $("#st-share").textContent = "Share as a link"; }, 1800));
  });
  $("#st-wav").addEventListener("click", async () => {
    const btn = $("#st-wav"), lab = btn.textContent; btn.textContent = "Rendering…"; btn.disabled = true;
    try {
      const d = stepDur(), loops = S.steps === 16 ? 4 : 2, rate = 44100, secs = S.steps * d * loops + 1;
      const oc = new OfflineAudioContext(1, Math.ceil(secs * rate), rate), m = oc.createGain(); m.gain.value = .8; m.connect(oc.destination);
      for (let L = 0; L < loops; L++) for (let s = 0; s < S.steps; s++) notesAt(s).forEach(n => play(oc, m, n, (L * S.steps + s) * d + (s % 2 ? S.swing * d * .5 : 0) + .02, d, mute));
      const buf = await oc.startRendering(), a = document.createElement("a");
      a.href = URL.createObjectURL(qrWav(buf)); a.download = "qrust44-studio.wav"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    } catch (e) { btn.textContent = "Couldn't render here"; setTimeout(() => { btn.textContent = lab; btn.disabled = false; }, 2000); return; }
    btn.textContent = lab; btn.disabled = false;
  });
  function qrWav(buf) {
    const len = buf.length, out = new DataView(new ArrayBuffer(44 + len * 2)), w = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
    w(0, "RIFF"); out.setUint32(4, 36 + len * 2, true); w(8, "WAVE"); w(12, "fmt "); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
    out.setUint32(24, buf.sampleRate, true); out.setUint32(28, buf.sampleRate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); w(36, "data"); out.setUint32(40, len * 2, true);
    const d = buf.getChannelData(0); for (let i = 0; i < len; i++) { const v = Math.max(-1, Math.min(1, d[i])); out.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true); }
    return new Blob([out], { type: "audio/wav" });
  }
  sync(); build();
})();
