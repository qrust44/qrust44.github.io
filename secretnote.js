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

  /* Files: the same lock, for any file. Format of a .qrlock file: "QRLOCK1" | salt 16 B | iv 12 B | ciphertext of
     (name length, 2 B) + the file's name + the file. The name is locked too, so nobody sees what's inside. */
  const MAGIC = enc.encode("QRLOCK1"), cs = () => document.documentElement.lang === "cs", L = (en, c) => cs() ? c : en;
  const file = $("sn-file"), file2 = $("sn-file2"), fname = $("sn-fname"), fname2 = $("sn-fname2");
  let kind = "text", picked = null, locked = null;
  root.querySelectorAll("[data-kind]").forEach(b => b.addEventListener("click", () => {
    kind = b.dataset.kind;
    root.querySelectorAll("[data-kind]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    root.querySelectorAll("[data-kind-panel]").forEach(p => p.hidden = p.dataset.kindPanel !== kind);
    outBox.hidden = true;
  }));
  const size = n => n > 1e6 ? (n / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1000)) + " kB";
  const dropOn = (label, input, cb) => {
    label.addEventListener("dragover", e => { e.preventDefault(); label.classList.add("over"); });
    label.addEventListener("dragleave", () => label.classList.remove("over"));
    label.addEventListener("drop", e => { e.preventDefault(); label.classList.remove("over"); if (e.dataTransfer.files[0]) cb(e.dataTransfer.files[0]); });
    input.addEventListener("change", () => input.files[0] && cb(input.files[0]));
  };
  dropOn($("sn-drop"), file, f => { picked = f; fname.textContent = `${f.name} · ${size(f.size)}`; outBox.hidden = true; });
  dropOn($("sn-drop2"), file2, f => { locked = f; fname2.textContent = `${f.name} · ${size(f.size)}`; cipher.value = ""; });
  const save = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };

  // locking a file takes over the Lock button while "A file" is chosen
  lockBtn.addEventListener("click", async e => {
    if (kind !== "file") return;
    e.stopImmediatePropagation();
    if (!picked) return $("sn-drop").focus();
    if (!pass.value) return pass.focus();
    lockBtn.disabled = true; lockBtn.textContent = L("Locking…", "Zamykám…");
    try {
      const name = enc.encode(picked.name), body = new Uint8Array(await picked.arrayBuffer());
      const plainBytes = new Uint8Array(2 + name.length + body.length);
      plainBytes[0] = name.length >> 8; plainBytes[1] = name.length & 255; plainBytes.set(name, 2); plainBytes.set(body, 2 + name.length);
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(pass.value, salt), plainBytes));
      save(new Blob([MAGIC, salt, iv, ct], { type: "application/octet-stream" }), picked.name.replace(/\.[^.]*$/, "") + ".qrlock");
      out.textContent = L(`Locked and downloaded: ${picked.name.replace(/\.[^.]*$/, "")}.qrlock (${size(ct.length + 35)}). Send it however you like, and the passphrase some other way.`,
                          `Zamčeno a staženo: ${picked.name.replace(/\.[^.]*$/, "")}.qrlock (${size(ct.length + 35)}). Pošli ho jakkoli, heslo ale jinou cestou.`);
      outBox.hidden = false; outBox.classList.add("file");
    } catch (err) { out.textContent = L("Something went wrong: ", "Něco se pokazilo: ") + err.message; outBox.hidden = false; }
    lockBtn.disabled = false; lockBtn.textContent = L("Lock it", "Zamknout");
  }, true);

  // unlocking a file takes over the Unlock button when a locked file is dropped in
  openBtn.addEventListener("click", async e => {
    if (!locked || cipher.value.trim()) return;
    e.stopImmediatePropagation();
    if (!pass2.value) return pass2.focus();
    msg2.className = "ck-verdict"; msg2.textContent = ""; res2.hidden = true;
    openBtn.disabled = true; openBtn.textContent = L("Unlocking…", "Odemykám…");
    try {
      const all = new Uint8Array(await locked.arrayBuffer());
      if (!MAGIC.every((v, i) => all[i] === v)) throw new Error("not a locked file");
      const pt = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(23, 35) }, await key(pass2.value, all.slice(7, 23)), all.slice(35)));
      const n = (pt[0] << 8) | pt[1], name = dec.decode(pt.slice(2, 2 + n));
      save(new Blob([pt.slice(2 + n)]), name);
      msg2.className = "ck-verdict ok"; msg2.textContent = L(`✓ Unlocked and downloaded: ${name}. Nobody changed a single byte on the way.`, `✓ Odemčeno a staženo: ${name}. Nikdo cestou nezměnil ani bajt.`);
    } catch (err) {
      msg2.className = "ck-verdict bad"; msg2.textContent = L("✗ Wrong passphrase, or this isn't a locked file, or it was changed.", "✗ Špatné heslo, nebo to není zamčený soubor, nebo byl změněn.");
    }
    openBtn.disabled = false; openBtn.textContent = L("Unlock", "Odemknout");
  }, true);
})();
