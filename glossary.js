/* Quiet glossary: the first time an abbreviation appears on a page, it gets a faint dotted underline.
   Hover, focus or tap it for a short explanation. Only static text in the main content is touched. */
(function () {
  const G = {
    "AAC": "Advanced Audio Coding: a lossy audio format, used by Apple and YouTube.",
    "AES": "Advanced Encryption Standard: the cipher banks, governments and messengers use. Unbroken.",
    "AI": "Artificial intelligence.",
    "ALAC": "Apple Lossless Audio Codec: Apple's lossless format, like FLAC.",
    "AUR": "Arch User Repository: community-made packages for Arch Linux.",
    "BTC": "Bitcoin's ticker, and its unit. One BTC is 100 million satoshis.",
    "seed": "The recovery words, usually 12 or 24, that bring back a whole wallet. Whoever has them has the coins.",
    "passphrase": "A secret made of several words. In a wallet, it's an optional extra word added to the seed that opens a different, hidden wallet.",
    "xpub": "Extended public key: lets an app see every address and the balance of a wallet, but not spend from it. Still keep it private.",
    "view key": "A Monero key that shows the payments coming into a wallet, but can never spend them.",
    "hardware wallet": "A small device that keeps a wallet's private keys offline and signs payments without ever letting the keys out.",
    "hardwarov\u00e1 pen\u011b\u017eenka": "A small device that keeps a wallet's private keys offline and signs payments without ever letting the keys out.",
    "hardwarovou pen\u011b\u017eenku": "A small device that keeps a wallet's private keys offline and signs payments without ever letting the keys out.",
    "hardwarov\u00e9 pen\u011b\u017eenky": "A small device that keeps a wallet's private keys offline and signs payments without ever letting the keys out.",
    "BOLT12": "A Lightning standard for reusable payment codes (“offers”).",
    "CSS": "Cascading Style Sheets: the language that decides how a web page looks.",
    "CSV": "Comma-separated values: a plain-text table.",
    "DRM": "Digital rights management: locks that limit what you can do with a file you bought.",
    "EFF": "Electronic Frontier Foundation: a non-profit defending digital rights.",
    "EPUB": "The open, standard format for e-books.",
    "EXIF": "Hidden data inside photos: camera, time and often GPS location.",
    "halving": "Every 210,000 blocks, about every four years, the new bitcoin paid out for each block is cut in half. That's why new coins come ever more slowly until they stop at 21 million. Nobody decides it, the code does.",
    "fiat": "Government-issued money, like euros, crowns or dollars. Its value rests on the state's decree (Latin “fiat”: let it be done), not on anything scarce.",
    "FLAC": "Free Lossless Audio Codec: open, lossless audio at full CD quality or better.",
    "GPG": "GnuPG: the free, open-source program that does PGP.",
    "GPL": "GNU General Public License: a free-software licence that keeps software free.",
    "GPS": "Global Positioning System: satellite location, precise to a few metres.",
    "HEIC": "The iPhone's default photo format. Smaller than JPEG, but many apps can't open it.",
    "HTML": "HyperText Markup Language: the structure of every web page.",
    "IP": "Internet Protocol address: the number that identifies your connection to every server you visit.",
    "IPFS": "InterPlanetary File System: files are found by their fingerprint, and anyone can host a copy.",
    "IPTC": "A photo metadata standard used by news agencies: captions, authors, places.",
    "ISO": "A disk image: one file containing a whole installation disc.",
    "JPEG": "The most common photo format. Lossy, but small.",
    "LTS": "Long-term support: a release that gets security updates for years.",
    "MP3": "The classic lossy audio format.",
    "OPML": "A simple file that lists podcast subscriptions, so you can move them between apps.",
    "OS": "Operating system: Windows, macOS, Linux and friends.",
    "PBKDF2": "A way to turn a passphrase into a key slowly, so guessing it costs attackers a lot of time.",
    "PDF": "Portable Document Format.",
    "PGP": "Pretty Good Privacy: encryption and digital signatures for email and files.",
    "PNG": "A lossless image format, good for screenshots.",
    "RAM": "Memory: what your computer uses for everything it is doing right now.",
    "SegWit": "Segregated Witness: a Bitcoin upgrade. Addresses starting with bc1q use it, and fees are lower.",
    "SMS": "Text messages. Login codes sent by SMS can be stolen by taking over your phone number.",
    "USB": "The port, and here mostly the stick you start an operating system from.",
    "UTC": "Coordinated Universal Time: the world's reference clock, with no time zone.",
    "VPN": "Virtual private network: hides your IP address from the sites you visit, and your browsing from your provider.",
    "WAV": "Uncompressed audio. Lossless, but huge.",
    "XML": "A plain-text format for structured data. Office files are mostly XML inside a zip.",
    "XMP": "Adobe's photo metadata format. Can include location and editing history.",
    "XMR": "Monero's ticker: private-by-default digital cash.",
  };
  window.QR_GLOSSARY = G;   // the glossary page lists them all
  const scope = document.querySelectorAll("main .content, main .hero, dialog");
  if (!scope.length) return;
  const SKIP = ".gl-list dt, a, code, pre, kbd, abbr, button, summary, label, select, option, textarea, input, h1, h2, h3, h4, svg, script, style, .tree, .chip, .tag, .eyebrow, .cat, .plat, .qz, .ep-pick, .ep-plan, .ph-list, .seen, .seen-id";
  const re = new RegExp("\\b(" + Object.keys(G).sort((a, b) => b.length - a.length).join("|") + ")\\b", "g");
  let any = false;

  /* Each collapsible block (<details>) counts as its own little page, so a term hidden in a closed
     block does not use up the explanation for the visible text around it. */
  const roots = [];
  scope.forEach(r => { roots.push([r, true]); r.querySelectorAll("details").forEach(d => roots.push([d, false])); });

  roots.forEach(([root, outer]) => {
    const done = new Set();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => {
        if (!n.nodeValue.trim() || n.parentElement.closest(SKIP)) return NodeFilter.FILTER_REJECT;
        const d = n.parentElement.closest("details");
        if (outer ? d && root.contains(d) : d !== root) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const text = node.nodeValue; re.lastIndex = 0;
      let m, last = 0, frag = null;
      while ((m = re.exec(text))) {
        const w = m[1];
        if (done.has(w)) continue;
        // "IP" only when it means an address
        if (w === "IP" && !/^IP address/.test(text.slice(m.index))) continue;
        done.add(w); any = true;
        frag = frag || document.createDocumentFragment();
        frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        const ab = document.createElement("abbr");
        ab.className = "gl"; ab.tabIndex = 0; ab.textContent = w; ab.dataset.gl = G[w];
        frag.appendChild(ab);
        last = m.index + w.length;
      }
      if (frag) { frag.appendChild(document.createTextNode(text.slice(last))); node.parentNode.replaceChild(frag, node); }
    });
  });
  if (!any) return;

  /* one shared tooltip */
  const tip = document.createElement("div");
  tip.className = "gl-tip"; tip.setAttribute("role", "tooltip"); tip.setAttribute("aria-hidden", "true");
  document.body.appendChild(tip);
  let cur = null;
  function show(el) {
    const host = el.closest("dialog") || document.body;          // a modal sits on top of everything: the tip must live inside it
    if (tip.parentNode !== host) host.appendChild(tip);
    cur = el; tip.textContent = el.dataset.gl; tip.classList.add("on"); tip.removeAttribute("aria-hidden");
    const r = el.getBoundingClientRect(), w = Math.min(300, innerWidth - 24);
    tip.style.maxWidth = w + "px";
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = Math.max(12, Math.min(r.left + r.width / 2 - tw / 2, innerWidth - tw - 12));
    let y = r.top - th - 8; if (y < 70) y = r.bottom + 8;
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  function hide() { cur = null; tip.classList.remove("on"); tip.setAttribute("aria-hidden", "true"); }
  document.addEventListener("mouseover", e => { const a = e.target.closest && e.target.closest("abbr.gl"); if (a) show(a); else if (cur && !e.target.closest(".gl-tip")) hide(); });
  document.addEventListener("focusin", e => { if (e.target.matches && e.target.matches("abbr.gl")) show(e.target); });
  document.addEventListener("focusout", e => { if (e.target === cur) hide(); });
  document.addEventListener("click", e => { const a = e.target.closest && e.target.closest("abbr.gl"); if (a) { cur === a ? hide() : show(a); } else hide(); });
  window.addEventListener("scroll", hide, { passive: true });
})();
