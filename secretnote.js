/* Secret note: AES-256-GCM, key derived from your passphrase with PBKDF2-SHA256 (600 000 rounds).
   Format: qrnote1.<base64url(salt 16 B | iv 12 B | ciphertext)>. Nothing leaves this browser tab. */
(function () {
  const root = document.getElementById("sn");
  if (!root) return;
  const ITER = 600000, PREFIX = "qrnote1.";
  const $ = id => document.getElementById(id);
  const plain = $("sn-plain"), pass = $("sn-pass"), out = $("sn-out"), outBox = $("sn-result"), lockBtn = $("sn-lock");
  const cipher = $("sn-cipher"), pass2 = $("sn-pass2"), openBtn = $("sn-open"), res2 = $("sn-plain-out"), msg2 = $("sn-msg");
  const strength = $("sn-strength");
  const enc = new TextEncoder(), dec = new TextDecoder();

  if (!(window.crypto && crypto.subtle)) {
    root.insertAdjacentHTML("afterbegin", '<p class="ck-verdict bad">Your browser does not allow encryption on this page. Open the site over https, or in another browser.</p>');
    return;
  }
  const b64u = u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64u = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
  async function key(pw, salt) {
    const base = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }

  /* tabs */
  const tabs = root.querySelectorAll("[data-sn-tab]");
  function tab(name) {
    tabs.forEach(t => t.setAttribute("aria-selected", String(t.dataset.snTab === name)));
    root.querySelectorAll("[data-sn-panel]").forEach(p => (p.hidden = p.dataset.snPanel !== name));
  }
  tabs.forEach(t => t.addEventListener("click", () => tab(t.dataset.snTab)));

  /* a rough strength hint, honest and short */
  pass.addEventListener("input", () => {
    const v = pass.value, words = v.trim().split(/[\s\-_.]+/).filter(Boolean).length;
    let t = "", c = "";
    if (!v) t = "";
    else if (v.length < 10) { t = "Too short. Anyone with a laptop can guess this."; c = "bad"; }
    else if (v.length < 16 && words < 4) { t = "OK for a quick note. Longer is better."; c = "wait"; }
    else { t = "Strong. Use a phrase of 4+ random words, like the password generator makes."; c = "ok"; }
    strength.textContent = t; strength.className = "ck-verdict sn-strength " + c;
  });

  lockBtn.addEventListener("click", async () => {
    if (!plain.value) return plain.focus();
    if (!pass.value) return pass.focus();
    lockBtn.disabled = true; lockBtn.textContent = "Locking…";
    try {
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(pass.value, salt), enc.encode(plain.value)));
      const all = new Uint8Array(16 + 12 + ct.length); all.set(salt); all.set(iv, 16); all.set(ct, 28);
      out.textContent = PREFIX + b64u(all);
      outBox.hidden = false; outBox.classList.remove("pop"); void outBox.offsetWidth; outBox.classList.add("pop");
    } catch (e) { out.textContent = "Something went wrong: " + e.message; outBox.hidden = false; }
    lockBtn.disabled = false; lockBtn.textContent = "Lock it";
  });

  openBtn.addEventListener("click", async () => {
    const raw = cipher.value.trim().replace(/^.*#/, "").replace(/\s+/g, "");
    msg2.className = "ck-verdict"; msg2.textContent = ""; res2.hidden = true;
    if (!raw.startsWith(PREFIX)) { msg2.className = "ck-verdict bad"; msg2.textContent = "That isn't a secret note. It should start with qrnote1."; return; }
    if (!pass2.value) return pass2.focus();
    openBtn.disabled = true; openBtn.textContent = "Unlocking…";
    try {
      const all = unb64u(raw.slice(PREFIX.length));
      const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(16, 28) }, await key(pass2.value, all.slice(0, 16)), all.slice(28));
      res2.textContent = dec.decode(pt); res2.hidden = false;
      msg2.className = "ck-verdict ok"; msg2.textContent = "✓ Unlocked. Nobody changed a single character on the way.";
    } catch (e) {
      msg2.className = "ck-verdict bad"; msg2.textContent = "✗ Wrong passphrase, or the note was changed or cut off.";
    }
    openBtn.disabled = false; openBtn.textContent = "Unlock";
  });

  const copy = async (text, b) => {
    try { await navigator.clipboard.writeText(text); } catch (e) {}
    const o = b.textContent; b.textContent = "Copied ✓"; setTimeout(() => (b.textContent = o), 1400);
  };
  $("sn-copy").addEventListener("click", e => copy(out.textContent, e.currentTarget));
  $("sn-link").addEventListener("click", e => {
    const base = location.href.split("#")[0];
    copy(base + "#" + out.textContent, e.currentTarget);
  });

  /* arriving with a note in the address (#qrnote1.…): open the unlock tab with it filled in.
     The part after # never leaves your browser: it is not sent to the server. */
  if (location.hash.startsWith("#" + PREFIX)) {
    cipher.value = decodeURIComponent(location.hash.slice(1));
    tab("open"); setTimeout(() => pass2.focus(), 300);
  }
})();
