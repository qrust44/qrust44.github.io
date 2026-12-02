/* Seed from dice: rolls -> bits -> BIP-39 words, step by step. For learning. Nothing is stored or sent. */
(function () {
  const ta = document.getElementById("sd-rolls");
  if (!ta) return;
  const out = document.getElementById("sd-out"), count = document.getElementById("sd-count"), seg = document.querySelector(".sd-tool .seg");
  let n = 12, WORDS = null;
  const need = () => (n === 12 ? 128 : 256);
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  fetch("vendor/bip39-english.txt").then(r => r.text()).then(t => { WORDS = t.trim().split(/\s+/); if (WORDS.length !== 2048) WORDS = null; render(); }).catch(() => { out.innerHTML = '<p class="muted">The word list didn\'t load. Reload the page once you\'re online.</p>'; });
  const rolls = () => (ta.value.match(/[1-6]/g) || []);
  async function render() {
    const r = rolls(), N = need();
    count.textContent = `${Math.min(r.length, N)} of ${N} rolls` + (r.length > N ? ` (the last ${r.length - N} are left out)` : "");
    if (r.length < N || !WORDS) { out.innerHTML = r.length ? "" : ""; return; }
    const bits = r.slice(0, N).map(d => (+d >= 4 ? "1" : "0")).join("");
    const bytes = new Uint8Array(N / 8); for (let i = 0; i < N / 8; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    const cs = [...hash].map(b => b.toString(2).padStart(8, "0")).join("").slice(0, N / 32);
    const all = bits + cs, groups = all.match(/.{11}/g);
    window.qrAch && qrAch.unlock("dice");
    out.innerHTML = `<p class="sd-k">The words</p><ol class="sd-words">${groups.map((g, i) => `<li><span class="sd-w">${esc(WORDS[parseInt(g, 2)])}</span><span class="sd-b">${i === groups.length - 1 ? `${g.slice(0, 11 - cs.length)}<b title="checksum">${g.slice(11 - cs.length)}</b>` : g} = ${parseInt(g, 2)}</span></li>`).join("")}</ol>
      <p class="muted">Each word is 11 bits. The highlighted bits in the last one are the checksum: the first ${cs.length} bits of the SHA-256 of your ${N} bits. Change one roll and you'll see the words change.</p>`;
  }
  ta.addEventListener("input", render);
  seg.addEventListener("click", e => { const b = e.target.closest("button[data-n]"); if (!b) return; n = +b.dataset.n; seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); render(); });
  document.getElementById("sd-demo").addEventListener("click", () => {
    const N = need(), outR = []; const buf = new Uint8Array(1);
    while (outR.length < N) { crypto.getRandomValues(buf); if (buf[0] < 252) outR.push(buf[0] % 6 + 1); }   // 252 = 6 x 42, so every face is equally likely
    ta.value = outR.join(" "); render();
  });
  document.getElementById("sd-clear").addEventListener("click", () => { ta.value = ""; render(); });
  addEventListener("pagehide", () => { ta.value = ""; });   // don't let the browser keep the rolls for "back"
})();
