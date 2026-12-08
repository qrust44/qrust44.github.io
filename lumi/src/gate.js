/* Brána Lumi: zpomalení (OneSec styl), denní limit nebo tvrdý blok – podle stupně ochrany. */
const app = document.getElementById('app');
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
  'Telefon i web počkají. Tvůj čas ne.',
  'Malé kroky každý den dělají velké věci.',
];
const INTENTS = [
  { id: 'message', label: '💬 Odpovědět na zprávu' },
  { id: 'find', label: '🔎 Najít něco konkrétního' },
  { id: 'rest', label: '😮‍💨 Krátký odpočinek' },
  { id: 'bored', label: '🤷 Jen tak, z nudy' },
];

let state, status, phase = 'init', breathLeft = 0, intent = null, minutes = 5, viewSent = false;

// Žádné načítání ikon z internetu – jen písmeno, aby se nikam neposílalo, kam chodíš.
const fav = (h) => `<span class="fav" style="display:grid;place-items:center;background:hsl(${[...h].reduce((a, c) => a + c.charCodeAt(0), 0) % 360} 55% 55%);color:#fff;font-size:10px;font-weight:700">${escapeHtml((h[0] || '?').toUpperCase())}</span>`;
const siteChip = () => `<div class="site">${fav(host)}${escapeHtml(host || 'neznámá stránka')}</div>`;

async function refresh() {
  state = await loadAll();
  status = siteStatus(state, host);
  if (!status || status.passed) { location.replace(target); return false; }
  return true;
}

async function start() {
  if (!host) { app.innerHTML = '<h1>Hú?</h1><p class="lead">Tahle adresa se nedá přečíst.</p>'; return; }
  if (!(await refresh())) return;
  if (!viewSent) { viewSent = true; api.runtime.sendMessage({ type: 'gate-view', host }).catch(() => {}); }
  if (status.level === 'block') { phase = 'block'; renderBlock(); }
  else {
    const g = status.group;
    breathLeft = status.level === 'nudge' ? 0 : status.level === 'pause' ? breathSeconds(state, g) : state.config.settings.breathBase;
    phase = breathLeft > 0 ? 'breath' : 'decide';
    phase === 'breath' ? renderBreath() : renderDecide();
  }
}

/* ---------- 1) dýchání ---------- */
function renderBreath() {
  app.innerHTML = `${siteChip()}
    <div class="breath"><div class="halo"></div><div class="core"></div><div class="count" id="cnt">${breathLeft}</div></div>
    <div class="phase" id="ph">Nádech…</div>
    <p class="lead" style="margin-top:6px">${swept ? 'Tvůj čas tady vypršel. ' : ''}Než půjdeš dál, chvilku se nadechni.</p>
    <div class="actions"><button class="ghost" id="close">Nechci tam, zavřít</button></div>`;
  document.getElementById('close').onclick = closeIt;
  const started = Date.now();
  const total = breathLeft;
  const timer = setInterval(() => {
    const el = (Date.now() - started) / 1000;
    breathLeft = Math.max(0, Math.ceil(total - el));
    const cnt = document.getElementById('cnt'), ph = document.getElementById('ph');
    if (!cnt) return clearInterval(timer);
    cnt.textContent = breathLeft;
    ph.textContent = (el % 8) < 4 ? 'Nádech…' : 'Výdech…';
    if (breathLeft <= 0) { clearInterval(timer); phase = 'decide'; renderDecide(); }
  }, 200);
}

/* ---------- 2) rozhodnutí ---------- */
function renderDecide() {
  const g = status.group;
  const t = today(state.stats);
  const opens = t.opens[g.id] || 0;
  const rewards = state.config.features.rewards;
  const isLimit = status.level === 'limit';
  const used = t.usage[g.id] || 0;
  const remaining = isLimit ? Math.max(1, g.limitMin - used) : Infinity;
  let options = [5, 15, 30].filter((m) => m <= remaining);
  if (isLimit && !options.includes(remaining) && remaining < 30) options.push(remaining);
  options = [...new Set(options)].sort((a, b) => a - b);
  if (!options.includes(minutes)) minutes = options[0];

  const title = swept ? 'Čas vypršel' : opens === 0 ? 'Opravdu tam chceš?' : 'Zase sem?';
  const lead = swept
    ? `Tvoje chvilka na ${escapeHtml(host)} skončila. Chceš ještě, nebo stačí?`
    : opens === 0 ? 'Dnes poprvé. Rozhodni se vědomě.' : `Dnes by to bylo už ${opens + 1}. otevření.`;

  app.innerHTML = `${siteChip()}
    <h1>${title}</h1>
    <p class="lead">${lead}</p>
    ${isLimit ? `<div class="usage card tight">
        <div class="row spread small"><span>Dnešní limit</span><span class="muted">${used} / ${g.limitMin} min${g.limitOpens ? ` · ${opens}/${g.limitOpens}× otevřeno` : ''}</span></div>
        <div class="bar ${used / g.limitMin > .8 ? 'warn' : ''}" style="margin-top:8px"><i style="width:${Math.min(100, used / g.limitMin * 100)}%"></i></div>
      </div>` : ''}
    ${status.level === 'pause' ? `<div class="chips intents">${INTENTS.map((i) => `<span class="chip ${intent === i.id ? 'on' : ''}" data-i="${i.id}">${i.label}</span>`).join('')}</div>
      <p class="tiny faint" id="intentNote">${intent === 'bored' ? 'Upřímnost oceňuju. Co třeba se protáhnout nebo dát si vodu? 💧' : 'Proč tam jdeš? (nepovinné)'}</p>` : ''}
    <div class="actions">
      <button class="primary big" id="close">Zavřít a vrátit se ${rewards ? `<span class="reward">+${LUMI.RESIST_STARS} ⭐</span>` : ''}</button>
      <div class="continue stack gap8">
        <div class="row spread"><span class="small muted">Pustit mě na</span>
          <div class="seg" id="mins">${options.map((m) => `<button data-m="${m}" class="${m === minutes ? 'on' : ''}">${m} min</button>`).join('')}</div></div>
        <button class="ghost" id="go">Pokračovat na ${escapeHtml(host)}</button>
      </div>
    </div>
    <p class="quote">${QUOTES[Math.floor(Math.random() * QUOTES.length)]}</p>`;

  document.getElementById('close').onclick = closeIt;
  document.getElementById('go').onclick = goOn;
  document.querySelectorAll('#mins button').forEach((b) => b.onclick = () => { minutes = +b.dataset.m; document.querySelectorAll('#mins button').forEach((x) => x.classList.toggle('on', x === b)); });
  document.querySelectorAll('[data-i]').forEach((c) => c.onclick = () => { intent = intent === c.dataset.i ? null : c.dataset.i; renderDecide(); });
}

/* ---------- 3) tvrdý blok ---------- */
function renderBlock() {
  const lvl = levelInfo(state.stats.stars);
  const rewards = state.config.features.rewards;
  const reason = status.reason;
  const focus = status.focus;
  const s = state.session && state.session.end > Date.now() ? state.session : null;
  let title = 'Hú! Teď ne.', lead = '', extra = '';
  if (reason === 'focus') {
    lead = s ? 'Právě se soustředíš. Tahle stránka počká.' : `Běží plán „${escapeHtml(focus.sources.find((x) => x.kind === 'schedule')?.name || '')}“. Tahle stránka počká.`;
    if (s) extra = `<div class="big-time" id="left">${fmtClock(s.end - Date.now())}</div><p class="small muted">do konce soustředění</p>`;
  } else if (reason === 'limit') {
    title = 'Na dnešek stačilo';
    const t = today(state.stats);
    lead = `Dnešní limit pro „${escapeHtml(status.group.name)}“ je vyčerpaný (${t.usage[status.group.id] || 0} / ${status.group.limitMin} min). Znovu zítra.`;
  } else {
    lead = 'Tenhle web máš zablokovaný. Změnit to můžeš v nastavení Lumi.';
  }
  const st = state.config.settings;
  const breaksLeft = s ? s.breaksLeft : st.breaksPerSession;
  const canBreak = reason === 'focus' && !focus.deep;
  app.innerHTML = `<div style="margin-bottom:6px"><span class="bob">${lumiSvg(rewards ? lvl.index : 3, 'stern', 120)}</span></div>
    ${siteChip()}
    <h1>${title}</h1>
    <p class="lead">${lead}</p>
    ${extra}
    <div class="actions">
      <button class="primary big" id="close">Zpátky k práci ${rewards ? `<span class="reward">+${LUMI.RESIST_STARS} ⭐</span>` : ''}</button>
      ${canBreak ? `<button class="ghost" id="brk" ${breaksLeft <= 0 ? 'disabled' : ''}>${breaksLeft > 0 ? `☕ Pauza ${st.breakMinutes} min (zbývá ${breaksLeft}×)` : 'Pauzy došly'}</button>` : ''}
      ${reason === 'focus' && focus.deep ? '<p class="small faint">🔒 Hluboké soustředění: bez pauz a bez výjimek.</p>' : ''}
    </div>
    <p class="quote">${QUOTES[Math.floor(Math.random() * QUOTES.length)]}</p>`;
  document.getElementById('close').onclick = closeIt;
  const brk = document.getElementById('brk');
  if (brk) brk.onclick = async () => {
    const upd = { breakUntil: Date.now() + st.breakMinutes * 60000 };
    if (s) upd.session = { ...s, breaksLeft: s.breaksLeft - 1 };
    await api.storage.local.set(upd);
  };
}

/* ---------- akce ---------- */
async function closeIt() {
  const res = await api.runtime.sendMessage({ type: 'gate-close', host }).catch(() => ({}));
  if (res?.stars) {
    const t = document.createElement('div');
    t.className = 'toast fade'; t.textContent = `Dobrá volba! +${res.stars} ⭐`;
    document.body.appendChild(t);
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
