/* Which Linux? A three-level quiz. Runs entirely in the browser, stores nothing. */
(function () {
  const root = document.getElementById("qz");
  if (!root) return;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  /* ---------- the distributions ----------
     lvl: how much Linux it asks of you (1 easy, 2 some, 3 a lot) */
  const D = {
    zorin: { lvl: 1, name: "Zorin OS", base: "Ubuntu LTS", desk: "Zorin desktop (GNOME-based), with Windows-like layouts", upd: "Fixed releases, long-term support",
      good: "People coming from Windows who want everything to just work.", watch: "Some extra layouts and apps are in the paid Pro edition. Software is older than on Fedora.", url: "https://zorin.com/os/", mine: true },
    mint: { lvl: 1, name: "Linux Mint", base: "Ubuntu LTS (there is also a Debian edition)", desk: "Cinnamon (also Xfce and MATE)", upd: "Fixed releases, long-term support",
      good: "Beginners and anyone who wants a calm, traditional desktop.", watch: "Conservative by design: software lags behind and very new hardware can need extra steps.", url: "https://linuxmint.com/" },
    ubuntu: { lvl: 1, name: "Ubuntu", base: "Debian", desk: "GNOME (Ubuntu's own look)", upd: "Every 6 months, LTS every 2 years with 5 years of support",
      good: "The biggest community and the most guides. Software makers test on it first.", watch: "Run by the company Canonical, and pushes its own Snap packages.", url: "https://ubuntu.com/desktop" },
    kubuntu: { lvl: 1, name: "Kubuntu", base: "Ubuntu", desk: "KDE Plasma", upd: "Follows Ubuntu: every 6 months, LTS every 2 years",
      good: "Ubuntu's huge community with KDE Plasma: a taskbar and start menu like Windows, and a setting for everything.", watch: "Snap packages, like Ubuntu. Plasma has so many options it can feel busy.", url: "https://kubuntu.org/" },
    pop: { lvl: 1, name: "Pop!_OS", base: "Ubuntu LTS", desk: "COSMIC (System76's own, written in Rust, with built-in tiling)", upd: "Follows Ubuntu LTS",
      good: "Gaming, NVIDIA graphics cards (a separate NVIDIA download) and keyboard-driven tiling.", watch: "COSMIC is a young desktop and still has rough edges.", url: "https://system76.com/pop/" },
    elementary: { lvl: 1, name: "elementary OS", base: "Ubuntu LTS", desk: "Pantheon (clean, macOS-like design)", upd: "Fixed releases, based on Ubuntu LTS",
      good: "People coming from a Mac who care about design and simplicity.", watch: "Pay-what-you-want download. Its own AppCenter is small, more apps come via Flatpak.", url: "https://elementary.io/" },
    lite: { lvl: 1, name: "Linux Lite", base: "Ubuntu LTS", desk: "Xfce, set up to feel like Windows", upd: "Fixed releases, follows Ubuntu LTS",
      good: "Giving an old Windows laptop a second life, for someone who has never seen Linux.", watch: "Small team. Light rather than pretty.", url: "https://www.linuxliteos.com/" },
    bazzite: { lvl: 1, name: "Bazzite", base: "Fedora Atomic (Universal Blue, immutable)", desk: "KDE Plasma or GNOME, plus a Steam gaming mode", upd: "Automatic system image updates with rollback",
      good: "Gaming on PC and handhelds: a console-like system that is very hard to break, NVIDIA drivers included.", watch: "Immutable: many guides you find online won't apply. Apps come as Flatpaks or in containers.", url: "https://bazzite.gg/" },
    aurora: { lvl: 1, name: "Aurora", base: "Fedora Atomic (Universal Blue, immutable)", desk: "KDE Plasma", upd: "Automatic image updates in the background, with rollback",
      good: "A KDE desktop that maintains itself: updates happen quietly and a bad one can be undone at boot.", watch: "Immutable: you install apps from Flathub or in containers, not into the system.", url: "https://getaurora.dev/" },
    fedora: { lvl: 2, name: "Fedora Workstation", base: "Independent (sponsored by Red Hat)", desk: "GNOME (a KDE edition is available too)", upd: "A new release about every 6 months",
      good: "Developers and anyone who wants recent, polished software close to the source.", watch: "Some codecs and the NVIDIA driver need the extra RPM Fusion repository.", url: "https://fedoraproject.org/workstation/" },
    silverblue: { lvl: 2, name: "Fedora Silverblue", base: "Fedora Atomic (rpm-ostree)", desk: "GNOME", upd: "Every 6 months, the whole system as one image with rollback",
      good: "Plain Fedora, but unbreakable: the system is read-only, apps are Flatpaks, development happens in Toolbx containers.", watch: "Adding packages to the base (layering) is possible but slower. A different way of working.", url: "https://fedoraproject.org/atomic-desktops/silverblue/" },
    bluefin: { lvl: 2, name: "Bluefin", base: "Fedora Atomic (Universal Blue, immutable)", desk: "GNOME", upd: "Automatic image updates with rollback",
      good: "Developers who want a workstation that never needs fixing: Homebrew, dev containers and good defaults out of the box.", watch: "Opinionated: it decides a lot for you. Immutable, like Silverblue.", url: "https://projectbluefin.io/" },
    nobara: { lvl: 2, name: "Nobara", base: "Fedora", desk: "KDE Plasma (GNOME edition too)", upd: "Follows Fedora, with its own patches",
      good: "Gaming and streaming on Fedora with all the fixes, codecs and drivers already in. Made by GloriousEggroll, the author of Proton-GE.", watch: "A very small team. Not every Fedora guide applies one to one.", url: "https://nobaraproject.org/" },
    debian: { lvl: 2, name: "Debian", base: "Independent (one of the oldest distributions, since 1993)", desk: "Your choice at install: GNOME, KDE, Xfce and more", upd: "A new stable release about every 2 years",
      good: "Rock-solid stability, run entirely by a community of volunteers. The base of Ubuntu, Mint and hundreds more.", watch: "Software is older, and very new hardware may need backports.", url: "https://www.debian.org/" },
    mx: { lvl: 2, name: "MX Linux", base: "Debian stable (systemd optional, sysvinit by default)", desk: "Xfce (also KDE and Fluxbox)", upd: "Fixed releases, follows Debian",
      good: "Older or low-power computers, with handy MX Tools for everyday tasks and snapshots of your own system.", watch: "Not the prettiest out of the box.", url: "https://mxlinux.org/" },
    leap: { lvl: 2, name: "openSUSE Leap", base: "SUSE Linux Enterprise", desk: "KDE Plasma or GNOME", upd: "Fixed releases with long support, enterprise-grade",
      good: "A calm, business-grade system with YaST-style tools, Btrfs snapshots and SELinux.", watch: "Software is older than on Tumbleweed. Smaller community than Ubuntu.", url: "https://get.opensuse.org/leap/" },
    tumbleweed: { lvl: 2, name: "openSUSE Tumbleweed", base: "Independent (sponsored by SUSE)", desk: "KDE Plasma or GNOME", upd: "Rolling, every snapshot automatically tested by openQA",
      good: "The newest software with a safety net: Btrfs snapshots let you roll back a bad update.", watch: "Frequent large updates. Smaller community than Ubuntu or Arch.", url: "https://get.opensuse.org/tumbleweed/" },
    cachyos: { lvl: 2, name: "CachyOS", base: "Arch Linux", desk: "KDE Plasma by default, many others at install", upd: "Rolling",
      good: "Arch made fast and easy: packages built for newer CPUs (x86-64-v3/v4), tuned kernels, a graphical installer, great for gaming.", watch: "Still Arch underneath: you are the administrator. The optimised repositories need a newer CPU.", url: "https://cachyos.org/" },
    endeavour: { lvl: 2, name: "EndeavourOS", base: "Arch Linux", desk: "KDE Plasma by default, others at install", upd: "Rolling",
      good: "Arch with a friendly graphical installer, staying close to plain Arch.", watch: "Same responsibility as Arch: read the news before big updates.", url: "https://endeavouros.com/" },
    garuda: { lvl: 2, name: "Garuda Linux", base: "Arch Linux", desk: "KDE Plasma (the flashy Dr460nized edition) and others", upd: "Rolling",
      good: "Arch with Btrfs snapshots before every update, a gaming edition and a very bold look.", watch: "Heavy and loud by default. Needs decent hardware.", url: "https://garudalinux.org/" },
    manjaro: { lvl: 2, name: "Manjaro", base: "Arch Linux (its own repositories)", desk: "KDE Plasma, GNOME or Xfce", upd: "Rolling, held back about two weeks for testing",
      good: "Arch-like software with graphical tools for kernels and drivers, and fewer surprises.", watch: "The delayed repositories don't always match the AUR. Its reputation took some hits over the years.", url: "https://manjaro.org/" },
    solus: { lvl: 2, name: "Solus", base: "Independent", desk: "Budgie (its own), also Plasma, GNOME and Xfce", upd: "Curated rolling: one tested batch a week",
      good: "An independent desktop system built for home use: rolling, but in calm weekly steps.", watch: "Small repository and small team; has nearly died once and came back.", url: "https://getsol.us/" },
    antix: { lvl: 2, name: "antiX", base: "Debian (systemd-free)", desk: "IceWM and other light window managers", upd: "Fixed releases, follows Debian",
      good: "Truly ancient computers: it runs where almost nothing else does, and boots live from a USB stick.", watch: "Looks old-school and expects you to learn its ways.", url: "https://antixlinux.com/" },
    arch: { lvl: 3, name: "Arch Linux", base: "Independent", desk: "Whatever you install", upd: "Rolling",
      good: "Learning how Linux works and building exactly the system you want. The Arch Wiki and the AUR are legendary.", watch: "Mostly manual install (or the archinstall script). You are the administrator.", url: "https://archlinux.org/" },
    artix: { lvl: 3, name: "Artix Linux", base: "Arch Linux, without systemd", desk: "Whatever you install (live ISOs with Plasma, Xfce and others)", upd: "Rolling",
      good: "Arch with your choice of init: OpenRC, runit, s6 or dinit.", watch: "Some packages assume systemd and need replacements. Smaller community.", url: "https://artixlinux.org/" },
    void: { lvl: 3, name: "Void Linux", base: "Independent (not based on anything)", desk: "Any, on a minimal base", upd: "Rolling",
      good: "Simplicity without systemd (runit), the fast xbps package manager, an optional musl edition.", watch: "Smaller community and fewer packages. Some software expects systemd.", url: "https://voidlinux.org/" },
    devuan: { lvl: 3, name: "Devuan", base: "Debian, forked in 2014 over systemd", desk: "Xfce by default, others at install", upd: "Fixed releases, follows Debian stable",
      good: "Debian as it was before systemd: sysvinit, OpenRC or runit, same apt and packages.", watch: "Lags a little behind Debian. Desktop software increasingly expects systemd parts.", url: "https://www.devuan.org/" },
    alpine: { lvl: 3, name: "Alpine Linux", base: "Independent (musl, BusyBox, OpenRC)", desk: "Any, set up yourself (GNOME, Plasma, Sway…)", upd: "A release every 6 months, or rolling edge",
      good: "Tiny, simple and security-minded. The base of countless containers, and a lean desktop if you set it up.", watch: "musl breaks some binaries made for glibc (Flatpak or a container help). Few guides for desktop use.", url: "https://alpinelinux.org/" },
    gentoo: { lvl: 3, name: "Gentoo", base: "Independent", desk: "Whatever you build", upd: "Rolling, built from source",
      good: "Maximum control: compile everything with your own options (USE flags), choose OpenRC or systemd.", watch: "Installing and compiling takes time, although binary packages now help.", url: "https://www.gentoo.org/" },
    slackware: { lvl: 3, name: "Slackware", base: "Independent (the oldest one still alive, since 1993)", desk: "KDE Plasma or Xfce (full install)", upd: "Rare stable releases, or -current",
      good: "The Unix way, unchanged for decades: plain text config, BSD-style init scripts, no hand-holding.", watch: "The package tools don't resolve dependencies, on purpose. Releases are years apart.", url: "http://www.slackware.com/" },
    nixos: { lvl: 3, name: "NixOS", base: "Independent", desk: "Any (GNOME, KDE and others)", upd: "A release every 6 months, or rolling (unstable)",
      good: "The whole system described in config files: reproducible, and you can boot any previous version.", watch: "Steep learning curve. Works differently from every other distribution.", url: "https://nixos.org/" },
    guix: { lvl: 3, name: "GNU Guix System", base: "Independent (GNU project)", desk: "Any (GNOME, Xfce and others)", upd: "Rolling, every change can be rolled back",
      good: "Declarative like NixOS, configured in Scheme, fully free software, with the GNU Shepherd as init.", watch: "Only free software in the official channel (no proprietary firmware). Smaller than Nix.", url: "https://guix.gnu.org/" },
    trisquel: { lvl: 3, name: "Trisquel", base: "Ubuntu LTS, with everything non-free removed", desk: "MATE", upd: "Fixed releases, follows Ubuntu LTS",
      good: "100 % free software, endorsed by the FSF, with the Linux-libre kernel.", watch: "No proprietary firmware: many Wi-Fi cards and newer GPUs won't work.", url: "https://trisquel.info/" },
    qubes: { lvl: 3, name: "Qubes OS", base: "Xen hypervisor with Fedora and Debian virtual machines", desk: "Xfce, every app in its own colour-coded VM", upd: "Fixed releases",
      good: "Maximum security through isolation: work, banking and browsing each live in a separate VM.", watch: "Needs strong, compatible hardware (16 GB RAM or more) and changes how you work.", url: "https://www.qubes-os.org/" },
    tails: { lvl: 3, name: "Tails", base: "Debian", desk: "GNOME", upd: "A release about every month",
      good: "Running from a USB stick, everything through Tor, and forgetting everything when you shut it down.", watch: "Not an everyday system: it's for moments when anonymity matters.", url: "https://tails.net/" },
  };

  /* who can win at each level: beginners only see beginner-friendly systems */
  const POOL = {
    1: ["zorin", "mint", "ubuntu", "kubuntu", "pop", "elementary", "lite", "bazzite", "aurora", "fedora", "mx"],
    2: Object.keys(D).filter(k => D[k].lvl <= 2).concat(["arch", "nixos", "qubes", "tails"]),
    3: Object.keys(D).filter(k => !["zorin", "elementary", "lite"].includes(k)),   // everything but the three made purely for a first try
  };

  /* ---------- the questions ---------- */
  // Each option: [label, {distro: points}]
  const Q = {
    /* ===== level 1: no jargon at all ===== */
    n1: ["What's on your computer now?", [
      ["Windows", { zorin: 3, mint: 3, kubuntu: 2, lite: 2, bazzite: 1 }],
      ["A Mac", { elementary: 4, ubuntu: 2, fedora: 1, aurora: 1 }],
      ["Mostly I use a phone or tablet", { elementary: 2, mint: 2, zorin: 2, ubuntu: 1 }],
      ["Linux already, I'm just curious", { fedora: 2, aurora: 2, kubuntu: 1, pop: 1 }]]],
    n2: ["What do you mostly do on it?", [
      ["Internet, email, YouTube, documents", { mint: 3, zorin: 3, elementary: 2, ubuntu: 2, lite: 1 }],
      ["Games", { bazzite: 5, pop: 2, kubuntu: 1 }],
      ["School or work: writing, spreadsheets, video calls", { ubuntu: 3, zorin: 2, mint: 2, fedora: 1 }],
      ["Photos, video or music", { fedora: 3, ubuntu: 2, kubuntu: 2, pop: 1 }]]],
    n3: ["How old is the computer?", [
      ["New or quite new", { fedora: 2, bazzite: 1, pop: 1, aurora: 1, kubuntu: 1 }],
      ["A few years, still fine", { mint: 2, zorin: 2, ubuntu: 1, elementary: 1 }],
      ["Old and slow", { lite: 5, mx: 5, mint: 1, fedora: -3, bazzite: -3, aurora: -2, pop: -2, elementary: -2, zorin: -1, ubuntu: -2 }],
      ["No idea", { mint: 1, zorin: 1 }]]],
    n4: ["Which of these should it look like?", [
      ["Like Windows", { zorin: 4, mint: 3, kubuntu: 3, lite: 3 }],
      ["Like a Mac", { elementary: 5, ubuntu: 1, zorin: 1 }],
      ["Something new and modern", { fedora: 3, ubuntu: 2, pop: 2, aurora: 1 }],
      ["I don't care, as long as it works", { mint: 2, ubuntu: 2, aurora: 1 }]]],
    n5: ["If something breaks, what do you do?", [
      ["Call someone who knows computers", { mint: 3, zorin: 3, aurora: 2, bazzite: 2, elementary: 1 }],
      ["Search the internet and follow a guide", { ubuntu: 3, kubuntu: 2, pop: 2, mint: 1 }],
      ["Try things until it works", { fedora: 3, pop: 1, mx: 1 }]]],
    n6: ["Updates should…", [
      ["happen by themselves, I never want to think about it", { aurora: 4, bazzite: 3, elementary: 1, zorin: 1 }],
      ["ask me first, and rarely", { mint: 3, zorin: 2, lite: 2, mx: 1 }],
      ["bring new stuff often", { fedora: 3, pop: 1, kubuntu: 1 }]]],
    n7: ["Is it a gaming PC with an NVIDIA graphics card? (look for a green NVIDIA sticker)", [
      ["Yes", { bazzite: 3, pop: 3, kubuntu: 1, mint: 1, fedora: -1 }],
      ["No", { fedora: 1, aurora: 1 }],
      ["I have no idea", { mint: 1, zorin: 1, ubuntu: 1 }]]],
    n8: ["How much do you want to learn about Linux?", [
      ["Nothing, I just want a computer", { zorin: 3, mint: 3, aurora: 2, bazzite: 2, elementary: 2 }],
      ["A bit, as I go", { ubuntu: 2, kubuntu: 2, pop: 2, mint: 1 }],
      ["A lot, it sounds fun", { fedora: 3, mx: 1, pop: 1 }]]],

    /* ===== level 2: the words get explained ===== */
    m1: ["What will you mostly do on it?", [
      ["Everyday things: browser, office, films", { mint: 2, zorin: 2, debian: 1, leap: 1, solus: 2, aurora: 1 }],
      ["Gaming", { bazzite: 3, cachyos: 3, nobara: 3, garuda: 2, pop: 1 }],
      ["Programming", { fedora: 3, bluefin: 3, silverblue: 2, nixos: 2, tumbleweed: 1, arch: 1 }],
      ["Creative work: photos, video, music", { fedora: 2, nobara: 2, ubuntu: 1, tumbleweed: 1, kubuntu: 1 }],
      ["Privacy above all", { tails: 3, qubes: 3, debian: 2, mint: 1 }]]],
    m2: ["Desktop environment (how the whole screen looks and behaves)?", [
      ["GNOME: clean, a dock, gestures", { fedora: 3, silverblue: 3, bluefin: 3, ubuntu: 2, debian: 1 }],
      ["KDE Plasma: a taskbar and a setting for everything", { kubuntu: 3, aurora: 3, tumbleweed: 2, cachyos: 2, endeavour: 2, garuda: 2, nobara: 2, leap: 1 }],
      ["Cinnamon, Xfce or MATE: the traditional way", { mint: 3, mx: 3, lite: 1, antix: 1 }],
      ["COSMIC or a tiling window manager", { pop: 3, arch: 2, cachyos: 1, nixos: 1 }],
      ["Budgie", { solus: 4 }],
      ["Pantheon: calm, like a Mac", { elementary: 5 }]]],
    m3: ["Release model: fixed versions every so often, or 'rolling' (small updates all the time)?", [
      ["Fixed, with years of support (LTS)", { ubuntu: 2, mint: 2, debian: 3, zorin: 2, leap: 3, mx: 1 }],
      ["Fixed, a fresh version every 6 months", { fedora: 3, silverblue: 2, ubuntu: 1 }],
      ["Rolling, but tested before it reaches me", { tumbleweed: 3, manjaro: 2, solus: 3 }],
      ["Rolling, straight from the source", { arch: 3, endeavour: 2, cachyos: 2, garuda: 2 }]]],
    m4: ["'Immutable' systems keep the core read-only and update it as one image you can roll back. Interested?", [
      ["Yes, that sounds unbreakable", { silverblue: 3, bluefin: 3, aurora: 3, bazzite: 3 }],
      ["No, I want to change anything I like", { arch: 2, endeavour: 2, debian: 1, cachyos: 1, tumbleweed: 1 }],
      ["Not sure", { fedora: 1, mint: 1 }]]],
    m5: ["An update breaks something. What do you want?", [
      ["Choose the old version at boot and carry on", { tumbleweed: 3, garuda: 3, silverblue: 2, bluefin: 2, aurora: 2, bazzite: 2, nixos: 2, leap: 1 }],
      ["It shouldn't happen: give me old, proven software", { debian: 3, mint: 2, leap: 2, mx: 1 }],
      ["I'll read the forum and fix it", { arch: 2, endeavour: 2, cachyos: 1, manjaro: 1 }]]],
    m6: ["Flatpak and Snap are app formats that work on any distro. Snap is Ubuntu's own…", [
      ["Snap is fine", { ubuntu: 3, kubuntu: 2 }],
      ["Flatpak yes, Snap no", { mint: 2, fedora: 2, pop: 1, aurora: 1, bluefin: 1, silverblue: 1, debian: 1 }],
      ["Neither, I want normal system packages", { arch: 2, debian: 1, tumbleweed: 1, cachyos: 1, solus: 1 }]]],
    m7: ["The AUR: a huge community repository where almost any app exists (but anyone can upload)…", [
      ["Yes please", { arch: 2, endeavour: 3, cachyos: 3, garuda: 2, manjaro: 1 }],
      ["Sounds risky", { debian: 1, fedora: 1, leap: 1, silverblue: 1 }],
      ["Never heard of it, don't need it", { mint: 1, zorin: 1, ubuntu: 1 }]]],
    m8: ["Who should stand behind it?", [
      ["A community, no company", { debian: 3, arch: 2, mint: 1, endeavour: 1, solus: 1, mx: 1, antix: 1 }],
      ["A company is fine if it's open source", { ubuntu: 2, fedora: 2, pop: 2, leap: 2, tumbleweed: 1 }],
      ["A small group of enthusiasts is fine", { cachyos: 2, nobara: 2, garuda: 1, bazzite: 1, aurora: 1, bluefin: 1 }]]],
    m9: ["Codecs, drivers, Steam and Spotify…", [
      ["Already in, from day one", { nobara: 3, bazzite: 3, pop: 2, zorin: 2, mint: 2, cachyos: 2, garuda: 1 }],
      ["I can add them myself", { fedora: 2, tumbleweed: 1, arch: 1, debian: 1 }],
      ["I avoid non-free software", { debian: 2, tails: 1 }]]],
    m10: ["How old is the computer?", [
      ["New or powerful", { cachyos: 1, fedora: 1, bazzite: 1, garuda: 1, qubes: 1 }],
      ["Average", { mint: 1, debian: 1, ubuntu: 1, tumbleweed: 1 }],
      ["Old, 4 GB of RAM or less", { mx: 5, antix: 4, lite: 5, debian: 1, garuda: -3, qubes: -6, bazzite: -2, aurora: -2, bluefin: -2, silverblue: -1 }],
      ["Truly ancient (a 32-bit or 1–2 GB machine)", { antix: 8, mx: 2, garuda: -5, qubes: -8, cachyos: -4, bazzite: -4, aurora: -4, bluefin: -4, silverblue: -4, fedora: -3, ubuntu: -3, kubuntu: -3 }]]],
    m11: ["Graphics card?", [
      ["NVIDIA", { bazzite: 2, pop: 2, nobara: 2, cachyos: 2, kubuntu: 1, fedora: -1, silverblue: -1 }],
      ["AMD or Intel", { fedora: 1, tumbleweed: 1, arch: 1, silverblue: 1, cachyos: 1 }],
      ["Don't know", { mint: 1, ubuntu: 1 }]]],
    m12: ["How far does your privacy go?", [
      ["Normal care, no telemetry", { mint: 1, debian: 1, fedora: 1 }],
      ["Anonymous when it matters: Tor, leave no traces", { tails: 4, debian: 1 }],
      ["Isolate everything from everything", { qubes: 5 }]]],
    m13: ["Containers and reproducible setups for development?", [
      ["Toolbx / Distrobox containers on a stable base", { silverblue: 3, bluefin: 3, aurora: 2 }],
      ["The whole system described in one file", { nixos: 5 }],
      ["Docker on a normal system is enough", { fedora: 1, debian: 1, ubuntu: 1, tumbleweed: 1 }],
      ["I don't develop", { mint: 1, zorin: 1 }]]],
    m14: ["When you're stuck, where do you look?", [
      ["A big, friendly forum", { ubuntu: 2, mint: 2, manjaro: 1, endeavour: 2 }],
      ["A detailed wiki I read myself", { arch: 3, endeavour: 1, cachyos: 1 }],
      ["Official documentation", { fedora: 2, leap: 1, tumbleweed: 1, nixos: 1, silverblue: 1 }],
      ["Discord or Matrix chat", { cachyos: 2, garuda: 2, nobara: 2, bazzite: 2 }]]],

    /* ===== level 3: for connoisseurs ===== */
    x1: ["PID 1?", [
      ["systemd, it won", { arch: 1, fedora: 1, nixos: 1, tumbleweed: 1, debian: 1, cachyos: 1, ubuntu: 1, kubuntu: 1, pop: 1 }],
      ["runit", { void: 4, artix: 2, devuan: 1, antix: 1 }],
      ["OpenRC", { gentoo: 3, alpine: 3, artix: 2, devuan: 1 }],
      ["s6 or dinit", { artix: 4, gentoo: 1 }],
      ["sysvinit, or BSD-style rc scripts", { slackware: 4, devuan: 3, antix: 3, mx: 3 }],
      ["GNU Shepherd", { guix: 5 }]]],
    x2: ["libc?", [
      ["glibc, I want things to run", { arch: 1, fedora: 1, debian: 1 }],
      ["musl, small and correct", { alpine: 4, void: 3, gentoo: 1 }],
      ["Don't care", {}]]],
    x3: ["Your ideal package manager?", [
      ["apt", { debian: 3, devuan: 2, ubuntu: 2, mint: 2, kubuntu: 1, pop: 1, mx: 1, antix: 1 }],
      ["dnf / rpm-ostree", { fedora: 3, silverblue: 2, bluefin: 1 }],
      ["pacman (+ an AUR helper)", { arch: 3, endeavour: 2, cachyos: 2, artix: 2 }],
      ["zypper", { tumbleweed: 3, leap: 2 }],
      ["xbps", { void: 4 }],
      ["eopkg", { solus: 5 }],
      ["apk", { alpine: 4 }],
      ["portage / emerge", { gentoo: 4 }],
      ["nix or guix", { nixos: 3, guix: 3 }],
      ["installpkg, and I resolve dependencies myself", { slackware: 5 }]]],
    x4: ["How should system configuration work?", [
      ["Edit files in /etc by hand", { arch: 1, debian: 1, void: 1, gentoo: 1, slackware: 2, alpine: 1 }],
      ["Declared in Nix, rebuilt with one command", { nixos: 5 }],
      ["Declared in Scheme, because Lisp", { guix: 5 }],
      ["A container image (bootc / ostree) that I build and rebase onto", { bluefin: 3, aurora: 2, silverblue: 2, bazzite: 1 }]]],
    x5: ["Compiling from source…", [
      ["Love it: my USE flags, my -march", { gentoo: 5 }],
      ["Only from the AUR or xbps-src when I must", { arch: 1, void: 2, artix: 1 }],
      ["Prebuilt, but for my CPU (x86-64-v3, v4)", { cachyos: 4 }],
      ["Never", { fedora: 1, debian: 1, tumbleweed: 1, ubuntu: 1, mint: 1, aurora: 1, bazzite: 1 }]]],
    x6: ["Kernel?", [
      ["The distro's own, tested", { debian: 1, fedora: 1, leap: 1, tumbleweed: 1, ubuntu: 1, mint: 1 }],
      ["Latest stable, the day it lands", { arch: 2, tumbleweed: 1, void: 1 }],
      ["A tuned one: BORE, sched-ext, LTO", { cachyos: 4, garuda: 2, nobara: 3, bazzite: 2 }],
      ["My own, configured by hand", { gentoo: 3, slackware: 1, void: 1 }],
      ["Linux-libre: no blobs, ever", { trisquel: 4, guix: 3 }]]],
    x7: ["Proprietary firmware and blobs?", [
      ["Whatever makes my hardware work", { arch: 1, fedora: 1, cachyos: 1, debian: 1 }],
      ["Only free software, I'll pick hardware accordingly", { trisquel: 4, guix: 4, debian: 1 }],
      ["Minimal, but I'm pragmatic", { debian: 2, gentoo: 1, void: 1, alpine: 1 }]]],
    x8: ["File system and rollback?", [
      ["Btrfs with snapper, snapshot before every update", { tumbleweed: 3, garuda: 2, leap: 2, cachyos: 1 }],
      ["ZFS", { nixos: 2, gentoo: 1, void: 1 }],
      ["ext4, I back up properly", { debian: 1, slackware: 2, alpine: 1, arch: 1 }],
      ["Rollback comes from generations, not the file system", { nixos: 3, guix: 3, silverblue: 2, bluefin: 1 }]]],
    x9: ["Security model you trust most?", [
      ["Compartments in separate VMs (Xen)", { qubes: 6 }],
      ["Amnesia: boot, use Tor, forget", { tails: 6 }],
      ["SELinux enforcing", { fedora: 2, silverblue: 1, leap: 2 }],
      ["A small attack surface", { alpine: 3, void: 1, gentoo: 1 }],
      ["AppArmor and common sense", { debian: 1, tumbleweed: 1, arch: 1 }]]],
    x10: ["On the desktop you run…", [
      ["A Wayland compositor: Hyprland, Sway, niri", { arch: 2, cachyos: 1, nixos: 2, void: 1, alpine: 1, gentoo: 1 }],
      ["Plasma or GNOME, configured to death", { tumbleweed: 2, kubuntu: 2, fedora: 1, endeavour: 1, aurora: 1, bluefin: 1, ubuntu: 1 }],
      ["COSMIC: tiling built in, written in Rust", { pop: 5, fedora: 1 }],
      ["dwm, patched and recompiled", { gentoo: 2, void: 2, arch: 1, artix: 2, slackware: 1 }],
      ["Whatever the image ships", { bluefin: 2, aurora: 2, bazzite: 2, silverblue: 1 }]]],
    x11: ["Which of these is the right reaction to a broken update?", [
      ["sudo nixos-rebuild switch --rollback", { nixos: 5 }],
      ["Boot the previous ostree deployment", { silverblue: 3, bluefin: 3, aurora: 3 }],
      ["snapper rollback and reboot", { tumbleweed: 4, leap: 2 }],
      ["Read archlinux.org/news first, next time", { arch: 3, endeavour: 1, artix: 1 }],
      ["Never happens on stable", { debian: 3, devuan: 2, mint: 2, ubuntu: 1, slackware: 1 }]]],
    x12: ["Pick the phrase you'd put on a sticker", [
      ["I use Arch, btw", { arch: 4, endeavour: 1, artix: 1 }],
      ["The universal operating system", { debian: 4 }],
      ["It's not a bug, it's a USE flag", { gentoo: 4 }],
      ["It works on my machine. And on yours, bit for bit", { nixos: 3, guix: 3 }],
      ["Freedom, not just open source", { trisquel: 3, guix: 2, debian: 1 }],
      ["No systemd, no problem", { void: 2, artix: 2, devuan: 3, alpine: 1, antix: 1 }]]],
    x13: ["Your ideal installation?", [
      ["A graphical installer, done in 20 minutes", { cachyos: 2, endeavour: 2, fedora: 1, tumbleweed: 1 }],
      ["By hand, partition to bootloader", { arch: 3, gentoo: 3, void: 2, artix: 2, slackware: 2, alpine: 2 }],
      ["From a config file I can reuse anywhere", { nixos: 4, guix: 4 }],
      ["No installation: it lives on a USB stick", { tails: 5, antix: 1 }]]],
    x14: ["Release cadence that feels right?", [
      ["Every two years, and I like it that way", { debian: 3, devuan: 2, ubuntu: 2, mint: 1, pop: 1, leap: 1 }],
      ["Whenever the maintainer thinks it's ready, even if that's years", { slackware: 5 }],
      ["Every six months", { fedora: 2, nixos: 2, alpine: 2, kubuntu: 1 }],
      ["Rolling, but in tested weekly or fortnightly batches", { solus: 4, manjaro: 4, tumbleweed: 1 }],
      ["Constantly", { arch: 2, void: 2, gentoo: 2, tumbleweed: 2, cachyos: 1, guix: 1 }]]],
    x15: ["Servers and the homelab?", [
      ["Debian everywhere", { debian: 3, devuan: 1 }],
      ["Alpine in every container", { alpine: 4 }],
      ["Declarative machines from one git repository", { nixos: 4, guix: 2 }],
      ["Same family as the desktop: Fedora / RHEL, SUSE", { fedora: 2, leap: 2, tumbleweed: 1 }],
      ["Desktop only", {}]]],
    x16: ["How much RAM is in your main machine?", [
      ["32 GB or more", { qubes: 2, gentoo: 1, nixos: 1 }],
      ["16 GB", { qubes: 1 }],
      ["8 GB", { qubes: -4 }],
      ["Less", { qubes: -8, alpine: 2, void: 1, antix: 2 }]]],
  };

  const LEVELS = [
    { id: "new", n: 1, name: "Beginner", who: "Never used Linux. No technical words, I promise.",
      qs: ["n1", "n2", "n3", "n4", "n5", "n6", "n7", "n8"] },
    { id: "standard", n: 2, name: "Getting serious", who: "You know your computer well. The Linux words get a short explanation.",
      qs: ["m1", "m2", "m3", "m4", "m5", "m6", "m7", "m8", "m9", "m10", "m11", "m12", "m13", "m14"] },
    { id: "deep", n: 3, name: "Connoisseur", who: "You have an opinion on PID 1, libc and the AUR. Every serious distro is in play.",
      qs: ["x1", "x2", "x3", "x4", "x5", "x6", "x7", "x8", "x9", "x10", "x11", "x12", "x13", "x14", "x15", "x16"] },
  ];

  /* ---------- state ---------- */
  let level = null, idx = 0, answers = [];

  function start(l) { level = l; idx = 0; answers = []; question(); }

  function intro() {
    root.innerHTML = `<div class="qz-levels">${LEVELS.map((l, i) => `
      <button class="qz-level" type="button" data-l="${i}">
        <span class="qz-lv-num">${l.qs.length}</span>
        <span class="qz-lv-q">questions · from ${POOL[l.n].length} distros</span>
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
    const pool = POOL[level.n];
    pool.forEach(k => { sc[k] = 0; max[k] = 0; });
    level.qs.forEach((id, n) => {
      const opts = Q[id][1];
      pool.forEach(k => { max[k] += Math.max(0, ...opts.map(o => o[1][k] || 0)); });
      const a = answers[n];
      if (a === null || a === undefined) return;
      Object.entries(opts[a][1]).forEach(([k, v]) => { if (k in sc) sc[k] += v; });
    });
    // blend: raw points (relative to the leader) and how much of each distro's possible points you hit
    const top = Math.max(1, ...Object.values(sc));
    return pool.map(k => {
      const fit = max[k] ? Math.max(0, sc[k] / max[k]) : 0;
      return { k, s: sc[k], v: 0.5 * Math.max(0, sc[k]) / top + 0.5 * fit };
    }).sort((a, b) => b.v - a.v);
  }

  function oldPc() {
    const n1 = level.qs.indexOf("n3"), n2 = level.qs.indexOf("m10");
    return (n1 >= 0 && answers[n1] === 2) || (n2 >= 0 && answers[n2] >= 2);
  }

  function card(d, big) {
    return `
      <dl class="qz-facts">
        <div><dt>Based on</dt><dd>${esc(d.base)}</dd></div>
        <div><dt>Difficulty</dt><dd>${["", "Easy: fine for beginners", "Some Linux knowledge helps", "For people who know what they're doing"][d.lvl]}</dd></div>
        <div><dt>Desktop</dt><dd>${esc(d.desk)}</dd></div>
        <div><dt>Updates</dt><dd>${esc(d.upd)}</dd></div>
        <div><dt>Best for</dt><dd>${esc(d.good)}</dd></div>
        <div><dt>Watch out</dt><dd>${esc(d.watch)}</dd></div>
      </dl>
      <p class="get"><span class="muted">Get it:</span> <a href="${d.url}" rel="noopener">${esc(d.url.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, ""))}</a></p>`;
  }

  function result() {
    // achievements: one level, then all three (kept in this browser)
    try { const done = JSON.parse(localStorage.getItem("qr:quizlv") || "[]"); if (!done.includes(level.n)) { done.push(level.n); localStorage.setItem("qr:quizlv", JSON.stringify(done)); }
      if (window.qrAch) { qrAch.unlock("quiz"); if (done.length >= 3) qrAch.unlock("quiz3"); } } catch (e) {}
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
