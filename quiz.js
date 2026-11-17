/* Which Linux? A three-level quiz. Runs entirely in the browser, stores nothing. */
(function () {
  const root = document.getElementById("qz");
  if (!root) return;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  /* ---------- the distributions ---------- */
  const D = {
    zorin: { name: "Zorin OS", base: "Ubuntu LTS", desk: "Zorin desktop (GNOME-based), with Windows-like layouts", upd: "Fixed releases, long-term support",
      good: "People coming from Windows who want everything to just work.", watch: "Some extra layouts and apps are in the paid Pro edition. Software is older than on Fedora.", url: "https://zorin.com/os/", mine: true },
    mint: { name: "Linux Mint", base: "Ubuntu LTS (there is also a Debian edition)", desk: "Cinnamon (also Xfce and MATE)", upd: "Fixed releases, long-term support",
      good: "Beginners and anyone who wants a calm, traditional desktop.", watch: "Conservative by design: software lags behind and very new hardware can need extra steps.", url: "https://linuxmint.com/" },
    ubuntu: { name: "Ubuntu", base: "Debian", desk: "GNOME (Ubuntu's own look)", upd: "Every 6 months, LTS every 2 years with 5 years of support",
      good: "The biggest community and the most guides. Software makers test on it first.", watch: "Run by the company Canonical, and pushes its own Snap packages.", url: "https://ubuntu.com/desktop" },
    pop: { name: "Pop!_OS", base: "Ubuntu LTS", desk: "COSMIC (System76's own, with built-in tiling)", upd: "Follows Ubuntu LTS",
      good: "Gaming, NVIDIA graphics cards (a separate NVIDIA download) and keyboard-driven tiling.", watch: "COSMIC is a young desktop and still has rough edges.", url: "https://system76.com/pop/" },
    fedora: { name: "Fedora Workstation", base: "Independent (sponsored by Red Hat)", desk: "GNOME (a KDE edition is available too)", upd: "A new release about every 6 months",
      good: "Developers and anyone who wants recent, polished software close to the source.", watch: "Some codecs and the NVIDIA driver need the extra RPM Fusion repository.", url: "https://fedoraproject.org/workstation/" },
    bazzite: { name: "Bazzite", base: "Fedora Atomic (immutable)", desk: "KDE Plasma or GNOME, plus a Steam gaming mode", upd: "Automatic system image updates with rollback",
      good: "Gaming on PC and handhelds: a console-like system that is very hard to break.", watch: "Immutable: system-level changes work differently (Flatpak apps, containers).", url: "https://bazzite.gg/" },
    elementary: { name: "elementary OS", base: "Ubuntu LTS", desk: "Pantheon (clean, macOS-like design)", upd: "Fixed releases, based on Ubuntu LTS",
      good: "People coming from a Mac who care about design and simplicity.", watch: "Pay-what-you-want download. Its own AppCenter is small, more apps come via Flatpak.", url: "https://elementary.io/" },
    mx: { name: "MX Linux", base: "Debian stable", desk: "Xfce (also KDE and Fluxbox)", upd: "Fixed releases, follows Debian",
      good: "Older or low-power computers, with handy tools for everyday tasks.", watch: "Not the prettiest out of the box.", url: "https://mxlinux.org/" },
    debian: { name: "Debian", base: "Independent (one of the oldest distributions)", desk: "Your choice at install: GNOME, KDE, Xfce and more", upd: "A new stable release about every 2 years",
      good: "Rock-solid stability, run entirely by a community of volunteers.", watch: "Software is older, and very new hardware may need backports.", url: "https://www.debian.org/" },
    tumbleweed: { name: "openSUSE Tumbleweed", base: "Independent (sponsored by SUSE)", desk: "KDE Plasma or GNOME", upd: "Rolling, every snapshot automatically tested",
      good: "The newest software with a safety net: Btrfs snapshots let you roll back a bad update.", watch: "Smaller community than Ubuntu or Arch, and frequent large updates.", url: "https://get.opensuse.org/tumbleweed/" },
    arch: { name: "Arch Linux", base: "Independent", desk: "Whatever you install", upd: "Rolling",
      good: "Learning how Linux works and building exactly the system you want. The Arch Wiki and the AUR are legendary.", watch: "Mostly manual install (or the archinstall script). You are the administrator.", url: "https://archlinux.org/" },
    endeavour: { name: "EndeavourOS", base: "Arch Linux", desk: "KDE Plasma by default, others at install", upd: "Rolling",
      good: "Arch with a friendly graphical installer, staying close to plain Arch.", watch: "Same responsibility as Arch: read the news before big updates.", url: "https://endeavouros.com/" },
    nixos: { name: "NixOS", base: "Independent", desk: "Any (GNOME, KDE and others)", upd: "A release every 6 months, or rolling (unstable)",
      good: "The whole system described in config files: reproducible, and you can boot any previous version.", watch: "Steep learning curve. Works differently from every other distribution.", url: "https://nixos.org/" },
    gentoo: { name: "Gentoo", base: "Independent", desk: "Whatever you build", upd: "Rolling, built from source",
      good: "Maximum control: compile everything with your own options (USE flags), choose your init system.", watch: "Installing and compiling takes time, although binary packages now help.", url: "https://www.gentoo.org/" },
    void: { name: "Void Linux", base: "Independent (not based on anything)", desk: "Any, on a minimal base", upd: "Rolling",
      good: "Simplicity without systemd (runit), the fast xbps package manager, optional musl.", watch: "Smaller community and fewer packages. Some software expects systemd.", url: "https://voidlinux.org/" },
    qubes: { name: "Qubes OS", base: "Xen hypervisor with Fedora and Debian virtual machines", desk: "Xfce, every app in its own colour-coded VM", upd: "Fixed releases",
      good: "Maximum security through isolation: work, banking and browsing each live in a separate VM.", watch: "Needs strong, compatible hardware (16 GB RAM or more) and changes how you work.", url: "https://www.qubes-os.org/" },
  };

  /* ---------- the questions ---------- */
  // Each option: [label, {distro: points}]
  const Q = {
    /* basic */
    b1: ["What are you using now?", [
      ["Windows", { zorin: 3, mint: 3, ubuntu: 1, pop: 1, bazzite: 1 }],
      ["macOS", { elementary: 4, fedora: 2, pop: 1, ubuntu: 1 }],
      ["Already Linux", { fedora: 1, debian: 1, arch: 2, endeavour: 2, tumbleweed: 1, nixos: 1 }],
      ["Mostly a phone, tablet or Chromebook", { mint: 2, zorin: 2, elementary: 2, ubuntu: 1 }]]],
    b2: ["How comfortable are you with computers?", [
      ["I just want it to work", { mint: 3, zorin: 3, elementary: 2, ubuntu: 1, mx: 1 }],
      ["I can fix things with a guide", { ubuntu: 2, fedora: 2, pop: 2, mint: 1, zorin: 1 }],
      ["I like to tinker", { fedora: 1, tumbleweed: 2, endeavour: 2, arch: 1, debian: 1 }],
      ["I build my own setup from scratch", { arch: 3, gentoo: 2, nixos: 2, void: 2 }]]],
    b3: ["The terminal (typing commands)…", [
      ["I would rather never see it", { mint: 3, zorin: 3, elementary: 2, bazzite: 1 }],
      ["Fine if I copy commands from a guide", { ubuntu: 2, pop: 2, fedora: 1, mint: 1, zorin: 1 }],
      ["I use it often", { fedora: 2, debian: 2, tumbleweed: 1, endeavour: 2, arch: 1 }],
      ["It is home", { arch: 3, gentoo: 2, void: 2, nixos: 2 }]]],
    b4: ["What will you mostly do on it?", [
      ["Browsing, email, documents, films", { mint: 2, zorin: 2, elementary: 2, ubuntu: 1, mx: 1 }],
      ["Gaming", { bazzite: 4, pop: 2, fedora: 1, endeavour: 1 }],
      ["Programming", { fedora: 3, pop: 2, ubuntu: 1, nixos: 2, arch: 1 }],
      ["Creative work: photos, video, music", { fedora: 2, ubuntu: 2, pop: 1, tumbleweed: 1 }]]],
    b5: ["How old is your computer?", [
      ["New or powerful", { fedora: 1, pop: 1, bazzite: 1, tumbleweed: 1 }],
      ["A few years old, works fine", { mint: 1, zorin: 1, ubuntu: 1, fedora: 1, debian: 1 }],
      ["Old and slow (4 GB of RAM or less)", { mx: 8, debian: 1, void: 1, mint: 1, fedora: -2, ubuntu: -2, pop: -2, bazzite: -3, elementary: -1, zorin: -1, qubes: -6 }],
      ["Not sure", { mint: 1, zorin: 1, ubuntu: 1 }]]],
    b6: ["Which graphics card do you have?", [
      ["NVIDIA", { pop: 3, bazzite: 2, ubuntu: 1, mint: 1 }],
      ["AMD or Intel", { fedora: 1, bazzite: 1, tumbleweed: 1, arch: 1 }],
      ["No idea", { mint: 1, zorin: 1, ubuntu: 1 }]]],
    b7: ["What should it look like?", [
      ["Like Windows: taskbar and start menu", { zorin: 3, mint: 3, mx: 2 }],
      ["Like macOS: a dock, clean and calm", { elementary: 4, fedora: 1, ubuntu: 1 }],
      ["Modern and minimal", { fedora: 3, ubuntu: 2, pop: 1 }],
      ["Tiling windows, driven by the keyboard", { pop: 2, arch: 2, endeavour: 1, void: 1, nixos: 1 }]]],
    b8: ["How do you feel about updates?", [
      ["As rare as possible, stability above all", { debian: 3, mint: 2, zorin: 1, mx: 1, ubuntu: 1 }],
      ["Regular, with new features once they are tested", { fedora: 3, pop: 1, ubuntu: 1 }],
      ["Always the newest version of everything", { arch: 2, endeavour: 2, tumbleweed: 3, void: 1 }],
      ["Automatic in the background, I do not want to think about it", { bazzite: 3, elementary: 1, zorin: 1 }]]],
    b9: ["How would you like to install apps?", [
      ["An app store with big buttons", { zorin: 2, mint: 2, elementary: 3, ubuntu: 1, pop: 1, bazzite: 1 }],
      ["Flatpak apps are fine", { fedora: 1, bazzite: 2, elementary: 1, mint: 1 }],
      ["A package manager in the terminal", { debian: 2, fedora: 1, arch: 1, tumbleweed: 1 }],
      ["A huge repository, including community packages", { arch: 3, endeavour: 3 }]]],
    b10: ["When you get stuck, where do you look?", [
      ["A big, friendly community with beginner guides", { ubuntu: 3, mint: 2, zorin: 2, pop: 1 }],
      ["A detailed wiki I read myself", { arch: 3, gentoo: 2, endeavour: 1, debian: 1 }],
      ["Official documentation", { fedora: 2, nixos: 1, tumbleweed: 1 }],
      ["Mailing lists, source code, trial and error", { gentoo: 2, void: 2, nixos: 1 }]]],

    /* intermediate */
    i1: ["Who should stand behind your system?", [
      ["A community, no company", { debian: 3, arch: 2, void: 2, gentoo: 2, mint: 1, endeavour: 1 }],
      ["A company is fine, as long as it is open source", { ubuntu: 2, fedora: 2, pop: 2, zorin: 1, tumbleweed: 1 }],
      ["I do not mind", { zorin: 1, mint: 1 }]]],
    i2: ["Snap, Ubuntu's own package format?", [
      ["I want to avoid it", { mint: 2, debian: 1, fedora: 1, pop: 1 }],
      ["I do not mind", { ubuntu: 2, zorin: 1 }]]],
    i3: ["Which desktop environment do you prefer?", [
      ["GNOME", { fedora: 3, ubuntu: 2, debian: 1 }],
      ["KDE Plasma", { tumbleweed: 3, bazzite: 2, endeavour: 2, fedora: 1 }],
      ["Cinnamon or Xfce, the traditional way", { mint: 3, mx: 2 }],
      ["COSMIC or a tiling window manager", { pop: 3, arch: 1, void: 1 }],
      ["I do not know them yet", { zorin: 1, mint: 1 }]]],
    i4: ["Which release model suits you?", [
      ["Fixed releases with years of support (LTS)", { ubuntu: 2, mint: 2, debian: 2, zorin: 2 }],
      ["Fixed, but a fresh release every 6 months", { fedora: 3, nixos: 1 }],
      ["Rolling, but every update tested", { tumbleweed: 3 }],
      ["Pure rolling", { arch: 3, endeavour: 2, void: 2 }]]],
    i5: ["An update breaks something. What do you want?", [
      ["One click back to the working state", { tumbleweed: 3, bazzite: 3, nixos: 3 }],
      ["It should not happen: stay on stable software", { debian: 2, mint: 2 }],
      ["I will fix it myself", { arch: 2, gentoo: 2, void: 2 }]]],
    i6: ["Codecs, drivers and proprietary apps (Steam, Spotify)…", [
      ["Should work right out of the box", { pop: 2, zorin: 2, mint: 2, bazzite: 3, ubuntu: 1 }],
      ["I can add them myself", { fedora: 2, tumbleweed: 1, arch: 1 }],
      ["I avoid non-free software where I can", { debian: 2, gentoo: 1, void: 1 }]]],
    i7: ["How much do you game?", [
      ["Not at all", { mint: 1, debian: 1 }],
      ["Occasionally on Steam", { pop: 1, mint: 1, fedora: 1, zorin: 1 }],
      ["Seriously: controller, handheld, newest drivers", { bazzite: 4, endeavour: 1 }]]],
    i8: ["What kind of development, if any?", [
      ["Containers (Docker, Podman)", { fedora: 2, nixos: 2, tumbleweed: 1, debian: 1 }],
      ["The newest compilers and languages", { arch: 1, fedora: 2, endeavour: 1, void: 1, tumbleweed: 1 }],
      ["Reproducible environments, identical on every machine", { nixos: 4 }],
      ["I do not develop", { mint: 1, zorin: 1 }]]],
    i9: ["Laptop or desktop?", [
      ["Laptop, battery and sleep must just work", { fedora: 2, pop: 2, ubuntu: 2 }],
      ["Mostly a desktop", { endeavour: 1, arch: 1, debian: 1 }]]],
    i10: ["An immutable system: the core is read-only and updates as one piece. Interested?", [
      ["Yes, sounds safe", { bazzite: 3, nixos: 2 }],
      ["No, I want to change anything I like", { arch: 2, gentoo: 2, debian: 1, void: 1 }],
      ["Not sure", { mint: 1, zorin: 1, fedora: 1 }]]],
    i11: ["How much will you customise?", [
      ["Hardly at all, good defaults please", { elementary: 2, fedora: 2, zorin: 1 }],
      ["A little: theme, panel, shortcuts", { mint: 2, tumbleweed: 1, pop: 1 }],
      ["Everything. My desktop is a project", { arch: 3, endeavour: 2, void: 2, gentoo: 1 }]]],
    i12: ["How far does your privacy and security go?", [
      ["Reasonable care", { mint: 1, zorin: 1, ubuntu: 1 }],
      ["High: community-run, no telemetry", { debian: 2, arch: 1, mint: 1, fedora: 1 }],
      ["Extreme: isolate everything from everything", { qubes: 4 }]]],

    /* advanced */
    a1: ["systemd?", [
      ["Fine with me", { fedora: 1, arch: 1, debian: 1, tumbleweed: 1 }],
      ["I would rather go without it", { void: 4, gentoo: 3, arch: -2, endeavour: -2, fedora: -2, ubuntu: -2, tumbleweed: -2, nixos: -2, debian: -1 }],
      ["No opinion", {}]]],
    a2: ["C library?", [
      ["glibc, maximum compatibility", { fedora: 1, debian: 1, arch: 1 }],
      ["musl appeals to me", { void: 3, gentoo: 1, arch: -1 }],
      ["No opinion", {}]]],
    a3: ["Compiling software from source with your own flags…", [
      ["Love it", { gentoo: 4 }],
      ["Only when I have to", { arch: 1, nixos: 1, void: 1 }],
      ["Never, give me binaries", { fedora: 1, debian: 1, tumbleweed: 1 }]]],
    a4: ["How should system configuration work?", [
      ["Edit files in /etc by hand", { arch: 1, debian: 1, void: 1, gentoo: 1 }],
      ["Declare the whole system in one config, rebuild", { nixos: 5 }],
      ["Graphical tools where possible", { tumbleweed: 2, mint: 1, fedora: 1 }]]],
    a5: ["Your ideal installation?", [
      ["A graphical installer, done in 20 minutes", { fedora: 1, tumbleweed: 1, endeavour: 2 }],
      ["By hand from the wiki, partition to bootloader", { arch: 3, gentoo: 3, void: 1 }],
      ["From a config file I can reuse", { nixos: 3 }]]],
    a6: ["File system?", [
      ["Btrfs with automatic snapshots", { tumbleweed: 3, fedora: 1 }],
      ["ext4, classic and boring", { debian: 1, mint: 1, arch: 1 }],
      ["ZFS", { nixos: 1, ubuntu: 1, gentoo: 1 }],
      ["No opinion", {}]]],
    a7: ["Favourite package manager?", [
      ["apt", { debian: 3, mx: 1, ubuntu: 1 }],
      ["dnf", { fedora: 3 }],
      ["pacman", { arch: 3, endeavour: 2 }],
      ["zypper", { tumbleweed: 3 }],
      ["xbps", { void: 3 }],
      ["portage", { gentoo: 3 }],
      ["nix", { nixos: 3 }],
      ["No favourite", {}]]],
    a8: ["Security model you trust most?", [
      ["Isolation in separate virtual machines", { qubes: 5 }],
      ["SELinux enforcing by default", { fedora: 2, tumbleweed: 1 }],
      ["AppArmor", { ubuntu: 1, debian: 1 }],
      ["I harden the system myself", { arch: 1, gentoo: 2, void: 1 }]]],
    a9: ["How much RAM does your main machine have?", [
      ["32 GB or more", { qubes: 2, nixos: 1, gentoo: 1 }],
      ["16 GB", { qubes: 1 }],
      ["8 GB", { qubes: -3 }],
      ["Less", { qubes: -6, mx: 2, void: 1 }]]],
    a10: ["Kernel?", [
      ["The distribution's tested kernel", { fedora: 1, debian: 1, tumbleweed: 1 }],
      ["Always the latest stable", { arch: 2, tumbleweed: 1, endeavour: 1 }],
      ["My own, configured and compiled", { gentoo: 3, void: 1 }]]],
    a11: ["Which philosophy speaks to you most?", [
      ["Keep it simple (KISS)", { arch: 2, void: 3 }],
      ["Free software, no compromises", { debian: 3, gentoo: 1 }],
      ["Reproducibility", { nixos: 4 }],
      ["Upstream first, newest technology", { fedora: 3, tumbleweed: 1 }],
      ["Security above everything", { qubes: 4 }]]],
    a12: ["Risk you accept from updates?", [
      ["None: two years of calm", { debian: 3 }],
      ["Small, with a way back", { fedora: 1, tumbleweed: 2, nixos: 1 }],
      ["I live on the edge", { arch: 2, gentoo: 1, void: 2 }]]],
    a13: ["Servers and homelab too?", [
      ["Debian everywhere", { debian: 3 }],
      ["Declarative machines from one repository", { nixos: 3 }],
      ["Same family on desktop and server (Fedora / RHEL, SUSE)", { fedora: 2, tumbleweed: 1 }],
      ["Desktop only", {}]]],
    a14: ["How much time will you spend setting it up?", [
      ["An hour, then I want to work", { endeavour: 2, fedora: 2, tumbleweed: 1 }],
      ["A weekend", { arch: 3, void: 2, nixos: 1 }],
      ["A week, and I will enjoy every minute", { gentoo: 4, nixos: 2 }]]],
  };

  const LEVELS = [
    { id: "quick", name: "Quick", who: "New to Linux, or just curious.",
      qs: ["b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8", "b9", "b10"] },
    { id: "standard", name: "Standard", who: "You know your way around a computer and want a closer match.",
      qs: ["b1", "b2", "b3", "b4", "b5", "b6", "b7", "b10", "i1", "i2", "i3", "i4", "i5", "i6", "i7", "i8", "i10", "i12"] },
    { id: "deep", name: "Enthusiast", who: "You know what a package manager is and have opinions about it.",
      qs: ["b4", "b5", "b6", "i1", "i3", "i4", "i5", "i8", "i9", "i10", "i11", "i12", "a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "a9", "a10", "a11", "a12", "a13", "a14"] },
  ];

  /* ---------- state ---------- */
  let level = null, idx = 0, answers = [];

  function start(l) { level = l; idx = 0; answers = []; question(); }

  function intro() {
    root.innerHTML = `<div class="qz-levels">${LEVELS.map((l, i) => `
      <button class="qz-level" type="button" data-l="${i}">
        <span class="qz-lv-num">${l.qs.length}</span>
        <span class="qz-lv-q">questions</span>
        <strong>${esc(l.name)}</strong>
        <span class="qz-lv-who">${esc(l.who)}</span>
      </button>`).join("")}</div>`;
    root.querySelectorAll(".qz-level").forEach(b => b.addEventListener("click", () => start(LEVELS[+b.dataset.l])));
  }

  function question() {
    const id = level.qs[idx], [text, opts] = Q[id];
    const n = level.qs.length;
    root.innerHTML = `
      <div class="qz-top">
        <span class="qz-lvname">${esc(level.name)}</span>
        <span class="qz-count">${idx + 1} / ${n}</span>
      </div>
      <div class="qz-bar"><i style="width:${(idx / n) * 100}%"></i></div>
      <fieldset class="qz-q">
        <legend><h3>${esc(text)}</h3></legend>
        <div class="qz-opts">${opts.map(([label], i) => `
          <button type="button" class="qz-opt${answers[idx] === i ? " sel" : ""}" data-i="${i}"><span class="qz-key">${i + 1}</span>${esc(label)}</button>`).join("")}
        </div>
      </fieldset>
      <div class="qz-nav">
        <button class="btn small ghost" type="button" data-act="back">${idx ? "← Back" : "← Levels"}</button>
        <button class="btn small ghost" type="button" data-act="skip">Skip</button>
      </div>`;
    root.querySelectorAll(".qz-opt").forEach(b => b.addEventListener("click", () => answer(+b.dataset.i)));
    root.querySelector('[data-act="back"]').addEventListener("click", back);
    root.querySelector('[data-act="skip"]').addEventListener("click", () => answer(null));
    const firstBtn = root.querySelector(".qz-opt.sel") || root.querySelector(".qz-opt");
    if (document.activeElement && root.contains(document.activeElement) || started) firstBtn.focus({ preventScroll: true });
    started = true;
    keepInView();
  }
  let started = false;

  function keepInView() {
    const head = document.querySelector(".site-header");
    const h = (head ? head.getBoundingClientRect().height : 70) + 16;
    const r = root.getBoundingClientRect();
    if (r.top < h || r.top > innerHeight * 0.5) window.scrollTo({ top: window.scrollY + r.top - h, behavior: "smooth" });
  }

  function answer(i) {
    answers[idx] = i;
    idx++;
    if (idx < level.qs.length) question(); else result();
  }
  function back() { if (idx === 0) { started = false; intro(); keepInView(); return; } idx--; question(); }

  function scores() {
    const sc = {}, max = {};
    Object.keys(D).forEach(k => { sc[k] = 0; max[k] = 0; });
    level.qs.forEach((id, n) => {
      const opts = Q[id][1];
      Object.keys(D).forEach(k => { max[k] += Math.max(0, ...opts.map(o => o[1][k] || 0)); });
      const a = answers[n];
      if (a === null || a === undefined) return;
      Object.entries(opts[a][1]).forEach(([k, v]) => (sc[k] += v));
    });
    // blend: raw points (relative to the leader) and how much of each distro's possible points you hit
    const top = Math.max(1, ...Object.values(sc));
    return Object.keys(D).map(k => {
      const fit = max[k] ? Math.max(0, sc[k] / max[k]) : 0;
      return { k, s: sc[k], v: 0.5 * Math.max(0, sc[k]) / top + 0.5 * fit };
    }).sort((a, b) => b.v - a.v);
  }

  function oldPc() {
    const n = level.qs.indexOf("b5");
    return n >= 0 && answers[n] === 2;
  }

  function card(d, big) {
    return `
      <dl class="qz-facts">
        <div><dt>Based on</dt><dd>${esc(d.base)}</dd></div>
        <div><dt>Desktop</dt><dd>${esc(d.desk)}</dd></div>
        <div><dt>Updates</dt><dd>${esc(d.upd)}</dd></div>
        <div><dt>Best for</dt><dd>${esc(d.good)}</dd></div>
        <div><dt>Watch out</dt><dd>${esc(d.watch)}</dd></div>
      </dl>
      <p class="get"><span class="muted">Get it:</span> <a href="${d.url}" rel="noopener">${esc(d.url.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, ""))}</a></p>`;
  }

  function result() {
    const r = scores();
    const answered = answers.filter(a => a !== null && a !== undefined).length;
    if (!answered || r[0].s <= 0) {
      root.innerHTML = `<p>You skipped everything, so there is nothing to go on. Try again and answer a few.</p>
        <div class="btn-row"><button class="btn small" type="button" data-act="again">Try again</button></div>`;
      root.querySelector('[data-act="again"]').addEventListener("click", () => start(level));
      return;
    }
    const top = r[0], d = D[top.k], top2 = r.slice(1, 3).filter(x => x.s > 0);
    root.innerHTML = `
      <div class="qz-top"><span class="qz-lvname">${esc(level.name)} · result</span><span class="qz-count">${answered} / ${level.qs.length} answered</span></div>
      <div class="qz-bar"><i style="width:100%"></i></div>
      <div class="qz-win">
        <p class="qz-kicker">Your best match</p>
        <h3 class="qz-name">${esc(d.name)}${d.mine ? ' <span class="qz-mine">I use this one</span>' : ""}</h3>
        ${card(d, true)}
      </div>
      ${top2.length ? `<p class="qz-kicker">Also worth a look</p>
      <div class="tools qz-runners">${top2.map(x => `
        <details><summary><span class="cat">Runner-up</span><span class="name">${esc(D[x.k].name)}</span><span class="plat">${esc(D[x.k].base)}</span></summary>
        <div class="body">${card(D[x.k])}</div></details>`).join("")}</div>` : ""}
      ${oldPc() ? `<p class="qz-tip"><strong>Tip for an older computer:</strong> pick a lightweight desktop such as Xfce. Linux Mint and MX Linux both offer an Xfce edition.</p>` : ""}
      <p class="muted qz-try">Next step: try it without installing anything. Write the download to a USB stick with <a href="digital-autonomy.html#t-etcher">balenaEtcher</a> and start your computer from it.</p>
      <div class="btn-row">
        <button class="btn small" type="button" data-act="again">Retake this level</button>
        <button class="btn small ghost" type="button" data-act="levels">Choose another level</button>
      </div>`;
    root.querySelector('[data-act="again"]').addEventListener("click", () => start(level));
    root.querySelector('[data-act="levels"]').addEventListener("click", () => { started = false; intro(); keepInView(); });
    keepInView();
  }

  /* keyboard: 1–8 picks an answer, Backspace goes back */
  document.addEventListener("keydown", e => {
    if (!level || !root.querySelector(".qz-opt") || e.altKey || e.ctrlKey || e.metaKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName)) return;
    const n = parseInt(e.key, 10);
    const opts = root.querySelectorAll(".qz-opt");
    if (n >= 1 && n <= opts.length) { e.preventDefault(); answer(n - 1); }
    else if (e.key === "Backspace") { e.preventDefault(); back(); }
  });

  /* ---------- all distros list ---------- */
  const all = document.getElementById("qz-all");
  if (all) all.innerHTML = Object.values(D).map(d => `
    <details><summary><span class="cat">${esc(d.upd.split(",")[0])}</span><span class="name">${esc(d.name)}${d.mine ? ' <span class="qz-mine">I use this one</span>' : ""}</span><span class="plat">${esc(d.base.split(" (")[0])}</span></summary>
    <div class="body">${card(d)}</div></details>`).join("");

  intro();
})();
