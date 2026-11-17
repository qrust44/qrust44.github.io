/* Checksum checker: SHA-256 of a file, computed piece by piece so even a 5 GB ISO works,
   then compared with the checksum the publisher gives you. */
(function () {
  const drop = document.getElementById("ck-drop");
  if (!drop) return;
  const input = document.getElementById("ck-file"), expect = document.getElementById("ck-expect");
  const st = document.getElementById("ck-status"), bar = document.getElementById("ck-bar"), hashEl = document.getElementById("ck-hash"), verdict = document.getElementById("ck-verdict"), res = document.getElementById("ck-result");

  /* ---------- incremental SHA-256 ---------- */
  const K = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  function Sha256() {
    this.h = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
    this.w = new Uint32Array(64); this.buf = new Uint8Array(64); this.blen = 0; this.total = 0;
  }
  Sha256.prototype.block = function (d, o) {
    const w = this.w, h = this.h;
    for (let i = 0; i < 16; i++) w[i] = (d[o + i * 4] << 24) | (d[o + i * 4 + 1] << 16) | (d[o + i * 4 + 2] << 8) | d[o + i * 4 + 3];
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], b = w[i - 2];
      const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
      const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let A = h[0], B = h[1], C = h[2], D = h[3], E = h[4], F = h[5], G = h[6], H = h[7];
    for (let i = 0; i < 64; i++) {
      const S1 = ((E >>> 6) | (E << 26)) ^ ((E >>> 11) | (E << 21)) ^ ((E >>> 25) | (E << 7));
      const t1 = (H + S1 + ((E & F) ^ (~E & G)) + K[i] + w[i]) | 0;
      const S0 = ((A >>> 2) | (A << 30)) ^ ((A >>> 13) | (A << 19)) ^ ((A >>> 22) | (A << 10));
      const t2 = (S0 + ((A & B) ^ (A & C) ^ (B & C))) | 0;
      H = G; G = F; F = E; E = (D + t1) | 0; D = C; C = B; B = A; A = (t1 + t2) | 0;
    }
    h[0] += A; h[1] += B; h[2] += C; h[3] += D; h[4] += E; h[5] += F; h[6] += G; h[7] += H;
  };
  Sha256.prototype.update = function (d) {
    let i = 0; this.total += d.length;
    if (this.blen) {
      while (this.blen < 64 && i < d.length) this.buf[this.blen++] = d[i++];
      if (this.blen === 64) { this.block(this.buf, 0); this.blen = 0; }
    }
    for (; i + 64 <= d.length; i += 64) this.block(d, i);
    while (i < d.length) this.buf[this.blen++] = d[i++];
  };
  Sha256.prototype.hex = function () {
    const bits = this.total * 8, pad = new Uint8Array(((this.blen < 56 ? 56 : 120) - this.blen) + 8);
    pad[0] = 0x80;
    const hi = Math.floor(bits / 0x100000000), lo = bits >>> 0;
    const n = pad.length;
    pad[n - 8] = hi >>> 24; pad[n - 7] = hi >>> 16; pad[n - 6] = hi >>> 8; pad[n - 5] = hi;
    pad[n - 4] = lo >>> 24; pad[n - 3] = lo >>> 16; pad[n - 2] = lo >>> 8; pad[n - 1] = lo;
    this.total -= 0; const t = this.total; this.update(pad); this.total = t;
    return [...this.h].map(x => (x >>> 0).toString(16).padStart(8, "0")).join("");
  };
  window.qrSha256 = s => { const x = new Sha256(); x.update(typeof s === "string" ? new TextEncoder().encode(s) : s); return x.hex(); };

  /* ---------- UI ---------- */
  const fmt = n => n < 1048576 ? (n / 1024).toFixed(0) + " KB" : n < 1073741824 ? (n / 1048576).toFixed(1) + " MB" : (n / 1073741824).toFixed(2) + " GB";
  let current = "", job = 0;

  function want() { const m = expect.value.match(/[a-f0-9]{64}/i); return m ? m[0].toLowerCase() : ""; }
  function compare() {
    const w = want();
    expect.classList.toggle("bad-input", !!expect.value.trim() && !w);
    if (!current) { verdict.className = "ck-verdict"; verdict.textContent = ""; return; }
    if (!w) { verdict.className = "ck-verdict wait"; verdict.textContent = "Paste the checksum from the download page to compare."; return; }
    const ok = w === current;
    verdict.className = "ck-verdict " + (ok ? "ok" : "bad");
    verdict.textContent = ok ? "✓ Match. This is exactly the file the publisher released." : "✗ No match. Do not use this file: download it again, from the official site.";
  }

  async function hashFile(file) {
    const my = ++job, CH = 8 * 1048576, s = new Sha256();
    res.hidden = false; current = ""; hashEl.textContent = "…"; compare();
    const t0 = performance.now();
    for (let off = 0; off < file.size; off += CH) {
      if (my !== job) return;
      s.update(new Uint8Array(await file.slice(off, off + CH).arrayBuffer()));
      const p = Math.min(1, (off + CH) / file.size);
      bar.style.width = (p * 100).toFixed(1) + "%";
      st.textContent = `${file.name} · ${fmt(file.size)} · ${Math.round(p * 100)} %`;
      await new Promise(r => setTimeout(r, 0));
    }
    if (!file.size) bar.style.width = "100%";
    current = s.hex();
    hashEl.textContent = current;
    st.textContent = `${file.name} · ${fmt(file.size)} · done in ${((performance.now() - t0) / 1000).toFixed(1)} s`;
    compare();
  }

  input.addEventListener("change", () => { if (input.files[0]) hashFile(input.files[0]); input.value = ""; });
  ["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", e => { const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) hashFile(f); });
  expect.addEventListener("input", compare);
  document.getElementById("ck-copy").addEventListener("click", async e => {
    if (!current) return; const b = e.currentTarget;
    try { await navigator.clipboard.writeText(current); } catch (er) {}
    b.textContent = "Copied ✓"; setTimeout(() => (b.textContent = "Copy"), 1400);
  });
})();
