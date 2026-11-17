/* Music: endless little chiptune songs, made up on the spot by your browser.
   Every song comes from a number (the seed), so the same number always plays the same song. */
(function () {
  const $ = s => document.querySelector(s);
  const playBtn = $("#mu-play");

  /* ---------- seeded randomness ---------- */
  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0) / 4294967296; }
  const pick = (r, a) => a[Math.floor(r() * a.length)];

  /* ---------- moods: scale, chords, tempo ---------- */
  const MOODS = {
    calm:   { name: "Calm",   scale: [0, 2, 4, 7, 9],          prog: [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 0, 4]], bpm: [78, 92], root: [57, 60, 62], minor: false },
    night:  { name: "Night",  scale: [0, 2, 3, 5, 7, 8, 10],   prog: [[0, 5, 2, 6], [0, 3, 4, 0], [0, 6, 5, 4]], bpm: [86, 100], root: [57, 55, 52], minor: true },
    hacker: { name: "Hacker", scale: [0, 1, 3, 5, 7, 8, 10],   prog: [[0, 1, 0, 6], [0, 6, 5, 6], [0, 0, 1, 1]], bpm: [124, 140], root: [52, 50, 55], minor: true },
    sunny:  { name: "Sunny",  scale: [0, 2, 4, 6, 7, 9, 11],   prog: [[0, 1, 4, 0], [0, 4, 1, 5], [0, 3, 4, 4]], bpm: [108, 122], root: [60, 62, 65], minor: false },
  };
  const ADJ = ["quiet", "electric", "stolen", "open", "late", "honest", "lost", "tiny", "free", "neon", "sleepy", "loud", "private", "warm", "broken", "golden"];
  const NOUN = ["keys", "relay", "cat", "signal", "cipher", "block", "garden", "terminal", "orbit", "letter", "mirror", "fire", "node", "window", "river", "satellite"];
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];

  /* ---------- compose: returns a list of notes for one loop (8 bars) ---------- */
  function compose(seed, moodKey) {
    const r = rng(seed), M = MOODS[moodKey], bpm = Math.round(M.bpm[0] + r() * (M.bpm[1] - M.bpm[0])), root = pick(r, M.root);
    const steps = 16, bars = 8, dur = 60 / bpm / 4; // 16th notes
    const deg = M.minor ? MIN : MAJ, prog = pick(r, M.prog);
    const chordOf = d => [0, 2, 4].map(k => { const i = d + k; return deg[i % 7] + 12 * Math.floor(i / 7); });
    const notes = []; // {v:voice, t:step, n:midi, l:steps}
    // melody motif: 2 bars, then reused with variations (A A' B A)
    const motif = []; let pos = 0;
    while (pos < 32) { const len = pick(r, [1, 2, 2, 2, 3, 4, 4, 6]); if (r() < .78) motif.push([pos, len, Math.floor(r() * M.scale.length) + (r() < .3 ? M.scale.length : 0)]); pos += len; }
    const arpPat = pick(r, [[0, 1, 2, 1], [0, 2, 1, 2], [0, 1, 2, 3], [2, 1, 0, 1]]), arpOn = r() < .85, bassPat = pick(r, [[0, 8], [0, 6, 8, 14], [0, 3, 6, 8, 11, 14], [0, 4, 8, 12]]);
    const drum = { kick: pick(r, [[0, 8], [0, 6, 8], [0, 8, 10], [0, 4, 8, 12]]), snare: pick(r, [[4, 12], [12], [4, 12, 14]]), hat: pick(r, [[0, 4, 8, 12], [2, 6, 10, 14], [0, 2, 4, 6, 8, 10, 12, 14]]) };
    for (let b = 0; b < bars; b++) {
      const ch = chordOf(prog[b % 4]), base = b * steps;
      bassPat.forEach(s => notes.push({ v: "bass", t: base + s, n: root - 24 + ch[0], l: 2 }));
      if (arpOn) for (let s = 0; s < steps; s += 2) notes.push({ v: "arp", t: base + s, n: root + ch[arpPat[(s / 2) % 4] % 3] + (arpPat[(s / 2) % 4] === 3 ? 12 : 0), l: 1 });
      if (b > 0 || r() < .5) { drum.kick.forEach(s => notes.push({ v: "kick", t: base + s })); drum.snare.forEach(s => notes.push({ v: "snare", t: base + s })); drum.hat.forEach(s => notes.push({ v: "hat", t: base + s })); }
    }
    const shape = [0, 0, 1, 0, 0, 0, 1, 0]; // which 2-bar block varies
    for (let blk = 0; blk < 4; blk++) motif.forEach(([p, l, d], i) => {
      let dd = d; if ((blk === 1 || blk === 3) && i === motif.length - 1) dd = 0; if (blk === 2) dd = d + (i % 2 ? 1 : -1);
      const sc = M.scale, oct = Math.floor(dd / sc.length), idx = ((dd % sc.length) + sc.length) % sc.length;
      notes.push({ v: "lead", t: blk * 32 + p, n: root + 12 + sc[idx] + 12 * oct, l });
    });
    void shape;
    const name = `${pick(r, ADJ)} ${pick(r, NOUN)}`;
    return { notes, dur, total: bars * steps, bpm, name, mood: M.name };
  }

  /* ---------- instruments ---------- */
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const waves = new WeakMap();
  function pulse(ac, duty) {
    let m = waves.get(ac); if (!m) { m = {}; waves.set(ac, m); }
    if (m[duty]) return m[duty];
    const N = 64, re = new Float32Array(N), im = new Float32Array(N);
    for (let k = 1; k < N; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    return (m[duty] = ac.createPeriodicWave(re, im));
  }
  let noiseBuf = new WeakMap();
  function noise(ac) { let b = noiseBuf.get(ac); if (b) return b; b = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noiseBuf.set(ac, b); return b; }
  function env(ac, dest, t, len, vol, a = .004, rel = .05) {
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, t + Math.max(a, len - rel)); g.gain.linearRampToValueAtTime(0, t + len); g.connect(dest); return g;
  }
  function play(ac, dest, note, t, dur, mute) {
    if (mute[note.v]) return;
    if (note.v === "lead" || note.v === "arp" || note.v === "bass") {
      const o = ac.createOscillator(), len = note.l * dur * (note.v === "arp" ? .9 : .95);
      if (note.v === "bass") o.type = "triangle"; else o.setPeriodicWave(pulse(ac, note.v === "lead" ? .25 : .125));
      o.frequency.setValueAtTime(hz(note.n), t);
      if (note.v === "lead" && note.l >= 3) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 6; lg.gain.value = hz(note.n) * .012; l.connect(lg); lg.connect(o.frequency); l.start(t + dur); l.stop(t + len); }
      o.connect(env(ac, dest, t, len, { lead: .16, arp: .07, bass: .26 }[note.v])); o.start(t); o.stop(t + len + .02);
    } else if (note.v === "kick") {
      const o = ac.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + .12);
      o.connect(env(ac, dest, t, .16, .5, .002, .1)); o.start(t); o.stop(t + .2);
    } else {
      const s = ac.createBufferSource(); s.buffer = noise(ac); const f = ac.createBiquadFilter(); f.type = note.v === "hat" ? "highpass" : "bandpass"; f.frequency.value = note.v === "hat" ? 7000 : 1800;
      const len = note.v === "hat" ? .04 : .12; s.connect(f); f.connect(env(ac, dest, t, len, note.v === "hat" ? .06 : .18, .001, len * .8)); s.start(t); s.stop(t + len + .02);
    }
  }

  window.qrChip = { play, compose, hz, MOODS };
  if (!playBtn) return;

  /* ---------- live playback ---------- */
  const S = { seed: 0, mood: "calm", tempo: 1, vol: .7, mute: {} };
  let ac = null, master = null, an = null, song = null, timer = 0, step = 0, nextT = 0, playing = false;
  const fromHash = () => { const m = location.hash.match(/song=(\w+)-(\d+)/); return m && MOODS[m[1]] ? [m[1], +m[2]] : null; };
  function newSong(seed) { S.seed = seed ?? Math.floor(Math.random() * 99999) + 1; song = compose(S.seed, S.mood); step = 0; show(); }
  function show() {
    $("#mu-title").textContent = song.name; $("#mu-meta").textContent = `${song.mood} · ${Math.round(song.bpm * S.tempo)} bpm · song #${S.seed}`;
    try { history.replaceState(null, "", `#song=${S.mood}-${S.seed}`); } catch (e) {}
    document.querySelectorAll('[data-seg="mood"] button').forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === S.mood)));
  }
  function tick() {
    const dur = song.dur / S.tempo;
    while (nextT < ac.currentTime + .12) {
      song.notes.forEach(n => { if (n.t === step) play(ac, master, n, nextT, dur, S.mute); });
      step = (step + 1) % song.total; nextT += dur;
    }
  }
  function start() {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); an = ac.createAnalyser(); an.fftSize = 128; master.connect(an); an.connect(ac.destination); }
    ac.resume(); master.gain.value = S.vol; nextT = ac.currentTime + .06; playing = true; timer = setInterval(tick, 25); tick();
    playBtn.textContent = "■ Stop"; playBtn.setAttribute("aria-pressed", "true"); viz();
  }
  function stop() { playing = false; clearInterval(timer); playBtn.textContent = "▶ Play"; playBtn.setAttribute("aria-pressed", "false"); }
  playBtn.addEventListener("click", () => (playing ? stop() : start()));
  $("#mu-new").addEventListener("click", () => { newSong(); if (playing) { nextT = ac.currentTime + .05; } });
  document.querySelectorAll('[data-seg="mood"] button').forEach(b => b.addEventListener("click", () => { S.mood = b.dataset.v; newSong(); }));
  $("#mu-tempo").addEventListener("input", e => { S.tempo = +e.target.value; show(); });
  $("#mu-vol").addEventListener("input", e => { S.vol = +e.target.value; if (master) master.gain.value = S.vol; });
  document.querySelectorAll("[data-mute]").forEach(c => c.addEventListener("change", () => { S.mute[c.dataset.mute] = !c.checked; }));

  /* ---------- pixel visualiser ---------- */
  const cv = $("#mu-viz"), g = cv.getContext("2d");
  function viz() {
    const W = cv.width, H = cv.height, cols = 32, cw = W / cols, acc = getComputedStyle(document.body).getPropertyValue("--accent").trim() || "#ff5fa2";
    const data = new Uint8Array(an ? an.frequencyBinCount : 64);
    (function frame() {
      if (an) an.getByteFrequencyData(data);
      g.clearRect(0, 0, W, H);
      for (let i = 0; i < cols; i++) {
        const v = playing ? data[Math.floor(i * data.length / cols * .7)] / 255 : .04, h = Math.round(v * (H / 8)) * 8;
        for (let y = 0; y < h; y += 8) { g.fillStyle = y > H * .7 ? "#f1efe8" : acc; g.globalAlpha = .35 + .65 * (y / H); g.fillRect(Math.round(i * cw) + 1, H - y - 7, Math.round(cw) - 2, 6); }
      }
      g.globalAlpha = 1;
      if (playing) requestAnimationFrame(frame);
    })();
  }

  /* ---------- save as WAV: render the loop twice, offline ---------- */
  function wav(buf) {
    const ch = buf.numberOfChannels, len = buf.length, out = new DataView(new ArrayBuffer(44 + len * ch * 2)), w = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
    w(0, "RIFF"); out.setUint32(4, 36 + len * ch * 2, true); w(8, "WAVE"); w(12, "fmt "); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
    out.setUint32(24, buf.sampleRate, true); out.setUint32(28, buf.sampleRate * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); w(36, "data"); out.setUint32(40, len * ch * 2, true);
    const data = [...Array(ch)].map((_, i) => buf.getChannelData(i)); let o = 44;
    for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, data[c][i])); out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
    return new Blob([out], { type: "audio/wav" });
  }
  $("#mu-wav").addEventListener("click", async () => {
    const btn = $("#mu-wav"), lab = btn.textContent; btn.textContent = "Rendering…"; btn.disabled = true;
    try {
      const dur = song.dur / S.tempo, loops = 2, secs = song.total * dur * loops + 1, rate = 44100;
      const oc = new OfflineAudioContext(1, Math.ceil(secs * rate), rate), m = oc.createGain(); m.gain.value = .8; m.connect(oc.destination);
      for (let l = 0; l < loops; l++) song.notes.forEach(n => play(oc, m, n, (l * song.total + n.t) * dur + .02, dur, S.mute));
      const buf = await oc.startRendering(), a = document.createElement("a");
      a.href = URL.createObjectURL(wav(buf)); a.download = `qrust44 - ${song.name}.wav`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    } catch (e) { btn.textContent = "Couldn't render here"; setTimeout(() => { btn.textContent = lab; btn.disabled = false; }, 2000); return; }
    btn.textContent = lab; btn.disabled = false;
  });

  const h = fromHash(); if (h) S.mood = h[0];
  newSong(h ? h[1] : undefined); viz();
  addEventListener("pagehide", stop);
  window.qrRadioStop = () => playing && stop();
})();
