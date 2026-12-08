/* Hráz – sdílená logika (stav, stupně ochrany, odměny, bobr a hráz). Načítá ji pozadí i všechny stránky. */
/* eslint-disable no-unused-vars */
var api = globalThis.browser ?? globalThis.chrome;

var APP = {
  NAME: 'Hráz',
  // Sem si dej odkaz na dobrovolný příspěvek (Ko-fi, Buy Me a Coffee…).
  DONATE_URL: '',
  DAY_NAMES: ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'],
  RESIST_STARS: 3,      // klády za to, že stránku zavřeš
  RESIST_DAILY_CAP: 10, // za kolik odolání denně se klády dávají
};

/* ---------- stupně ochrany (od nejmírnějšího) ---------- */
var LEVELS_PROTECT = [
  { id: 'nudge', rank: 1, name: 'Připomenutí', short: 'Jen se zeptá, jestli tam opravdu chceš.', feature: 'friction' },
  { id: 'pause', rank: 2, name: 'Nádech', short: 'Nejdřív pár vteřin dýcháš. S každým dalším otevřením déle.', feature: 'friction' },
  { id: 'limit', rank: 3, name: 'Denní limit', short: 'Pustí tě jen na určitý čas denně, pak do půlnoci zavřeno.', feature: 'limits' },
  { id: 'block', rank: 4, name: 'Blok', short: 'Web je zavřený úplně.', feature: 'block' },
];
var LEVEL_RANK = { off: 0, nudge: 1, pause: 2, limit: 3, block: 4 };
function levelMeta(id) { return LEVELS_PROTECT.find((l) => l.id === id) || LEVELS_PROTECT[0]; }

/* ---------- funkce, které si uživatel vybere v průvodci ---------- */
var FEATURES = [
  { id: 'friction', name: 'Zpomalit mě', desc: 'Než otevřeš rozptylující web, zastaví tě a zeptá se. Pak se rozhodneš.' },
  { id: 'limits', name: 'Denní limity', desc: 'Třeba 30 minut YouTube denně. Pak je zavřeno.' },
  { id: 'block', name: 'Úplné blokování', desc: 'Některé weby prostě zavřít a hotovo.' },
  { id: 'focus', name: 'Soustředění na čas', desc: 'Spustíš časovač a všechno rozptylující se zavře.' },
  { id: 'schedules', name: 'Plány', desc: 'Automaticky blokovat třeba ve škole nebo v práci.' },
  { id: 'rewards', name: 'Stavba hráze', desc: 'Za soustředění a odolání dostáváš klády. Bobr z nich staví hráz.' },
];

var SITE_CATALOG = [
  { cat: 'Sociální sítě', emoji: '💬', sites: ['instagram.com', 'tiktok.com', 'facebook.com', 'x.com', 'reddit.com', 'snapchat.com', 'threads.net', 'pinterest.com'] },
  { cat: 'Videa a streamy', emoji: '📺', sites: ['youtube.com', 'netflix.com', 'twitch.tv', 'kick.com', 'voyo.cz'] },
  { cat: 'Zprávy', emoji: '📰', sites: ['novinky.cz', 'idnes.cz', 'seznamzpravy.cz', 'aktualne.cz', 'blesk.cz'] },
  { cat: 'Nakupování', emoji: '🛒', sites: ['alza.cz', 'temu.com', 'aliexpress.com', 'vinted.cz', 'shein.com'] },
];

var DEFAULT_CONFIG = {
  onboarded: false,
  features: { friction: true, limits: true, block: true, focus: true, schedules: false, rewards: true },
  groups: [],
  schedules: [],
  settings: { breakMinutes: 5, breaksPerSession: 2, dailyGoal: 120, breathBase: 5, breathStep: 3, breathMax: 30 },
};
var DEFAULT_STATS = { days: {}, stars: 0, sessionsDone: 0, longest: 0 };

function newGroup(name, emoji, domains, level = 'pause') {
  return { id: uid(), name, emoji, domains, level, limitMin: 30, limitOpens: 0 };
}

/* ---------- úložiště ---------- */
async function loadAll() {
  const s = await api.storage.local.get(['config', 'session', 'stats', 'breakUntil', 'passes']);
  const config = Object.assign({}, structuredClone(DEFAULT_CONFIG), s.config || {});
  config.settings = Object.assign({}, DEFAULT_CONFIG.settings, config.settings || {});
  config.features = Object.assign({}, DEFAULT_CONFIG.features, config.features || {});
  return {
    config,
    session: s.session || null,
    stats: Object.assign({}, structuredClone(DEFAULT_STATS), s.stats || {}),
    breakUntil: s.breakUntil || 0,
    passes: s.passes || {},
  };
}
function saveConfig(config) { return api.storage.local.set({ config }); }
function saveStats(stats) { return api.storage.local.set({ stats }); }

function uid() { return Math.random().toString(36).slice(2, 10); }
function dayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function today(stats, key = dayKey()) {
  const d = stats.days[key] || (stats.days[key] = {});
  for (const k of ['focus', 'distract', 'blocked', 'sessions', 'resisted', 'opened', 'rewarded']) d[k] ??= 0;
  d.usage ??= {};  // minuty podle seznamu
  d.opens ??= {};  // otevření podle seznamu
  return d;
}

/* ---------- domény ---------- */
function cleanDomain(input) {
  let d = String(input || '').trim().toLowerCase();
  if (!d) return '';
  d = d.replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').split(/[/?#:]/)[0];
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d) ? d : '';
}
function hostOf(url) {
  try { const u = new URL(url); return /^https?:$/.test(u.protocol) ? u.hostname.replace(/^www\./, '') : ''; } catch { return ''; }
}
function hostMatches(host, domain) { return host === domain || host.endsWith('.' + domain); }

/* ---------- časové plány ---------- */
function parseHM(s) { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); }
function scheduleActive(sch, now = new Date()) {
  if (!sch.enabled) return false;
  const start = parseHM(sch.start), end = parseHM(sch.end), cur = now.getHours() * 60 + now.getMinutes();
  const day = now.getDay(), yesterday = (day + 6) % 7;
  if (start === end) return sch.days.includes(day);
  if (start < end) return sch.days.includes(day) && cur >= start && cur < end;
  return (sch.days.includes(day) && cur >= start) || (sch.days.includes(yesterday) && cur < end);
}

/** Co je teď „zesílené“ na blok (soustředění, plány). */
function computeFocus(state, now = Date.now()) {
  const { config, session } = state;
  const sources = [];
  if (session && now < session.end) sources.push({ kind: 'session', name: 'Soustředění', groupIds: session.groupIds, deep: session.deep, end: session.end });
  if (config.features.schedules) {
    for (const sch of config.schedules) if (scheduleActive(sch, new Date(now))) sources.push({ kind: 'schedule', name: sch.name, groupIds: sch.groupIds, deep: sch.deep });
  }
  const groupIds = new Set();
  let deep = false;
  for (const s of sources) { s.groupIds.forEach((g) => groupIds.add(g)); if (s.deep) deep = true; }
  const paused = !deep && state.breakUntil > now;
  return { active: sources.length > 0, paused, deep, sources, groupIds };
}

/** Efektivní stupeň seznamu právě teď. */
function groupLevel(state, g, focus, now = Date.now()) {
  if (focus.active && !focus.paused && focus.groupIds.has(g.id)) return { level: 'block', reason: 'focus' };
  if (g.level === 'limit') {
    const t = state.stats.days[dayKey()] || {};
    const used = t.usage?.[g.id] || 0, opens = t.opens?.[g.id] || 0;
    if (used >= g.limitMin || (g.limitOpens > 0 && opens >= g.limitOpens)) return { level: 'block', reason: 'limit' };
  }
  return { level: g.level, reason: g.level === 'block' ? 'rule' : 'friction' };
}

/** Jak se má zachovat konkrétní web. null = volně. */
function siteStatus(state, host, now = Date.now()) {
  if (!host) return null;
  const focus = computeFocus(state, now);
  let best = null;
  for (const g of state.config.groups) {
    const domain = g.domains.find((d) => hostMatches(host, d));
    if (!domain) continue;
    const eff = groupLevel(state, g, focus, now);
    if (!best || LEVEL_RANK[eff.level] > LEVEL_RANK[best.level]) best = { ...eff, group: g, domain };
  }
  if (!best || best.level === 'off') return null;
  best.passUntil = state.passes[best.domain] || 0;
  best.passed = best.level !== 'block' && best.passUntil > now;
  best.focus = focus;
  return best;
}

/** Domény, které se teď mají přesměrovat na bránu Hráze. */
function interceptDomains(state, now = Date.now()) {
  const focus = computeFocus(state, now);
  const out = new Set();
  for (const g of state.config.groups) {
    const eff = groupLevel(state, g, focus, now);
    if (eff.level === 'off') continue;
    for (const d of g.domains) {
      if (eff.level !== 'block' && (state.passes[d] || 0) > now) continue;
      out.add(d);
    }
  }
  // doména s volnou propustkou, ale zároveň v blokovaném seznamu, zůstává blokovaná
  return [...out];
}

/** Stupně, které uživatel používá (podle zvolených funkcí). */
function availableLevels(features, current) {
  return LEVELS_PROTECT.filter((l) => features[l.feature] || l.id === current);
}
function levelPickerHtml(key, current, features) {
  const lv = availableLevels(features, current);
  if (!lv.length) return '<p class="small faint">Blokuje se jen během soustředění.</p>';
  return `<div class="levels n${lv.length}" data-picker="${key}">${lv.map((l) =>
    `<div class="lvl b${l.rank} ${l.id === current ? 'on' : ''}" data-level="${l.id}" title="${escapeHtml(l.short)}">${meterHtml(l.rank)}<div class="nm">${l.name}</div></div>`).join('')}</div>`;
}
function meterHtml(rank) {
  return `<div class="meter">${[1, 2, 3, 4].map((i) => `<i class="${i <= rank ? 'f' : ''}"></i>`).join('')}</div>`;
}
function defaultLevel(features) {
  return features.friction ? 'pause' : features.limits ? 'limit' : features.block ? 'block' : 'off';
}

function breathSeconds(state, group) {
  const st = state.config.settings;
  const opens = today(state.stats).opens[group.id] || 0;
  return Math.min(st.breathMax, st.breathBase + st.breathStep * opens);
}

/* ---------- odměny: klády, stavba hráze, sbírka dřev ---------- */
var LEVELS = [
  { at: 0, name: 'Klacík' }, { at: 60, name: 'Hromádka' }, { at: 240, name: 'Val' }, { at: 600, name: 'Hráz' },
  { at: 1200, name: 'Jez' }, { at: 2400, name: 'Přehrada' }, { at: 5000, name: 'Vodní dílo' },
];
function levelInfo(logs) {
  let i = 0;
  while (i + 1 < LEVELS.length && logs >= LEVELS[i + 1].at) i++;
  const next = LEVELS[i + 1];
  return { index: i, name: LEVELS[i].name, next, progress: next ? (logs - LEVELS[i].at) / (next.at - LEVELS[i].at) : 1 };
}
// Dřeva, která bobr postupně získá. Barva jádra, kůry a počet letokruhů.
var WOODS = [
  { name: 'Vrba', cost: 50, core: '#e9c896', bark: '#6b5a44', rings: 5 },
  { name: 'Osika', cost: 150, core: '#efd9b0', bark: '#7d7a6e', rings: 6 },
  { name: 'Topol', cost: 300, core: '#e5cfa5', bark: '#5f5a50', rings: 7 },
  { name: 'Olše', cost: 500, core: '#e09a63', bark: '#4f3a2c', rings: 7 },
  { name: 'Bříza', cost: 800, core: '#f1dfbd', bark: '#e8e4da', rings: 8 },
  { name: 'Smrk', cost: 1150, core: '#ead2a0', bark: '#5a3d2b', rings: 10 },
  { name: 'Borovice', cost: 1600, core: '#e3b66f', bark: '#7a4a2e', rings: 9 },
  { name: 'Modřín', cost: 2200, core: '#cf8a55', bark: '#5c3626', rings: 11 },
  { name: 'Buk', cost: 2900, core: '#deb184', bark: '#8b8b86', rings: 12 },
  { name: 'Jasan', cost: 3700, core: '#e8d3ad', bark: '#6e6658', rings: 12 },
  { name: 'Javor', cost: 4600, core: '#efd8b8', bark: '#7b6a58', rings: 13 },
  { name: 'Dub', cost: 6000, core: '#b9824f', bark: '#3e2c20', rings: 16 },
];

function streak(stats, goal) {
  let n = 0;
  const d = new Date();
  if ((stats.days[dayKey(d)]?.focus || 0) < goal) d.setDate(d.getDate() - 1);
  while ((stats.days[dayKey(d)]?.focus || 0) >= goal) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function logsWord(n) { n = Math.abs(n); return n === 1 ? 'kláda' : n >= 2 && n <= 4 ? 'klády' : 'klád'; }
function fmtLogs(n) { return `${n} ${logsWord(n)}`; }

function fmtMin(min) {
  min = Math.round(min);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}
function fmtClock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- pixel art: pomocné funkce ---------- */
// Převede mřížku znaků na SVG obdélníky (sousední stejné pixely v řádku sloučí).
function pixelRects(rows, pal, ox = 0, oy = 0) {
  let out = '';
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x]; let n = 1;
      while (x + n < row.length && row[x + n] === c) n++;
      if (pal[c]) out += `<rect x="${x + ox}" y="${y + oy}" width="${n}" height="1" fill="${pal[c]}"/>`;
      x += n;
    }
  });
  return out;
}
function seeded(seed) { let s = seed; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

/* ---------- bobr (32×20 pixelů, z profilu) ---------- */
var BEAVER = [
  '................................',
  '................................',
  '.....................kk.........',
  '....................kdbkkkkkk...',
  '...................kbbbbbbbbbkk.',
  '..................kbbbbbbbbwebk.',
  '..................kbbbbbbbbeebbk',
  '..........kkkkkkkkbbbbbbbbbbbmnk',
  '........kkbbbbbbbbbbbbbbbbbbmmmk',
  '.......kbbBBBbbbbbbbbbbbbbbbmmk.',
  '......kbBBbbbbbbbbbbbbbbbbbkttk.',
  'kkkk.kbbbbbbbbbbbbbbbbbbbbkttk..',
  'kTxTkkbbbbbbbbbbbbbbbbbbbbbkk...',
  'kxTxTkbbbbbbbbbbbbbbbbbmmbk.....',
  'kTxTxkbbbbbbbbbbbbbbbbbmmmk.....',
  'kxTxTkdbbbbbbbbbbbbbbbbkkk......',
  '.kkkkkddbbbbbbbbbbbbbdk.........',
  '......kkddkkkkkkkkkddk..........',
  '........kk.........kk...........',
  '................................',
];
var BEAVER_HEAD = [
  '................',
  '.....kk.........',
  '....kdbkkkkk....',
  '...kbbbbbbbbkk..',
  '..kbbbbbbbwebk..',
  '..kbbbbbbbeebbk.',
  '.kbbbbbbbbbbbmnk',
  '.kbbbbbbbbbbmmmk',
  '.kbbbbbbbbbbmmk.',
  '.kbbBbbbbbbkttk.',
  '.kbBBbbbbbbkttk.',
  '..kbbbbbbbbbkk..',
  '..kdbbbbbbbdk...',
  '...kddddddk.....',
  '....kkkkkk......',
  '................',
];
var BEAVER_PAL = { k: '#2e2018', b: '#6e4e3a', B: '#8a6448', d: '#4a3326', m: '#c9a27c', n: '#0b0a0d', t: '#f0b85a', e: '#0b0a0d', w: '#ece7dc', T: '#3b2d2a', x: '#5a4640' };

function beaverRows(mood) {
  const rows = BEAVER.map((r) => r.split(''));
  if (mood === 'stern') { rows[4][26] = 'k'; rows[4][27] = 'k'; rows[3][25] = 'k'; }
  if (mood === 'sleepy') { rows[5][27] = 'b'; rows[5][28] = 'b'; rows[6][27] = 'k'; rows[6][28] = 'k'; }
  return rows.map((r) => r.join(''));
}
/** size = šířka v px. crop 'head' = jen hlava (16×16) na ikony. */
function beaverSvg(mood = 'calm', size = 96, crop) {
  let rows = beaverRows(mood);
  if (crop === 'head') rows = BEAVER_HEAD;
  const w = rows[0].length, h = rows.length;
  return `<svg viewBox="0 0 ${w} ${h}" width="${size}" height="${(size * h) / w}" shape-rendering="crispEdges" aria-label="Bobr" class="px">${pixelRects(rows, BEAVER_PAL)}</svg>`;
}

/* ---------- hráz: hlavní vizuál v pixel artu ---------- */
function damSvg(logs, opts = {}) {
  const P = opts.px || (opts.compact ? 3 : 4);          // velikost jednoho „pixelu“
  const W = Math.round((opts.w || 720) / P), H = Math.round((opts.h || 240) / P);
  const lvl = levelInfo(logs);
  const LH = 4;                                         // výška klády v pixelech
  const ground = H - 3;
  const maxRows = Math.min(12, Math.floor((H - 6) / LH));
  const rows = Math.max(1, Math.min(maxRows, Math.round(1 + (lvl.index + lvl.progress) * (maxRows - 1) / (LEVELS.length - 1))));
  const cx = Math.round(W * 0.56);
  const base = Math.round(opts.compact ? Math.min(W * 0.3, H * 0.6) : Math.min(W * 0.17, H * 0.7));
  const u = Math.random().toString(36).slice(2, 7);
  const rnd = seeded(7);
  let out = '';

  // voda před hrází (pásy podle hloubky)
  const leftEdge = cx - base;
  const waterY = Math.max(3, ground - (rows * LH - 2));
  const bands = [['#b49cff', 1], ['#7652ff', 2], ['#5a3df0', 3], ['#4229b8', 4], ['#2d1b82', 5], ['#1c1150', 99]];
  let y = waterY;
  for (const [col, hgt] of bands) {
    const hh = Math.min(hgt, ground - y);
    if (hh <= 0) break;
    out += `<rect x="0" y="${y}" width="${leftEdge}" height="${hh}" fill="${col}"/>`;
    y += hh;
  }
  // vlnky na hladině + třpyt
  let bumps = '';
  for (let x = 0; x < leftEdge + 16; x += 8) bumps += `<rect x="${x}" y="${waterY - 1}" width="3" height="1" fill="#b49cff"/><rect x="${x + 4}" y="${waterY + 1}" width="2" height="1" fill="#a38bff" opacity=".6"/>`;
  out += `<clipPath id="c${u}"><rect x="0" y="${waterY - 1}" width="${leftEdge}" height="${ground}"/></clipPath><g clip-path="url(#c${u})"><g class="px-wave">${bumps}</g></g>`;
  for (let i = 0; i < Math.round(leftEdge / 6); i++) {
    const sx = Math.floor(rnd() * leftEdge), sy = waterY + 3 + Math.floor(rnd() * Math.max(1, ground - waterY - 4));
    if (sy < ground) out += `<rect class="px-blink" style="animation-delay:${(rnd() * 3).toFixed(1)}s" x="${sx}" y="${sy}" width="1" height="1" fill="#a38bff"/>`;
  }
  // voda za hrází
  out += `<rect x="${cx + base}" y="${ground - 1}" width="${W - cx - base}" height="1" fill="#3b26a8"/>`;
  for (let x = cx + base + 2; x < W; x += 7) out += `<rect x="${x}" y="${ground - 2}" width="2" height="1" fill="#5a3df0"/>`;

  // klády, řada po řadě, nahoru se hráz zužuje
  for (let r = 0; r < rows; r++) {
    const top = ground - (r + 1) * LH;
    const half = Math.max(4, Math.round(base - r * base * 0.05));
    let x = cx - half - (r % 2 ? 5 : 0);
    const end = cx + half;
    let k = 0;
    while (x < end - 3) {
      let L = 9 + Math.floor(rnd() * 6);
      if (x + L > end) L = end - x;
      const x0 = Math.max(x, cx - half);
      const len = x + L - x0;
      if (len >= 4) {
        const shade = ['#8a5f3e', '#7a5236', '#94684a'][(r + k) % 3];
        out += `<rect x="${x0}" y="${top}" width="${len - 1}" height="1" fill="#a87650"/>`
          + `<rect x="${x0}" y="${top + 1}" width="${len - 1}" height="2" fill="${shade}"/>`
          + `<rect x="${x0}" y="${top + 3}" width="${len - 1}" height="1" fill="#4e3322"/>`
          + `<rect x="${x0 + len - 4}" y="${top}" width="3" height="4" fill="#d79a52"/>`
          + `<rect x="${x0 + len - 3}" y="${top + 1}" width="1" height="2" fill="#8a5f3e"/>`;
      }
      x += L; k++;
    }
  }
  // dno
  out += `<rect x="0" y="${ground}" width="${W}" height="1" fill="#34313f"/>`;
  for (let x = 0; x < W; x += 2) out += `<rect x="${x + ((x / 2) % 2)}" y="${ground + 1 + ((x / 2) % 2)}" width="1" height="1" fill="#22202b"/>`;
  const label = opts.compact ? '' : `<text x="${leftEdge - 3}" y="${waterY - 4}" text-anchor="end" fill="#8d8899" font-family="PlexMono, monospace" font-size="${(10 / P).toFixed(2)}" letter-spacing="${(1.5 / P).toFixed(2)}">ROZPTÝLENÍ ZADRŽENO</text>
    <rect x="${leftEdge - 2}" y="${waterY - 3}" width="1" height="3" fill="#8d8899"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" preserveAspectRatio="xMidYMax meet" shape-rendering="crispEdges" class="px" aria-label="Hráz: ${lvl.name}">${out}${label}</svg>`;
}

/* ---------- průřez kmenem (sbírka), 16×16 pixelů ---------- */
function ringsSvg(w, unlocked, size = 92) {
  const N = 16, c = 7.5;
  let out = '';
  const rnd = seeded([...w.name].reduce((a, ch) => a + ch.charCodeAt(0), 0));
  const wob = Array.from({ length: 8 }, () => (rnd() - 0.5) * 0.7);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = x - c, dy = y - c;
      const ang = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI)) * 8) % 8;
      const d = Math.sqrt(dx * dx + dy * dy) + wob[ang];
      if (d > 7.7) continue;
      let col;
      if (!unlocked) col = d > 6.8 ? '#34313f' : (Math.floor(d / 2) % 2 ? '#16151c' : '#0f0e14');
      else if (d > 6.6) col = d > 7.2 ? shadeHex(w.bark, -30) : w.bark;
      else if (d < 0.9) col = shadeHex(w.core, -70);
      else col = Math.floor(d / Math.max(1.2, 6.6 / Math.max(3, w.rings / 2))) % 2 ? shadeHex(w.core, -45) : w.core;
      out += `<rect x="${x}" y="${y}" width="1" height="1" fill="${col}"/>`;
    }
  }
  return `<svg viewBox="0 0 ${N} ${N}" width="${size}" height="${size}" shape-rendering="crispEdges" class="px">${out}</svg>`;
}
function shadeHex(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, v + amt));
  return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('');
}
