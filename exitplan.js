/* Exit plan: pick what you use today, get an ordered migration plan.
   Runs entirely in the browser. Ticks are kept in localStorage (this browser only). */
(function () {
  const pick = document.getElementById("ep-pick");
  if (!pick) return;

  /* What people use today, grouped for the picker. */
  const GROUPS = [
    ["System", [
      ["windows", "Windows"],
    ]],
    ["Passwords & security", [
      ["browserpw", "Passwords saved in the browser"],
      ["lastpass", "LastPass"],
      ["gauth", "Google Authenticator / Authy"],
      ["sms", "SMS login codes"],
      ["exchange", "Crypto kept on an exchange"],
    ]],
    ["Email & messaging", [
      ["gmail", "Gmail"],
      ["outlook", "Outlook / Hotmail"],
      ["whatsapp", "WhatsApp"],
      ["messenger", "Messenger"],
      ["telegram", "Telegram"],
    ]],
    ["Social", [
      ["x", "X / Twitter"],
      ["instagram", "Instagram"],
      ["facebook", "Facebook"],
    ]],
    ["Files & books", [
      ["gdrive", "Google Drive"],
      ["dropbox", "Dropbox"],
      ["onedrive", "OneDrive"],
      ["icloud", "iCloud Drive"],
      ["kindle", "Kindle"],
    ]],
    ["Music, podcasts & video", [
      ["spotify", "Spotify"],
      ["applemusic", "Apple Music"],
      ["ytmusic", "YouTube Music"],
      ["podspotify", "Podcasts in Spotify"],
      ["podapple", "Apple Podcasts"],
      ["wmp", "Windows Media Player"],
    ]],
  ];
  const LABEL = {};
  GROUPS.forEach(([, items]) => items.forEach(([id, l]) => (LABEL[id] = l)));

  /* The plan, in the order it should be done.
     Each step: text, optional `if` (shown only when one of those is ticked). */
  const PLAN = [
    {
      id: "pw", from: ["browserpw", "lastpass", "gauth", "sms"],
      to: "Bitwarden + Ente Auth", effort: "An evening",
      links: [["digital-autonomy.html#t-bitwarden", "Bitwarden & Ente Auth in my stack"]],
      steps: [
        { t: "Install Bitwarden on your computer and phone. Protect it with a long passphrase you can remember." },
        { t: "Export your passwords from the browser or old manager (usually a CSV file), import them into Bitwarden, then delete the exported file.", if: ["browserpw", "lastpass"] },
        { t: "Turn off password saving in your browser.", if: ["browserpw"] },
        { t: "Install Ente Auth and move your two-factor codes over, one account at a time.", if: ["gauth"] },
        { t: "Where a service still sends SMS codes, switch it to an authenticator app (Ente Auth).", if: ["sms"] },
        { t: "Write your recovery codes on paper and keep them offline." },
      ],
    },
    {
      id: "mail", from: ["gmail", "outlook"],
      to: "Proton Mail or Tuta", effort: "A few weeks, gradually",
      links: [["digital-autonomy.html#t-mail", "Proton Mail & Tuta in my stack"]],
      steps: [
        { t: "Create a Proton Mail or Tuta account." },
        { t: "Turn on forwarding in your old inbox, so nothing gets lost while you switch." },
        { t: "Change your email address on important accounts first: bank, government, password manager. Do the rest whenever you log in somewhere." },
        { t: "Move your contacts over (export from the old account, import into the new one)." },
        { t: "When the old inbox has been quiet for a few months, download an archive and close it." },
      ],
    },
    {
      id: "msg", from: ["whatsapp", "messenger", "telegram"],
      to: "Signal", effort: "An afternoon, then gradual",
      links: [["digital-autonomy.html#t-signal", "Signal in my stack"]],
      steps: [
        { t: "Install Signal, set a PIN and a username, so you do not have to hand out your phone number." },
        { t: "Ask the five people you talk to most to install it. The rest usually follow." },
        { t: "Recreate your main group chats in Signal." },
        { t: "Save the chats you want to keep, then delete the old apps and accounts." },
      ],
    },
    {
      id: "files", from: ["gdrive", "dropbox", "onedrive", "icloud"],
      to: "Syncthing", effort: "A weekend",
      links: [["digital-autonomy.html#t-syncthing", "Syncthing in my stack"], ["digital-autonomy.html#g-syncthing", "Guide: sync without the cloud"]],
      steps: [
        { t: "Download everything from your cloud storage (for Google, use Google Takeout)." },
        { t: "Install Syncthing on at least two devices and connect them." },
        { t: "Keep a separate backup on an external drive. Sync is not a backup: a file deleted on one device is deleted everywhere." },
        { t: "Once everything is synced and checked, delete the cloud copies and cancel the plan." },
      ],
    },
    {
      id: "crypto", from: ["exchange"],
      to: "Trezor (hardware wallet)", effort: "About an hour",
      links: [["digital-autonomy.html#t-trezor", "Trezor Suite in my stack"]],
      steps: [
        { t: "Buy a hardware wallet directly from the manufacturer, never second-hand." },
        { t: "Set it up in Trezor Suite and write the recovery words on paper. Never type them into a computer or phone, and never photograph them." },
        { t: "Send a small test amount from the exchange, check that it arrived, then move the rest." },
      ],
    },
    {
      id: "social", from: ["x", "instagram", "facebook"],
      to: "Nostr (Primal)", effort: "An evening",
      links: [["digital-autonomy.html#t-nostr", "Nostr & Primal in my stack"]],
      steps: [
        { t: "Download your data archive from the old network." },
        { t: "Create an account in Primal. It generates your Nostr key pair." },
        { t: "Save your private key (starts with nsec) in Bitwarden. Nobody can reset it for you, and whoever has it controls the account." },
        { t: "Follow the people and topics you care about." },
        { t: "Post your new profile on the old networks, so people can find you, then step back." },
      ],
    },
    {
      id: "books", from: ["kindle"],
      to: "Calibre", effort: "An evening",
      links: [["digital-autonomy.html#t-calibre", "Calibre in my stack"], ["digital-autonomy.html#g-calibre", "Guide: e-book library"]],
      steps: [
        { t: "Install Calibre and keep the library in a folder you control (and sync it with Syncthing)." },
        { t: "Prefer DRM-free books from stores that sell them, so they stay yours." },
        { t: "Import your e-books and fix titles, authors and covers in Calibre." },
        { t: "Send books to your reader by cable or Calibre's wireless connection." },
      ],
    },
    {
      id: "music", from: ["spotify", "applemusic", "ytmusic"],
      to: "Your own music library", effort: "Ongoing",
      links: [["digital-autonomy.html#t-deadbeef", "DeaDBeeF"], ["digital-autonomy.html#t-picard", "MusicBrainz Picard"], ["digital-autonomy.html#g-flac", "Guide: FLAC and ALAC"], ["digital-autonomy.html#g-ytdlp", "Guide: best-quality audio from YouTube"]],
      steps: [
        { t: "Make a list of your playlists and liked songs, so you know what to collect." },
        { t: "Build a local library, ideally in FLAC. Buy albums directly from artists where you can." },
        { t: "Tag the files with MusicBrainz Picard, fix the rest by hand in Kid3." },
        { t: "Play everything in DeaDBeeF, and sync the library to your phone with Syncthing." },
      ],
    },
    {
      id: "pods", from: ["podspotify", "podapple"],
      to: "AntennaPod or Pocket Casts", effort: "15 minutes",
      links: [["digital-autonomy.html#t-podcasts", "Podcast apps in my stack"]],
      steps: [
        { t: "Install AntennaPod (Android, open source) or Pocket Casts." },
        { t: "Subscribe to your shows again. If your old app can export an OPML file, import it in one go." },
      ],
    },
    {
      id: "video", from: ["wmp"],
      to: "VLC", effort: "5 minutes",
      links: [["digital-autonomy.html#t-vlc", "VLC in my stack"]],
      steps: [
        { t: "Install VLC. It plays almost any video or audio file, with no extra codecs." },
      ],
    },
    {
      id: "os", from: ["windows"],
      to: "Linux", effort: "A weekend",
      links: [["linux-quiz.html", "Quiz: which Linux?"], ["digital-autonomy.html#t-linux", "Linux in my stack"], ["digital-autonomy.html#t-etcher", "balenaEtcher"], ["digital-autonomy.html#t-wine", "Wine"], ["digital-autonomy.html#g-wine", "Guide: install Wine"]],
      steps: [
        { t: "Back up all your files to an external drive." },
        { t: "List the apps you cannot live without and check each one: most have a Linux version or a good alternative. For Windows-only apps, try Wine." },
        { t: "Write a Linux live USB with balenaEtcher (Zorin OS is a friendly start for people coming from Windows) and try it without installing anything." },
        { t: "Install Linux. If you are unsure, keep Windows next to it (dual boot) for a while." },
        { t: "Copy your files back, install your apps, and you are out." },
      ],
    },
  ];

  /* ---------- state (this browser only) ---------- */
  const KEY = "exitPlan";
  let state = { sel: [], done: [] };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.sel)) state = { sel: s.sel, done: s.done || [] }; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

  /* ---------- picker ---------- */
  pick.innerHTML = GROUPS.map(([g, items]) =>
    `<fieldset><legend>${g}</legend>${items.map(([id, l]) =>
      `<label class="ep-chip"><input type="checkbox" value="${id}"${state.sel.includes(id) ? " checked" : ""}><span>${l.replace(/&/g, "&amp;")}</span></label>`
    ).join("")}</fieldset>`
  ).join("");

  pick.addEventListener("change", () => {
    state.sel = [...pick.querySelectorAll("input:checked")].map(i => i.value);
    save(); render();
  });
  document.getElementById("ep-reset").addEventListener("click", () => {
    pick.querySelectorAll("input").forEach(i => (i.checked = false));
    state = { sel: [], done: [] }; save(); render();
  });

  /* ---------- plan ---------- */
  const planEl = document.getElementById("ep-plan");
  const emptyEl = document.getElementById("ep-empty");
  const stepsEl = document.getElementById("ep-steps");
  const countEl = document.getElementById("ep-count");
  const barEl = document.getElementById("ep-bar");
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

  function current() {
    const sel = new Set(state.sel);
    return PLAN.filter(p => p.from.some(f => sel.has(f))).map(p => ({
      ...p,
      using: p.from.filter(f => sel.has(f)).map(f => LABEL[f]),
      list: p.steps.map((s, i) => ({ ...s, key: p.id + ":" + i })).filter(s => !s.if || s.if.some(f => sel.has(f))),
    }));
  }

  function render() {
    const plan = current();
    planEl.classList.toggle("hidden", !plan.length);
    emptyEl.classList.toggle("hidden", !!plan.length);
    stepsEl.innerHTML = plan.map((p, n) => `
      <li class="ep-step">
        <div class="ep-step-head">
          <span class="ep-num">${String(n + 1).padStart(2, "0")}</span>
          <div>
            <p class="ep-move"><span class="ep-from">${esc(p.using.join(", "))}</span> <span class="ep-arrow" aria-hidden="true">→</span> <strong>${esc(p.to)}</strong></p>
            <p class="ep-effort">${esc(p.effort)}</p>
          </div>
        </div>
        <ul class="ep-todo">${p.list.map(s =>
          `<li><label><input type="checkbox" data-k="${s.key}"${state.done.includes(s.key) ? " checked" : ""}><span>${esc(s.t)}</span></label></li>`
        ).join("")}</ul>
        <p class="ep-links">${p.links.map(([h, l]) => `<a href="${h}">${esc(l)}</a>`).join("")}</p>
      </li>`).join("");
    progress();
  }

  function progress() {
    const all = [...stepsEl.querySelectorAll("input[data-k]")];
    const done = all.filter(i => i.checked).length;
    countEl.textContent = `${done} / ${all.length} steps done`;
    barEl.style.width = all.length ? (done / all.length * 100) + "%" : "0";
  }

  stepsEl.addEventListener("change", e => {
    const k = e.target.dataset && e.target.dataset.k;
    if (!k) return;
    state.done = state.done.filter(x => x !== k);
    if (e.target.checked) state.done.push(k);
    save(); progress();
  });

  /* ---------- export ---------- */
  function asText() {
    const plan = current();
    const out = ["MY EXIT PLAN", "From qRust44 · Digital Autonomy", ""];
    plan.forEach((p, n) => {
      out.push(`${n + 1}. ${p.using.join(", ")} -> ${p.to}  (${p.effort})`);
      p.list.forEach(s => out.push(`   [${state.done.includes(s.key) ? "x" : " "}] ${s.t}`));
      out.push("");
    });
    out.push("Accounts and data first, the operating system last.");
    return out.join("\n");
  }

  const copyBtn = document.getElementById("ep-copy");
  copyBtn.addEventListener("click", async () => {
    const t = asText();
    try { await navigator.clipboard.writeText(t); }
    catch (e) {
      const ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta);
      ta.select(); try { document.execCommand("copy"); } catch (e2) {} ta.remove();
    }
    const o = copyBtn.textContent; copyBtn.textContent = "Copied"; setTimeout(() => (copyBtn.textContent = o), 1400);
  });

  const doPrint = () => { document.body.classList.add("ep-printing"); window.print(); };
  window.QRX && QRX.bar(document.getElementById("ep-x"), {
    id: "exit-plan", small: true, name: () => (document.documentElement.lang === "cs" ? "plan-odchodu" : "exit-plan"), title: () => (document.documentElement.lang === "cs" ? "Můj plán odchodu" : "My exit plan"),
    blocks: () => {
      const cz = document.documentElement.lang === "cs", B = [{ k: "h", lvl: 1, runs: [{ t: cz ? "Můj plán odchodu" : "My exit plan" }] }, { k: "p", small: true, runs: [{ t: "qRust44 · Digital Autonomy" }] }];
      current().forEach((p, n) => {
        B.push({ k: "h", lvl: 2, runs: [{ t: `${n + 1}. ${p.using.join(", ")} → ${p.to}` }] });
        B.push({ k: "p", small: true, runs: [{ t: p.effort }] });
        B.push({ k: "ul", items: p.list.map(s => ({ lvl: 0, check: state.done.includes(s.key), runs: [{ t: s.t }] })) });
      });
      B.push({ k: "p", runs: [{ t: cz ? "Nejdřív účty a data, operační systém nakonec." : "Accounts and data first, the operating system last." }] });
      return B;
    },
    print: doPrint,
  });
  window.addEventListener("afterprint", () => document.body.classList.remove("ep-printing"));


  render();
})();
