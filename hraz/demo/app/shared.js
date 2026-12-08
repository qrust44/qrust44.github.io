/* Hraz – sdílená logika (stav, stupně ochrany, odměny). Načítá ji pozadí i všechny stránky; texty jsou v i18n.js. */
/* eslint-disable no-unused-vars */
var api = globalThis.browser ?? globalThis.chrome;

var APP = {
  NAME: 'Hraz',
  // Sem si dej odkaz na dobrovolný příspěvek (Ko-fi, Buy Me a Coffee…).
  DONATE_URL: '',
  RESIST_STARS: 3,      // klády za to, že stránku zavřeš
  RESIST_DAILY_CAP: 10, // za kolik odolání denně se klády dávají
};

/* ---------- stupně ochrany (od nejmírnějšího) ---------- */
var LEVELS_PROTECT = [
  { id: 'nudge', rank: 1, feature: 'friction' },
  { id: 'pause', rank: 2, feature: 'friction' },
  { id: 'limit', rank: 3, feature: 'limits' },
  { id: 'block', rank: 4, feature: 'block' },
];
function levelName(id) { return t(`lvl.${id}`); }
function levelDesc(id) { return t(`lvl.${id}.d`); }
var LEVEL_RANK = { off: 0, nudge: 1, pause: 2, limit: 3, block: 4 };

/* ---------- funkce, které si uživatel vybere v průvodci ---------- */
var FEATURES = ['friction', 'limits', 'block', 'focus', 'schedules', 'rewards'].map((id) => ({ id }));

// Nabídka webů v průvodci; zprávy a obchody podle jazyka.
var SITE_CATALOG = {
  social: { all: ['instagram.com', 'tiktok.com', 'facebook.com', 'x.com', 'reddit.com', 'snapchat.com', 'threads.net', 'pinterest.com', 'linkedin.com', 'bsky.app'] },
  video: { all: ['youtube.com', 'netflix.com', 'twitch.tv', 'kick.com', 'disneyplus.com', 'max.com'], cs: ['voyo.cz', 'iprima.cz', 'ivysilani.cz'], en: ['primevideo.com', 'hulu.com'] },
  games: { all: ['roblox.com', 'store.steampowered.com', 'epicgames.com', 'chess.com', 'poki.com', 'crazygames.com', 'lichess.org'] },
  news: { en: ['bbc.com', 'cnn.com', 'nytimes.com', 'theguardian.com', 'news.google.com', 'reuters.com', 'foxnews.com', 'msn.com'], cs: ['novinky.cz', 'idnes.cz', 'seznamzpravy.cz', 'aktualne.cz', 'blesk.cz', 'denik.cz', 'irozhlas.cz', 'ct24.ceskatelevize.cz'] },
  shop: { en: ['amazon.com', 'ebay.com', 'temu.com', 'aliexpress.com', 'shein.com', 'etsy.com', 'walmart.com'], cs: ['alza.cz', 'temu.com', 'aliexpress.com', 'vinted.cz', 'shein.com', 'notino.cz', 'allegro.cz', 'kaufland.cz'] },
};
// Po změně jazyka přejmenuje seznamy, které mají pořád výchozí název kategorie.
function renameDefaultGroups(cfg, from, to) {
  for (const g of cfg.groups) if (g.cat && g.name === I18N[from]?.[`cat.${g.cat}`]) g.name = I18N[to][`cat.${g.cat}`];
}
function siteCatalog() {
  return Object.entries(SITE_CATALOG).map(([id, c]) => ({ id, name: t(`cat.${id}`), sites: [...(c.all || []), ...(c[LANG] || c.en || [])] }));
}

var DEFAULT_CONFIG = {
  onboarded: false,
  features: { friction: true, limits: true, block: true, focus: true, schedules: false, rewards: true },
  groups: [],
  schedules: [],
  settings: { lang: 'en', focusRange: 'normal', breakMinutes: 5, breaksPerSession: 2, dailyGoal: 120, breathBase: 5, breathStep: 3, breathMax: 30 },
};
var DEFAULT_STATS = { days: {}, stars: 0, sessionsDone: 0, longest: 0 };

function newGroup(name, cat, domains, level = 'pause') {
  return { id: uid(), name, cat, domains, level, limitMin: 30, limitOpens: 0 };
}

/* ---------- úložiště ---------- */
async function loadAll() {
  const s = await api.storage.local.get(['config', 'session', 'stats', 'breakUntil', 'passes']);
  const config = Object.assign({}, structuredClone(DEFAULT_CONFIG), s.config || {});
  config.settings = Object.assign({}, DEFAULT_CONFIG.settings, config.settings || {});
  config.features = Object.assign({}, DEFAULT_CONFIG.features, config.features || {});
  if (typeof setLang === 'function') setLang(config.settings.lang);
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
  if (session && now < session.end) sources.push({ kind: 'session', name: t('focus'), groupIds: session.groupIds, deep: session.deep, end: session.end });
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
  if (!lv.length) return `<p class="small faint">${t('onlyFocus')}</p>`;
  return `<div class="levels n${lv.length}" data-picker="${key}">${lv.map((l) =>
    `<div class="lvl b${l.rank} ${l.id === current ? 'on' : ''}" data-level="${l.id}" title="${escapeHtml(levelDesc(l.id))}">${meterHtml(l.rank)}<div class="nm">${levelName(l.id)}</div></div>`).join('')}</div>`;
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
var LEVELS = [0, 60, 240, 600, 1200, 2400, 5000].map((at, i) => ({ at, get name() { return t('stages')[i]; } }));
function levelInfo(logs) {
  let i = 0;
  while (i + 1 < LEVELS.length && logs >= LEVELS[i + 1].at) i++;
  const next = LEVELS[i + 1];
  const progress = next ? (logs - LEVELS[i].at) / (next.at - LEVELS[i].at) : 1;
  // 0 až 1 přes všechny stupně; z toho se počítá velikost hráze
  return { index: i, name: LEVELS[i].name, next, progress, overall: (i + progress) / (LEVELS.length - 1) };
}
// Dřeva, která bobr postupně získá. Barva jádra, kůry a počet letokruhů.
var WOODS = [
  { id: 'willow', cost: 50, core: '#e9c896', bark: '#6b5a44', rings: 5 },
  { id: 'aspen', cost: 150, core: '#efd9b0', bark: '#7d7a6e', rings: 6 },
  { id: 'poplar', cost: 300, core: '#e5cfa5', bark: '#5f5a50', rings: 7 },
  { id: 'alder', cost: 500, core: '#e09a63', bark: '#4f3a2c', rings: 7 },
  { id: 'birch', cost: 800, core: '#f1dfbd', bark: '#e8e4da', rings: 8 },
  { id: 'spruce', cost: 1150, core: '#ead2a0', bark: '#5a3d2b', rings: 10 },
  { id: 'pine', cost: 1600, core: '#e3b66f', bark: '#7a4a2e', rings: 9 },
  { id: 'larch', cost: 2200, core: '#cf8a55', bark: '#5c3626', rings: 11 },
  { id: 'beech', cost: 2900, core: '#deb184', bark: '#8b8b86', rings: 12 },
  { id: 'ash', cost: 3700, core: '#e8d3ad', bark: '#6e6658', rings: 12 },
  { id: 'maple', cost: 4600, core: '#efd8b8', bark: '#7b6a58', rings: 13 },
  { id: 'oak', cost: 6000, core: '#b9824f', bark: '#3e2c20', rings: 16 },
];

function streak(stats, goal) {
  let n = 0;
  const d = new Date();
  if ((stats.days[dayKey(d)]?.focus || 0) < goal) d.setDate(d.getDate() - 1);
  while ((stats.days[dayKey(d)]?.focus || 0) >= goal) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// Úspěchy po třech stupních (bronz, stříbro, zlato); hodnota se počítá ze statistik.
var ACHIEVEMENTS = [
  { id: 'sessions', tiers: [1, 10, 50], val: (s) => s.sessionsDone || 0 },
  { id: 'focus', tiers: [1, 10, 100], val: (s) => Math.floor(sumDays(s, 'focus') / 60) },
  { id: 'resist', tiers: [5, 50, 250], val: (s) => sumDays(s, 'resisted') },
  { id: 'long', tiers: [30, 60, 120], val: (s) => Math.round(s.longest || 0) },
  { id: 'streak', tiers: [3, 7, 30], val: (s, goal) => streak(s, goal) },
  { id: 'calm', tiers: [1, 7, 30], val: (s, goal) => Object.values(s.days).filter((d) => (d.focus || 0) >= goal && (d.distract || 0) < 15).length },
];
function sumDays(s, k) { return Object.values(s.days).reduce((a, d) => a + (d[k] || 0), 0); }
function achievementState(a, stats, goal) {
  const v = a.val(stats, goal), tier = a.tiers.filter((x) => v >= x).length;
  const from = tier ? a.tiers[tier - 1] : 0, to = a.tiers[Math.min(tier, 2)];
  return { v, tier, to, done: tier === 3, prog: tier === 3 ? 1 : (v - from) / (to - from) };
}

function fmtLogs(n) { return t('logs', n); }
function woodName(w) { return t('woods')[w.id]; }

function fmtMin(min) {
  min = Math.round(min);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}
// Nejdelší soustředění v popupu: běžně 2 h, v nastavení 3 h, pokročile cokoli do 24 h.
function focusMax(st) { return st.focusRange === 'any' ? 1440 : st.focusRange === 'long' ? 180 : 120; }
function fmtClock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
