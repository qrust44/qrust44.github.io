/* Lumi – sdílená logika (stav, stupně ochrany, odměny, maskot). Načítá ji pozadí i všechny stránky. */
/* eslint-disable no-unused-vars */
var api = globalThis.browser ?? globalThis.chrome;

var LUMI = {
  // Sem si dej odkaz na dobrovolný příspěvek (Ko-fi, Buy Me a Coffee…).
  DONATE_URL: '',
  DAY_NAMES: ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'],
  RESIST_STARS: 3,      // hvězdy za to, že stránku zavřeš
  RESIST_DAILY_CAP: 10, // za kolik odolání denně se hvězdy dávají
};

/* ---------- stupně ochrany (od nejmírnějšího) ---------- */
var LEVELS_PROTECT = [
  { id: 'nudge', icon: '🌿', name: 'Připomenutí', short: 'Jen se zeptá, jestli tam opravdu chceš.', feature: 'friction' },
  { id: 'pause', icon: '🌬️', name: 'Nádech', short: 'Nejdřív pár vteřin dýcháš. S každým dalším otevřením déle.', feature: 'friction' },
  { id: 'limit', icon: '⏳', name: 'Denní limit', short: 'Pustí tě jen na určitý čas denně, pak do půlnoci zavřeno.', feature: 'limits' },
  { id: 'block', icon: '🧱', name: 'Blok', short: 'Stránka je zavřená úplně.', feature: 'block' },
];
var LEVEL_RANK = { off: 0, nudge: 1, pause: 2, limit: 3, block: 4 };
function levelMeta(id) { return LEVELS_PROTECT.find((l) => l.id === id) || LEVELS_PROTECT[0]; }

/* ---------- funkce, které si uživatel vybere v průvodci ---------- */
var FEATURES = [
  { id: 'friction', icon: '🌬️', name: 'Zpomalit mě', desc: 'Než otevřeš rozptylující web, Lumi tě zastaví a zeptá se. Pak se rozhodneš.' },
  { id: 'limits', icon: '⏳', name: 'Denní limity', desc: 'Třeba 30 minut YouTube denně. Pak je zavřeno.' },
  { id: 'block', icon: '🧱', name: 'Úplné blokování', desc: 'Některé weby prostě zavřít a hotovo.' },
  { id: 'focus', icon: '🎯', name: 'Soustředění na čas', desc: 'Spustíš časovač a všechno rozptylující se zavře.' },
  { id: 'schedules', icon: '🗓️', name: 'Plány', desc: 'Automaticky blokovat třeba ve škole nebo v práci.' },
  { id: 'rewards', icon: '⭐', name: 'Hvězdy a sovička', desc: 'Za soustředění a odolání sbíráš hvězdy a Lumi roste.' },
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

/** Domény, které se teď mají přesměrovat na bránu Lumi. */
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
    `<div class="lvl ${l.id === current ? 'on' : ''}" data-level="${l.id}" title="${escapeHtml(l.short)}"><span class="ic">${l.icon}</span>${l.name}</div>`).join('')}</div>`;
}
function defaultLevel(features) {
  return features.friction ? 'pause' : features.limits ? 'limit' : features.block ? 'block' : 'off';
}

function breathSeconds(state, group) {
  const st = state.config.settings;
  const opens = today(state.stats).opens[group.id] || 0;
  return Math.min(st.breathMax, st.breathBase + st.breathStep * opens);
}

/* ---------- odměny ---------- */
var LEVELS = [
  { at: 0, name: 'Vajíčko' }, { at: 60, name: 'Mládě' }, { at: 240, name: 'Sovička' }, { at: 600, name: 'Sova' },
  { at: 1200, name: 'Moudrá sova' }, { at: 2400, name: 'Hvězdná sova' }, { at: 5000, name: 'Strážkyně noci' },
];
function levelInfo(stars) {
  let i = 0;
  while (i + 1 < LEVELS.length && stars >= LEVELS[i + 1].at) i++;
  const next = LEVELS[i + 1];
  return { index: i, name: LEVELS[i].name, next, progress: next ? (stars - LEVELS[i].at) / (next.at - LEVELS[i].at) : 1 };
}
var CONSTELLATIONS = [
  { name: 'Malý vůz', cost: 100, pts: [[10, 70], [25, 62], [40, 60], [55, 55], [62, 35], [82, 32], [78, 55]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  { name: 'Kasiopeja', cost: 250, pts: [[10, 40], [30, 65], [50, 45], [70, 70], [90, 35]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { name: 'Lyra', cost: 450, pts: [[50, 12], [42, 35], [60, 38], [38, 75], [64, 78]], lines: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4]] },
  { name: 'Labuť', cost: 700, pts: [[50, 8], [50, 30], [50, 55], [50, 90], [15, 40], [85, 40]], lines: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]] },
  { name: 'Orion', cost: 1000, pts: [[30, 10], [70, 15], [42, 50], [50, 52], [58, 54], [25, 90], [75, 88]], lines: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]] },
  { name: 'Lev', cost: 1400, pts: [[20, 30], [30, 18], [45, 22], [40, 45], [60, 50], [85, 55], [70, 75], [35, 70]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 3]] },
  { name: 'Štír', cost: 1900, pts: [[10, 20], [22, 30], [32, 42], [40, 58], [48, 72], [62, 80], [76, 76], [84, 62], [76, 52]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]] },
  { name: 'Blíženci', cost: 2500, pts: [[30, 10], [60, 12], [28, 45], [58, 42], [22, 85], [52, 88]], lines: [[0, 2], [2, 4], [1, 3], [3, 5], [0, 1], [2, 3]] },
  { name: 'Pegas', cost: 3200, pts: [[20, 20], [70, 20], [70, 70], [20, 70], [90, 85], [5, 5]], lines: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [0, 5]] },
  { name: 'Drak', cost: 4000, pts: [[80, 10], [90, 25], [75, 30], [60, 45], [65, 65], [45, 75], [25, 60], [12, 80]], lines: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]] },
  { name: 'Perseus', cost: 5000, pts: [[50, 10], [45, 30], [55, 50], [35, 65], [70, 70], [25, 90], [80, 92]], lines: [[0, 1], [1, 2], [2, 3], [2, 4], [3, 5], [4, 6]] },
  { name: 'Velký vůz', cost: 6500, pts: [[8, 40], [25, 35], [40, 40], [52, 50], [55, 75], [85, 78], [88, 52]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
];

function streak(stats, goal) {
  let n = 0;
  const d = new Date();
  if ((stats.days[dayKey(d)]?.focus || 0) < goal) d.setDate(d.getDate() - 1);
  while ((stats.days[dayKey(d)]?.focus || 0) >= goal) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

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

/* ---------- maskot Lumi (sova) ---------- */
function lumiSvg(level = 2, mood = 'happy', size = 120) {
  if (level === 0) {
    return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" aria-label="Lumi – vajíčko">
      <ellipse cx="60" cy="108" rx="30" ry="5" fill="#000" opacity=".25"/>
      <path d="M60 14c22 0 36 38 36 58a36 36 0 0 1-72 0c0-20 14-58 36-58z" fill="#f3efff"/>
      <path d="M36 70l10-8 9 9 10-9 10 9 9-8" stroke="#b6a8ff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="52" cy="40" r="4" fill="#ffd27a"/><circle cx="70" cy="52" r="3" fill="#ffd27a"/><circle cx="58" cy="90" r="3.5" fill="#ffd27a"/>
    </svg>`;
  }
  const s = 0.78 + level * 0.04;
  const eyes = mood === 'sleepy'
    ? `<path d="M36 52q8 6 16 0M68 52q8 6 16 0" stroke="#231d45" stroke-width="4" fill="none" stroke-linecap="round"/>`
    : mood === 'stern'
      ? `<circle cx="44" cy="52" r="13" fill="#fff"/><circle cx="76" cy="52" r="13" fill="#fff"/>
         <circle cx="44" cy="54" r="6.5" fill="#231d45"/><circle cx="76" cy="54" r="6.5" fill="#231d45"/>
         <path d="M31 38l22 7M89 38l-22 7" stroke="#231d45" stroke-width="4" stroke-linecap="round"/>`
      : `<circle cx="44" cy="52" r="13" fill="#fff"/><circle cx="76" cy="52" r="13" fill="#fff"/>
         <circle cx="45" cy="53" r="7" fill="#231d45"/><circle cx="77" cy="53" r="7" fill="#231d45"/>
         <circle cx="47.5" cy="50" r="2.4" fill="#fff"/><circle cx="79.5" cy="50" r="2.4" fill="#fff"/>`;
  const gid = 'l' + Math.random().toString(36).slice(2, 7);
  const aura = level >= 5 ? `<circle cx="60" cy="62" r="56" fill="url(#${gid}g)"/>` : '';
  const star = level >= 3 ? `<path d="M60 4l3.5 7.5 8 .8-6 5.4 1.8 8-7.3-4.2-7.3 4.2 1.8-8-6-5.4 8-.8z" fill="#ffd27a"/>` : '';
  const moon = level >= 6 ? `<path d="M98 18a12 12 0 1 0 6 20 10 10 0 1 1-6-20z" fill="#ffe7a8"/>` : '';
  const book = level >= 4 ? `<path d="M40 100h40v8H40z" fill="#ffd27a"/><path d="M60 100v8" stroke="#b98a2e" stroke-width="2"/>` : '';
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" aria-label="Lumi">
    <defs>
      <radialGradient id="${gid}g"><stop offset="0" stop-color="#ffd27a" stop-opacity=".4"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
      <linearGradient id="${gid}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b6a8ff"/><stop offset="1" stop-color="#7a63f0"/></linearGradient>
    </defs>
    ${aura}${moon}
    <ellipse cx="60" cy="112" rx="28" ry="4.5" fill="#000" opacity=".25"/>
    <g transform="translate(60 62) scale(${s}) translate(-60 -62)">
      <path d="M28 30l6-18 14 12M92 30l-6-18-14 12" fill="#7a63f0"/>
      <path d="M60 18c26 0 38 20 38 46 0 26-16 44-38 44S22 90 22 64c0-26 12-46 38-46z" fill="url(#${gid}b)"/>
      <path d="M60 64c14 0 22 12 22 24 0 10-10 18-22 18s-22-8-22-18c0-12 8-24 22-24z" fill="#f1edff"/>
      <path d="M52 80q4 3 8 0q4 3 8 0M48 90q6 3 12 0q6 3 12 0" stroke="#cbc0ff" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <path d="M22 64c-6 8-6 22 4 30 2-12 4-22-4-30zM98 64c6 8 6 22-4 30-2-12-4-22 4-30z" fill="#6851e0"/>
      ${eyes}
      <path d="M56 62l4 7 4-7z" fill="#ffb24d"/>
      <path d="M50 108l-4 4M56 108v5M64 108v5M70 108l4 4" stroke="#ffb24d" stroke-width="3" stroke-linecap="round"/>
      ${star}
    </g>
    ${book}
  </svg>`;
}

function constellationSvg(c, unlocked, size = 110) {
  const lines = c.lines.map(([a, b]) => `<line x1="${c.pts[a][0]}" y1="${c.pts[a][1]}" x2="${c.pts[b][0]}" y2="${c.pts[b][1]}" stroke="${unlocked ? '#ffe7a8' : '#38355a'}" stroke-width="1.2" ${unlocked ? '' : 'stroke-dasharray="2 3"'}/>`).join('');
  const dots = c.pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${unlocked ? 3 : 2.2}" fill="${unlocked ? '#ffd27a' : '#46426e'}"/>`).join('');
  return `<svg viewBox="-5 -5 110 110" width="${size}" height="${size}">${lines}${dots}</svg>`;
}
