/* Password & passphrase generator. Uses the browser's cryptographic random numbers. */
(function () {
  const root = document.getElementById("pw");
  if (!root) return;
  const $ = id => document.getElementById(id);
  const WORDS = window.EFF_WORDS || [];

  /* unbiased random integer in [0, n) */
  function rand(n) {
    const max = Math.floor(0x100000000 / n) * n, buf = new Uint32Array(1);
    do crypto.getRandomValues(buf); while (buf[0] >= max);
    return buf[0] % n;
  }

  let mode = "phrase";
  const SETS = { lo: "abcdefghijklmnopqrstuvwxyz", up: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", dg: "0123456789", sy: "!@#$%^&*()-_=+[]{};:,.?/~" };
  const AMB = /[l1IO0o]/g;

  function phrase() {
    const n = +$("words").value, sep = $("sep").value, cap = $("cap").checked, num = $("num").checked;
    const w = Array.from({ length: n }, () => WORDS[rand(WORDS.length)]);
    const out = w.map(x => cap ? x[0].toUpperCase() + x.slice(1) : x);
    let bits = n * Math.log2(WORDS.length);
    if (num) { const i = rand(n); out[i] += rand(10); bits += Math.log2(10 * n); }
    return { value: out.join(sep), bits };
  }
  function password() {
    const len = +$("len").value;
    let pool = Object.keys(SETS).filter(k => $(k).checked).map(k => SETS[k]).join("");
    if ($("amb").checked) pool = pool.replace(AMB, "");
    if (!pool) { $("lo").checked = true; return password(); }
    // make sure every chosen character type appears at least once
    const sets = Object.keys(SETS).filter(k => $(k).checked).map(k => $("amb").checked ? SETS[k].replace(AMB, "") : SETS[k]);
    let v;
    do v = Array.from({ length: len }, () => pool[rand(pool.length)]).join("");
    while (len >= sets.length && !sets.every(s => [...v].some(c => s.includes(c))));
    return { value: v, bits: len * Math.log2(pool.length) };
  }

  function human(sec) {
    if (sec < 1) return "instantly";
    const U = [["seconds", 60], ["minutes", 60], ["hours", 24], ["days", 365.25], ["years", 1000], ["thousand years", 1000], ["million years", 1000], ["billion years", 1000]];
    let v = sec, i = 0;
    while (i < U.length - 1 && v >= U[i][1]) { v /= U[i][1]; i++; }
    if (i === U.length - 1 && v >= 1000) return "longer than the universe has existed, many times over";
    return `about ${v < 10 ? v.toFixed(1).replace(/\.0$/, "") : Math.round(v).toLocaleString("en")} ${U[i][0]}`;
  }
  const GUESSES = 1e11;

  function render() {
    const r = mode === "phrase" ? phrase() : password();
    const out = $("pw-value");
    out.textContent = r.value;
    out.classList.remove("pop"); void out.offsetWidth; out.classList.add("pop");
    const bits = Math.round(r.bits);
    const [label, cls] = bits < 45 ? ["Weak", "w0"] : bits < 60 ? ["Okay", "w1"] : bits < 75 ? ["Strong", "w2"] : ["Very strong", "w3"];
    $("pw-label").textContent = label;
    $("pw-label").className = "pw-l " + cls;
    $("pw-bits").textContent = `· ${bits} bits`;
    $("pw-bar").style.width = Math.min(100, bits / 100 * 100) + "%";
    $("pw-bar").className = cls;
    $("pw-time").textContent = human(Math.pow(2, r.bits) / 2 / GUESSES);
  }

  root.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => {
    mode = b.dataset.mode;
    root.querySelectorAll("[data-mode]").forEach(x => x.setAttribute("aria-selected", String(x === b)));
    root.querySelectorAll(".pw-opts").forEach(o => (o.hidden = o.dataset.for !== mode));
    render();
  }));
  root.querySelectorAll(".pw-opts input, .pw-opts select").forEach(i => i.addEventListener("input", () => {
    $("o-words").textContent = $("words").value; $("o-len").textContent = $("len").value; render();
  }));
  $("pw-new").addEventListener("click", render);
  $("pw-copy").addEventListener("click", async () => {
    const v = $("pw-value").textContent, b = $("pw-copy");
    try { await navigator.clipboard.writeText(v); } catch (e) { const t = document.createElement("textarea"); t.value = v; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch (e2) {} t.remove(); }
    b.textContent = "Copied ✓"; setTimeout(() => (b.textContent = "Copy"), 1400);
  });
  render();
})();
