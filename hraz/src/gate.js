/* Brána Hráze: zpomalení (styl OneSec), denní limit nebo tvrdý blok – podle stupně ochrany. */
const app = document.getElementById('app');
const water = document.getElementById('water');
let raw = location.hash.slice(1);
const swept = raw.startsWith('!'); // karta byla přesměrována až během prohlížení (vypršel čas, začalo soustředění)
if (swept) raw = raw.slice(1);
let target = raw;
if (target && !/^https?:/i.test(target)) { try { target = decodeURIComponent(target); } catch { target = ''; } }
const host = hostOf(target);

const QUOTES = [
  'Za deset minut si za to poděkuješ.',
  'Pozornost je to nejcennější, co máš.',
  'Rozptýlení je levné. Soustředění se vyplatí.',
  'Jedna věc najednou. Pořádně.',
  'Web počká. Tvůj čas ne.',
  'Hráz se staví kláda po kládě.',
];
const INTENTS = [
  { id: 'message', label: 'Odpovědět na zprávu' },
  { id: 'find', label: 'Najít něco konkrétního' },
  { id: 'rest', label: 'Krátký odpočinek' },
  { id: 'bored', label: 'Jen tak, z nudy' },
];

let state, status, phase = 'init', breathLeft = 0, intent = null, minutes = 5, viewSent = false, breathTimer = null;
const quote = QUOTES[Math.floor(Math.random() * QUOTES.length)];

document.getElementById('site').innerHTML = host ? `→ <b>${escapeHtml(host)}</b>` : '';

async function refresh() {
  state = await loadAll();
  status = siteStatus(state, host);
  if (!status || status.passed) { location.replace(target); return false; }
  return true;
}

function setWater(mode) { // 'in' | 'out' | 'rest' | 'hidden'
  water.style.display = mode === 'hidden' ? 'none' : '';
  water.classList.toggle('in', mode === 'in');
  water.classList.toggle('rest', mode === 'rest');
}
// Animace nástupu jen poprvé, ne při každém překreslení.
let animated = false;
function show(html) {
  app.innerHTML = html;
  if (animated) app.querySelectorAll('.fade, .fade2, .fade3').forEach((el) => el.classList.remove('fade', 'fade2', 'fade3'));
  animated = true;
}

async function start() {
  if (!host) { app.innerHTML = '<h1>Neznámá adresa.</h1>'; return; }
  if (!(await refresh())) return;
  if (!viewSent) { viewSent = true; api.runtime.sendMessage({ type: 'gate-view', host }).catch(() => {}); }
  clearInterval(breathTimer);
  if (status.level === 'block') { phase = 'block'; renderBlock(); return; }
  const g = status.group;
  breathLeft = status.level === 'nudge' ? 0 : status.level === 'pause' ? breathSeconds(state, g) : state.config.settings.breathBase;
  phase = breathLeft > 0 ? 'breath' : 'decide';
  phase === 'breath' ? renderBreath() : renderDecide();
}

/* ---------- 1) dýchání: hladina stoupá a klesá ---------- */
function renderBreath() {
  app.innerHTML = `
    <div class="label kicker fade">${swept ? 'Čas vypršel · ' : ''}Než půjdeš dál</div>
    <div class="breath-n num fade2" id="cnt">${breathLeft}</div>
    <div class="phase fade3" id="ph">Nádech</div>
    <div class="actions fade3"><button id="close">Nechci tam. Zavřít <span class="kbd">Esc</span></button></div>`;
  document.getElementById('close').onclick = closeIt;
  const started = Date.now(), total = breathLeft;
  let inhale = null;
  const step = () => {
    const el = (Date.now() - started) / 1000;
    breathLeft = Math.max(0, Math.ceil(total - el));
    const cnt = document.getElementById('cnt'), ph = document.getElementById('ph');
    if (!cnt) return clearInterval(breathTimer);
    cnt.textContent = breathLeft;
    const nowIn = (el % 8) < 4;
    if (nowIn !== inhale) { inhale = nowIn; ph.textContent = nowIn ? 'Nádech' : 'Výdech'; setWater(nowIn ? 'in' : 'out'); }
    if (breathLeft <= 0) { clearInterval(breathTimer); phase = 'decide'; renderDecide(); }
  };
  setWater('out');
  requestAnimationFrame(() => requestAnimationFrame(step));
  breathTimer = setInterval(step, 200);
}

/* ---------- 2) rozhodnutí ---------- */
function renderDecide() {
  setWater('rest');
  const g = status.group;
  const t = today(state.stats);
  const opens = t.opens[g.id] || 0;
  const rewards = state.config.features.rewards;
  const isLimit = status.level === 'limit';
  const used = t.usage[g.id] || 0;
  const remaining = isLimit ? Math.max(1, g.limitMin - used) : Infinity;
  let options = [5, 15, 30].filter((m) => m <= remaining);
  if (isLimit && remaining < 30 && !options.includes(remaining)) options.push(remaining);
  options = [...new Set(options)].sort((a, b) => a - b);
  if (!options.includes(minutes)) minutes = options[0];

  const title = swept ? 'Čas <em>vypršel.</em>' : opens === 0 ? 'Opravdu <em>tam?</em>' : 'Zase <em>sem?</em>';
  const lead = swept ? 'Chvilka, na kterou ses pustil(a), skončila. Ještě, nebo stačí?'
    : opens === 0 ? 'Dnes poprvé. Rozhodni se vědomě, ne ze zvyku.' : `Dnes by to bylo už ${opens + 1}. otevření.`;

  show(`
    <div class="label kicker fade">${escapeHtml(g.name)} · ${levelMeta(status.level).name}</div>
    <h1 class="fade">${title}</h1>
    <p class="lead fade2">${lead}</p>
    <div class="meta fade2">
      <div><div class="num">${opens}×</div><div class="label">dnes otevřeno</div></div>
      <div><div class="num">${used} min</div><div class="label">dnes stráveno</div></div>
      ${isLimit ? `<div><div class="num" style="color:${used / g.limitMin > .8 ? 'var(--danger)' : 'var(--bone)'}">${Math.max(0, g.limitMin - used)} min</div><div class="label">zbývá z limitu</div></div>` : ''}
    </div>
    ${status.level === 'pause' ? `<div class="intents fade3"><div class="label" style="margin-bottom:10px">Proč tam jdeš? <span class="faint">nepovinné</span></div>
      <div class="chips">${INTENTS.map((i) => `<span class="chip ${intent === i.id ? 'on' : ''}" data-i="${i.id}">${i.label}</span>`).join('')}</div>
      ${intent === 'bored' ? '<p class="small muted" style="margin-top:10px">Upřímné. Co se radši na dvě minuty protáhnout?</p>' : ''}</div>` : ''}
    <div class="actions fade3">
      <button class="solid big" id="close">Zavřít a vrátit se ${rewards ? `<span class="reward">+${fmtLogs(APP.RESIST_STARS)}</span>` : ''}</button>
      <div class="continue">
        <div class="seg" id="mins">${options.map((m) => `<button data-m="${m}" class="${m === minutes ? 'on' : ''}">${m} min</button>`).join('')}</div>
        <button class="go" id="go">Pokračovat</button>
      </div>
    </div>`);
  document.getElementById('close').onclick = closeIt;
  document.getElementById('go').onclick = goOn;
  document.querySelectorAll('#mins button').forEach((b) => b.onclick = () => { minutes = +b.dataset.m; document.querySelectorAll('#mins button').forEach((x) => x.classList.toggle('on', x === b)); });
  document.querySelectorAll('[data-i]').forEach((c) => c.onclick = () => { intent = intent === c.dataset.i ? null : c.dataset.i; renderDecide(); });
  addQuote();
}

/* ---------- 3) tvrdý blok ---------- */
function renderBlock() {
  setWater('hidden');
  const rewards = state.config.features.rewards;
  const { reason, focus } = status;
  const s = state.session && state.session.end > Date.now() ? state.session : null;
  let kicker = 'Zablokováno', title = 'Zavřeno<em>.</em>', lead = '', extra = '';
  if (reason === 'focus') {
    kicker = s ? 'Soustředění běží' : `Plán · ${escapeHtml(focus.sources.find((x) => x.kind === 'schedule')?.name || '')}`;
    title = 'Teď <em>ne.</em>';
    lead = 'Tenhle web počká, až budeš hotový(á).';
    if (s) extra = `<div class="bigtime num" id="left">${fmtClock(s.end - Date.now())}</div><div class="label">do konce soustředění</div>`;
  } else if (reason === 'limit') {
    const t = today(state.stats);
    kicker = `Denní limit · ${escapeHtml(status.group.name)}`;
    title = 'Na dnešek <em>dost.</em>';
    lead = `Vyčerpáno ${t.usage[status.group.id] || 0} z ${status.group.limitMin} minut. Zítra zase.`;
  } else {
    lead = 'Tenhle web máš zablokovaný natrvalo. Změnit to jde v nastavení Hráze.';
  }
  const st = state.config.settings;
  const breaksLeft = s ? s.breaksLeft : st.breaksPerSession;
  const canBreak = reason === 'focus' && !focus.deep;
  app.innerHTML = `
    <div class="fade" style="margin-bottom:22px">${beaverSvg('stern', 128)}</div><div class="label fade" style="margin-bottom:14px">${kicker}</div>
    <h1 class="fade">${title}</h1>
    <p class="lead fade2">${lead}</p>
    ${extra}
    <div class="actions fade3">
      <button class="solid big" id="close">Zpátky k práci ${rewards ? `<span class="reward">+${fmtLogs(APP.RESIST_STARS)}</span>` : ''}</button>
      ${canBreak ? `<button id="brk" ${breaksLeft <= 0 ? 'disabled' : ''}>${breaksLeft > 0 ? `Pauza ${st.breakMinutes} min · zbývá ${breaksLeft}×` : 'Pauzy došly'}</button>` : ''}
      ${reason === 'focus' && focus.deep ? '<p class="label wood" style="margin-top:6px">Hluboké soustředění · bez pauz, bez výjimek</p>' : ''}
    </div>`;
  document.getElementById('close').onclick = closeIt;
  const brk = document.getElementById('brk');
  if (brk) brk.onclick = async () => {
    const upd = { breakUntil: Date.now() + st.breakMinutes * 60000 };
    if (s) upd.session = { ...s, breaksLeft: s.breaksLeft - 1 };
    await api.storage.local.set(upd);
  };
  addQuote();
}

function addQuote() {
  if (!document.querySelector('.quote')) {
    const q = document.createElement('div'); q.className = 'quote'; q.textContent = quote; document.body.appendChild(q);
  }
}

/* ---------- akce ---------- */
async function closeIt() {
  const res = await api.runtime.sendMessage({ type: 'gate-close', host }).catch(() => ({}));
  if (res?.stars) {
    app.innerHTML = `<div class="label kicker fade">Dobrá volba</div><h1 class="fade">+${res.stars} <em>${logsWord(res.stars)}</em></h1>`;
    await new Promise((r) => setTimeout(r, 900));
  }
  if (!swept && history.length > 1) { history.back(); return; }
  const tab = await api.tabs.getCurrent();
  const others = await api.tabs.query({ windowId: tab.windowId });
  if (others.length > 1) api.tabs.remove(tab.id);
  else location.replace('about:blank');
}

async function goOn() {
  document.getElementById('go').disabled = true;
  const res = await api.runtime.sendMessage({ type: 'gate-continue', host, minutes, intent });
  if (res?.ok) location.replace(target);
  else start();
}

document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeIt(); });

// Hlídá změny (konec soustředění, pauza, propustka z jiné karty).
setInterval(async () => {
  if (phase === 'breath') return;
  const prevLevel = status?.level;
  if (!(await refresh())) return;
  if (status.level !== prevLevel) start();
  else if (phase === 'block') {
    const el = document.getElementById('left');
    if (el && state.session) el.textContent = fmtClock(state.session.end - Date.now());
  }
}, 1000);

start();
