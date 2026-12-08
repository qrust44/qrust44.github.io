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

/* ---------- bobr ---------- */
function beaverSvg(mood = 'calm', size = 96) {
  const brow = mood === 'stern'
    ? '<path d="M31 41l13 4M69 41l-13 4" stroke="#0b0a0d" stroke-width="3.2" stroke-linecap="round"/>'
    : '';
  const eyes = mood === 'sleepy'
    ? '<path d="M33 49q5 3 10 0M57 49q5 3 10 0" stroke="#0b0a0d" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
    : '<circle cx="38" cy="49" r="4.2" fill="#0b0a0d"/><circle cx="62" cy="49" r="4.2" fill="#0b0a0d"/><circle cx="39.4" cy="47.6" r="1.3" fill="#ece7dc"/><circle cx="63.4" cy="47.6" r="1.3" fill="#ece7dc"/>';
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-label="Bobr">
    <circle cx="24" cy="26" r="9" fill="#5b4031"/><circle cx="24" cy="26" r="4.5" fill="#3a2920"/>
    <circle cx="76" cy="26" r="9" fill="#5b4031"/><circle cx="76" cy="26" r="4.5" fill="#3a2920"/>
    <path d="M50 16c22 0 34 15 34 36 0 22-15 38-34 38S16 74 16 52c0-21 12-36 34-36z" fill="#6e4e3a"/>
    <path d="M50 16c22 0 34 15 34 36 0 6-1 11-3 16-6-20-17-30-31-30S25 48 19 68c-2-5-3-10-3-16 0-21 12-36 34-36z" fill="#7d5a43"/>
    ${brow}${eyes}
    <ellipse cx="50" cy="66" rx="17" ry="12" fill="#c9a27c"/>
    <path d="M44 58.5c0-3 3-4.5 6-4.5s6 1.5 6 4.5c0 2.6-3 4.5-6 4.5s-6-1.9-6-4.5z" fill="#0b0a0d"/>
    <path d="M50 63v4" stroke="#0b0a0d" stroke-width="1.6"/>
    <path d="M41 69q9 5 18 0" stroke="#0b0a0d" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <rect x="44.6" y="70" width="5" height="10" rx="1.2" fill="#e8b45c"/><rect x="50.4" y="70" width="5" height="10" rx="1.2" fill="#e8b45c"/>
    <path d="M24 64l-9-2M24 68l-9 1M76 64l9-2M76 68l9 1" stroke="#c9a27c" stroke-width="1" opacity=".6"/>
  </svg>`;
}

/* ---------- hráz: hlavní vizuál ---------- */
function damSvg(logs, opts = {}) {
  const W = opts.w || 720, H = opts.h || 240;
  const lvl = levelInfo(logs);
  const maxRows = 12;
  const rows = Math.max(1, Math.min(maxRows, Math.round(1 + (lvl.index + lvl.progress) * 1.75)));
  const rowH = (H - 46) / maxRows;
  const ground = H - 22;
  const cx = W * 0.56;
  const base = opts.compact ? Math.min(W * 0.3, H * 0.45) : Math.min(W * 0.16, H * 0.42);
  let wall = '';
  for (let r = 0; r < rows; r++) {
    const y = ground - (r + 1) * rowH;
    const half = base - r * base * 0.05;  // hráz se směrem nahoru zužuje
    const n = Math.max(2, Math.round(half / (rowH * 1.4)));
    const lw = (half * 2) / n;
    for (let k = 0; k < n; k++) {
      const x = cx - half + k * lw + (r % 2 ? lw / 2 : 0) - (r % 2 && k === n - 1 ? lw : 0);
      const shade = ['#8a5f3e', '#7a5236', '#94684a', '#6f4a31'][(r + k) % 4];
      wall += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(lw - 2).toFixed(1)}" height="${(rowH - 2).toFixed(1)}" rx="${(rowH / 2 - 1).toFixed(1)}" fill="${shade}"/>
        <circle cx="${(x + lw - 2 - rowH / 2 + 1).toFixed(1)}" cy="${(y + rowH / 2 - 1).toFixed(1)}" r="${(rowH / 2 - 3).toFixed(1)}" fill="#d79a52" opacity=".9"/>
        <circle cx="${(x + lw - 2 - rowH / 2 + 1).toFixed(1)}" cy="${(y + rowH / 2 - 1).toFixed(1)}" r="${(rowH / 4 - 1).toFixed(1)}" fill="none" stroke="#8a5f3e" stroke-width="1"/>`;
    }
  }
  const water = ground - Math.max(rowH * 0.6, rows * rowH - rowH * 0.7);
  const leftEdge = cx - base;
  const waveD = (y, amp) => { let d = `M-200 ${y}`; for (let x = -200; x <= W + 200; x += 50) d += ` q25 ${-amp} 50 0`; return d; };
 const u = Math.random().toString(36).slice(2, 7);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" preserveAspectRatio="xMidYMax meet" aria-label="Hráz: ${lvl.name}">
    <defs>
      <linearGradient id="wtr${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7652ff" stop-opacity=".55"/><stop offset="1" stop-color="#1c1240" stop-opacity=".9"/></linearGradient>
      <clipPath id="res${u}"><rect x="0" y="${water}" width="${leftEdge + 4}" height="${ground - water}"/></clipPath>
    </defs>
    ${Array.from({ length: 9 }, (_, i) => `<line x1="0" x2="${W}" y1="${(H / 9) * i}" y2="${(H / 9) * i}" stroke="#ffffff" stroke-opacity=".025"/>`).join('')}
    <g clip-path="url(#res${u})">
      <rect x="0" y="${water}" width="${leftEdge + 4}" height="${ground - water}" fill="url(#wtr${u})"/>
      <path class="wave" d="${waveD(water + 1, 4)} V${H} H-200z" fill="#7652ff" opacity=".35"/>
      <path class="wave slow" d="${waveD(water + 8, 3)}" stroke="#a38bff" stroke-opacity=".35" fill="none"/>
    </g>
    <path d="M${cx + base} ${ground - 6} H${W}" stroke="#7652ff" stroke-opacity=".5" stroke-width="2"/>
    <path class="wave slow" d="${waveD(ground - 4, 1.5)}" stroke="#7652ff" stroke-opacity=".25" fill="none" clip-path="inset(0 0 0 ${cx + base}px)"/>
    ${wall}
    <line x1="0" x2="${W}" y1="${ground}" y2="${ground}" stroke="#34313f"/>
    ${Array.from({ length: 40 }, (_, i) => `<line x1="${i * (W / 40)}" x2="${i * (W / 40) - 6}" y1="${ground}" y2="${ground + 6}" stroke="#34313f"/>`).join('')}
 ${opts.compact ? '' : `<text x="${leftEdge - 10}" y="${water - 10}" text-anchor="end" fill="#8d8899" font-family="PlexMono, monospace" font-size="10" letter-spacing="1.5">ROZPTÝLENÍ ZADRŽENO</text>
    <line x1="${leftEdge - 6}" x2="${leftEdge - 6}" y1="${water - 6}" y2="${water + 6}" stroke="#8d8899"/>`}
  </svg>`;
}

/* ---------- průřez kmenem (sbírka) ---------- */
function ringsSvg(w, unlocked, size = 92) {
  if (!unlocked) {
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}"><circle cx="50" cy="50" r="44" fill="none" stroke="#34313f" stroke-dasharray="3 4"/>
      ${Array.from({ length: 4 }, (_, i) => `<circle cx="50" cy="50" r="${8 + i * 9}" fill="none" stroke="#22202b"/>`).join('')}</svg>`;
  }
  let seed = [...w.name].reduce((a, c) => a + c.charCodeAt(0), 0);
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const rings = Array.from({ length: w.rings }, (_, i) => {
    const r = 4 + (i + 1) * (36 / w.rings);
    const dx = (rnd() - .5) * 2.2, dy = (rnd() - .5) * 2.2;
    return `<ellipse cx="${50 + dx}" cy="${50 + dy}" rx="${r}" ry="${r * (0.94 + rnd() * .08)}" fill="none" stroke="#000" stroke-opacity="${0.18 + rnd() * .14}" stroke-width="${0.7 + rnd() * .9}"/>`;
  }).join('');
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}">
    <circle cx="50" cy="50" r="46" fill="${w.bark}"/><circle cx="50" cy="50" r="41" fill="${w.core}"/>${rings}
    <path d="M50 50L${50 + 30} ${50 - 18}" stroke="#000" stroke-opacity=".18" stroke-width="1"/>
  </svg>`;
}
