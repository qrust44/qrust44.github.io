/* Short lines about me, in six tiers of rarity. Used by the typewriter on the home page,
   by the Collection page and by `fortune` and `lines` in the terminal.
   `weight` is the chance that the next line comes from that tier; the chance of one
   particular line is that weight divided by the number of lines in its tier. */
window.QR_TIERS = [
  /* ordered from the most technical (common) to the most anarchist (mythic) */
  { id: "common", name: "Common", weight: 0.62, lines: [
    "I run Linux. Mostly.",
    "I prefer open source.",
    "I read the source code.",
    "I sync without the cloud.",
    "I own my music. In FLAC.",
    "I collect lossless albums.",
    "I type ytaudio a lot.",
    "I make websites. Small, fast ones.",
    "I like websites that just load.",
    "I build with AI, review by hand.",
    "My tools don't phone home.",
    "I write guides without the jargon.",
    "I'm building this site in public.",
    "I work on digital autonomy.",
    "I talk on Signal.",
    "I post on Nostr.",
    "I keep my data at home.",
    "No cookies here. Not even the banner.",
    "Nobody's tracking you here. I checked.",
    "I mute notifications.",
    "I unsubscribe from everything.",
    "My phone is on silent. Always.",
  ] },
  { id: "uncommon", name: "Uncommon", weight: 0.24, lines: [
    "I read privacy policies. Sometimes.",
    "I leave big tech, one app at a time.",
    "I miss the old internet, so I made some.",
    "My data isn't anyone's product.",
    "I'd rather own than rent.",
    "I hold my own keys.",
    "Tick tock, next block.",
    "Stay humble, stack sats.",
    "I accept Monero. Just saying.",
    "I study political science.",
    "I read anarchy and philosophy.",
    "Copy this site. Really.",
    "No rights reserved.",
    "I think about freedom way too much.",
  ] },
  { id: "rare", name: "Rare", weight: 0.1, lines: [
    "Be your own bank.",
    "BTC > fiat, anytime.",
    "Running bitcoin.",
    "Encrypt everything.",
    "Code is speech.",
    "Copying is not theft.",
    "Ideas are not scarce.",
    "I'm against intellectual property.",
    "I make the case for animal rights.",
    "The end doesn't justify the means.",
  ] },
  { id: "epic", name: "Epic", weight: 0.03, lines: [
    "Privacy is not a crime.",
    "I don't trust. I verify.",
    "Not your keys, not your coins.",
    "Ideas can't be owned.",
    "The cat owns this site. I just type.",
    "Good ideas don't require force.",
    "You can't force anyone to be free.",
    "The best order is the one nobody planned.",
    "Freedom is mostly saying no.",
  ] },
  { id: "legendary", name: "Legendary", weight: 0.0087, lines: [
    "I believe in voluntary order.",
    "Fix the money, fix the world.",
    "No masters, no servers.",
    "Good people disobey bad laws.",
    "Anarchy isn't chaos. It's no rulers.",
    "The state is a poor servant and a cruel master.",
    "Behind every rule is someone who enforces it.",
    "People manage fine without rulers. They always have.",
  ] },
  /* mythic: the first three lines come about once in 2,500; "Peace, love, anarchy." once in 10,000 */
  { id: "mythic", name: "Mythic", weight: 0.0013, w: [4, 4, 4, 1], lines: [
    "Taxation is theft.",
    "Every cat is an anarchist.",
    "Some need a master. The rest are anarchists.",
    "Peace, love, anarchy.",
  ] },
];
/* flat list of everything except the mythic line, kept for older code */
window.QR_LINES = QR_TIERS.filter(t => t.id !== "mythic").flatMap(t => t.lines);
/* chance of one line inside its tier (most tiers: all lines equal) */
const qrShare = (t, i) => t.w ? t.w[i] / t.w.reduce((a, b) => a + b, 0) : 1 / t.lines.length;
window.QR_RARE = "Peace, love, anarchy.";
window.qrTierOf = l => QR_TIERS.find(t => t.lines.includes(l));
/* one in how many lines is this one? */
window.qrOdds = l => { const t = qrTierOf(l); return t ? Math.round(1 / (t.weight * qrShare(t, t.lines.indexOf(l)))) : 0; };
/* draw the next line: pick a tier by weight, then a line from it (never the same line twice in a row) */
window.qrDraw = function (last) {
  for (let i = 0; i < 20; i++) {
    let r = Math.random(), t = QR_TIERS[0];
    for (const tier of QR_TIERS) { if (r < tier.weight) { t = tier; break; } r -= tier.weight; }
    let q = Math.random(), l = t.lines[t.lines.length - 1];
    for (let k = 0; k < t.lines.length; k++) { const p = qrShare(t, k); if (q < p) { l = t.lines[k]; break; } q -= p; }
    if (l !== last) return l;
  }
  return QR_TIERS[0].lines[0];
};
