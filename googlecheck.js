/* What Google knows: tick the Google services you use, get a rough score and the steps to cut it down.
   Runs entirely in the browser. Ticks are kept in localStorage (this browser only). */
(function () {
  const pick = document.getElementById("gk-pick");
  if (!pick) return;
  // [id, label, weight (how much it sees), what Google gets, steps, links]
  const ITEMS = [
    ["Every day", [
      ["gmail", "Gmail", 4, "every email you send and get, with the receipts, bookings and newsletters in them",
        ["Move to an email provider that can't read your mail, and forward Gmail there while you switch.", "Then tell people your new address and close Gmail once it goes quiet."],
        [["digital-autonomy.html#t-mail", "Proton Mail and Tuta"]]],
      ["search", "Google Search while signed in", 3, "what you search for, tied to your account",
        ["Open Activity controls and pause Web & App Activity, or set it to delete after 3 months.", "Or search with a different engine, like Brave Search or DuckDuckGo."],
        [["https://myactivity.google.com/activitycontrols", "Activity controls"]]],
      ["chrome", "Chrome, signed in with sync", 3, "the sites you visit, your bookmarks, open tabs and saved passwords",
        ["Switch to a browser that isn't Google's and let it import your bookmarks.", "Move the passwords to a password manager first."],
        [["digital-autonomy.html#t-brave", "Brave"], ["digital-autonomy.html#t-bitwarden", "Bitwarden"]]],
      ["android", "An Android phone with a Google account", 3, "where the phone is, which apps you use, your contacts and backups",
        ["In the phone's location settings, look at what Google services may use your location, and switch off what you don't need.", "For the long run: GrapheneOS runs without Google unless you add it."],
        [["digital-autonomy.html#t-stores", "Apps without Google Play"]]],
      ["youtube", "YouTube, signed in", 2, "everything you watch and search for",
        ["Pause YouTube History in Activity controls, or set it to delete after 3 months.", "On Android, NewPipe plays YouTube without an account."],
        [["https://myactivity.google.com/activitycontrols", "Activity controls"], ["digital-autonomy.html#t-newpipe", "NewPipe"]]],
      ["maps", "Google Maps", 2, "where you search, navigate and go (Timeline now stays on your phone, but searches and places still go to Web & App Activity)",
        ["Use offline maps that need no account.", "If you keep Google Maps, check Timeline's auto-delete in its settings."],
        [["digital-autonomy.html#t-comaps", "CoMaps and Organic Maps"]]],
    ]],
    ["Your stuff", [
      ["photos", "Google Photos", 3, "every photo, with when and where it was taken, and the faces in it",
        ["Download them with Takeout and put the dates back.", "Then keep them somewhere end-to-end encrypted, or on your own server."],
        [["takeout.html", "Google Photos, fixed"], ["digital-autonomy.html#t-ente-photos", "Ente Photos"]]],
      ["drive", "Google Drive or Docs", 2, "your documents and files",
        ["Sync your folders between your own devices instead.", "If you keep a cloud, encrypt the files before they go up."],
        [["digital-autonomy.html#t-syncthing", "Syncthing"], ["digital-autonomy.html#t-cryptomator", "Cryptomator"]]],
      ["calendar", "Google Calendar or Contacts", 1, "who you know and where you'll be",
        ["Move your calendar to an encrypted one, and export your contacts as a vCard file."],
        [["digital-autonomy.html#t-tuta-cal", "Tuta Calendar"]]],
      ["home", "Google Home, Nest or a smart speaker", 2, "what happens at home: voice, cameras, the thermostat",
        ["Go through the Home app's privacy settings, and unplug what you don't really use."], []],
    ]],
    ["Switches", [
      ["ads", "Personalised ads (never turned off)", 2, "your interests, worked out from what you do, used to pick your ads",
        ["Open My Ad Center and turn off personalised ads."],
        [["https://myadcenter.google.com/", "My Ad Center"]]],
      ["signin", "“Sign in with Google” on other sites", 1, "which other services you use, and when",
        ["See the list of connected apps and sites, and switch each one to a normal login with an alias and a password manager."],
        [["https://myaccount.google.com/connections", "Your connections"], ["digital-autonomy.html#g-aliases", "Email aliases"]]],
      ["voice", "Google Assistant, Gemini or voice search", 1, "what you ask, and sometimes the recording",
        ["Check what's kept under Activity controls, and delete it."],
        [["https://myactivity.google.com/activitycontrols", "Activity controls"]]],
      ["pay", "Google Pay or Wallet", 1, "what you buy, where and when",
        ["Remove the cards you don't need from Google Wallet, and pay by card or cash directly."], []],
    ]],
  ];
  const ALL = ITEMS.flatMap(([, list]) => list), BY = Object.fromEntries(ALL.map(i => [i[0], i])), TOTAL = ALL.reduce((s, i) => s + i[2], 0);
  const KEY = "qr:google", esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  let sel = []; try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v)) sel = v.filter(x => BY[x]); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(sel)); } catch (e) {} };

  pick.innerHTML = ITEMS.map(([g, list]) => `<fieldset><legend>${esc(g)}</legend>${list.map(([id, l]) =>
    `<label class="ep-chip"><input type="checkbox" value="${id}"${sel.includes(id) ? " checked" : ""}><span>${esc(l)}</span></label>`).join("")}</fieldset>`).join("");
  pick.addEventListener("change", () => { sel = [...pick.querySelectorAll("input:checked")].map(i => i.value); save(); render(); });
  document.getElementById("gk-reset").addEventListener("click", () => { pick.querySelectorAll("input").forEach(i => (i.checked = false)); sel = []; save(); render(); });

  const V = document.getElementById("gk-v"), BAR = document.getElementById("gk-bar"), WHAT = document.getElementById("gk-what"), PLAN = document.getElementById("gk-plan"), STEPS = document.getElementById("gk-steps");
  function render() {
    const items = sel.map(id => BY[id]).sort((a, b) => b[2] - a[2]);
    const pts = items.reduce((s, i) => s + i[2], 0), pc = Math.round(pts / TOTAL * 100);
    const word = !items.length ? "Tick something above." : pc < 20 ? "Not much" : pc < 45 ? "Quite a lot" : pc < 70 ? "A lot" : "Almost everything";
    V.textContent = items.length ? `${word} · ${pc} %` : word;
    if (items.length >= 3) window.qrAch && qrAch.unlock("google");
    BAR.style.width = pc + "%";
    WHAT.textContent = items.length ? "Google gets " + items.map(i => i[3]).join("; ") + "." : "";
    PLAN.classList.toggle("hidden", !items.length);
    STEPS.innerHTML = items.map((i, n) => `<li class="ep-step"><div class="ep-step-head"><span class="ep-num">${String(n + 1).padStart(2, "0")}</span><div>
        <p class="ep-move"><strong>${esc(i[1])}</strong></p><p class="ep-effort">Google gets ${esc(i[3])}.</p></div></div>
        <ul class="ep-todo">${i[4].map(t => `<li>${esc(t)}</li>`).join("")}</ul>
        ${i[5].length ? `<p class="ep-links">${i[5].map(([h, l]) => `<a href="${h}"${/^https?:/.test(h) ? ' rel="noopener"' : ""}>${esc(l)}</a>`).join("")}</p>` : ""}</li>`).join("");
  }
  render();
})();
