const $ = (id) => document.getElementById(id);
const DURATIONS = [15, 25, 45, 60, 90, 120];
let picked = { minutes: 25, groupIds: null };
let state;

async function render() {
  state = await loadAll();
  const { config, stats } = state;
  const lvl = levelInfo(stats.stars);
  const block = computeBlock(state);

  $('mascot').innerHTML = lumiSvg(lvl.index, block.active && !block.paused ? 'happy' : 'happy', 64);
  $('levelName').textContent = `Lumi · ${lvl.name}`;
  $('levelBar').style.width = (lvl.progress * 100).toFixed(1) + '%';
  $('levelNext').textContent = lvl.next ? `${lvl.next.at - stats.stars} ⭐ do úrovně ${lvl.next.name}` : 'Nejvyšší úroveň!';
  $('stars').textContent = `${stats.stars} ⭐`;
  $('todayFocus').textContent = `Dnes: ${fmtMin(today(stats).focus)}`;

  if (!picked.groupIds) picked.groupIds = config.lastGroups || config.groups.slice(0, 2).map((g) => g.id);

  const sessionLive = state.session && state.session.end > Date.now();
  $('idle').classList.toggle('hidden', sessionLive);
  $('running').classList.toggle('hidden', !sessionLive && !block.active);
  if (!sessionLive && block.active) $('idle').classList.add('hidden');

  if (!sessionLive && !block.active) renderIdle(config);
  else renderRunning(block);
}

function renderIdle(config) {
  const dur = $('durations');
  dur.innerHTML = DURATIONS.map((m) => `<span class="chip ${m === picked.minutes ? 'on' : ''}" data-m="${m}">${m < 60 ? m + ' min' : m / 60 + ' h'}</span>`).join('') +
    `<input type="number" id="customMin" min="1" max="720" placeholder="jiné" value="${DURATIONS.includes(picked.minutes) ? '' : picked.minutes}">`;
  dur.querySelectorAll('.chip').forEach((c) => c.onclick = () => { picked.minutes = +c.dataset.m; renderIdle(config); });
  $('customMin').oninput = (e) => { const v = +e.target.value; if (v > 0) { picked.minutes = v; dur.querySelectorAll('.chip').forEach((c) => c.classList.remove('on')); } };

  const gr = $('groups');
  gr.innerHTML = config.groups.map((g) => `<span class="chip ${picked.groupIds.includes(g.id) ? 'on' : ''}" data-id="${g.id}">${g.emoji} ${escapeHtml(g.name)}</span>`).join('');
  gr.querySelectorAll('.chip').forEach((c) => c.onclick = () => {
    const id = c.dataset.id;
    picked.groupIds = picked.groupIds.includes(id) ? picked.groupIds.filter((x) => x !== id) : [...picked.groupIds, id];
    renderIdle(config);
  });
  gr.classList.toggle('hidden', $('allowMode').checked);

  const next = config.schedules.filter((s) => s.enabled);
  $('scheduleInfo').textContent = next.length ? `Máš ${next.length} ${next.length === 1 ? 'naplánované blokování' : 'naplánovaná blokování'}.` : '';
}

function renderRunning(block) {
  const s = state.session && state.session.end > Date.now() ? state.session : null;
  const pills = [];
  if (block.paused) pills.push('<span class="pill">☕ pauza</span>');
  else pills.push('<span class="pill live">● blokuje se</span>');
  if (block.deep) pills.push('<span class="pill deep">🔒 hluboké</span>');
  if (block.allowMode) pills.push('<span class="pill">jen povolené</span>');
  $('runPills').innerHTML = pills.join('');
  $('runWhat').textContent = block.sources.map((x) => x.kind === 'schedule' ? `Plán: ${x.name}` : x.name).join(' · ');

  const arc = $('ringArc');
  const C = 527.8;
  if (s) {
    const left = s.end - Date.now();
    $('timeLeft').textContent = fmtClock(block.paused ? state.breakUntil - Date.now() : left);
    $('runLabel').textContent = block.paused ? 'pauza končí za' : 'zbývá';
    arc.style.strokeDashoffset = String(C * (1 - left / (s.end - s.start)));
  } else {
    $('timeLeft').textContent = block.paused ? fmtClock(state.breakUntil - Date.now()) : '∞';
    $('runLabel').textContent = block.paused ? 'pauza končí za' : 'podle plánu';
    arc.style.strokeDashoffset = '0';
  }

  const st = state.config.settings;
  const breaksLeft = s ? s.breaksLeft : st.breaksPerSession;
  $('breakBtn').disabled = block.deep || block.paused || breaksLeft <= 0;
  $('breakBtn').textContent = block.paused ? '☕ Pauza běží' : `☕ Pauza ${st.breakMinutes} min (zbývá ${breaksLeft}×)`;
  $('stopBtn').classList.toggle('hidden', !s);
  $('stopBtn').disabled = block.deep;
  $('stopBtn').textContent = block.deep ? '🔒 Hluboké soustředění nejde ukončit' : 'Ukončit předčasně';
}

$('allowMode').onchange = () => renderIdle(state.config);

$('startBtn').onclick = async () => {
  const allow = $('allowMode').checked;
  if (!allow && picked.groupIds.length === 0) { alert('Vyber aspoň jeden seznam, který se má blokovat.'); return; }
  const now = Date.now();
  state.config.lastGroups = picked.groupIds;
  await saveConfig(state.config);
  await api.storage.local.set({
    breakUntil: 0,
    session: {
      name: 'Soustředění', start: now, end: now + picked.minutes * 60000,
      groupIds: allow ? [] : picked.groupIds, mode: allow ? 'allow' : 'block',
      deep: $('deep').checked, breaksLeft: state.config.settings.breaksPerSession,
    },
  });
  render();
};

$('breakBtn').onclick = async () => {
  const st = state.config.settings;
  const upd = { breakUntil: Date.now() + st.breakMinutes * 60000 };
  if (state.session) upd.session = { ...state.session, breaksLeft: state.session.breaksLeft - 1 };
  await api.storage.local.set(upd);
  render();
};

$('stopBtn').onclick = async () => {
  if (!confirm('Opravdu ukončit? Za nedokončené soustředění nedostaneš bonus.')) return;
  await api.storage.local.set({ session: null, breakUntil: 0 });
  render();
};

$('openDash').onclick = (e) => { e.preventDefault(); api.runtime.openOptionsPage(); window.close(); };

async function checkPerm() {
  try {
    const ok = await api.permissions.contains({ origins: ['<all_urls>'] });
    $('permWarn').classList.toggle('hidden', ok);
  } catch { /* starší prohlížeč */ }
}
$('grantBtn').onclick = async () => { await api.permissions.request({ origins: ['<all_urls>'] }); checkPerm(); };

render();
checkPerm();
setInterval(() => { if (!$('running').classList.contains('hidden')) render(); }, 1000);
api.storage.onChanged.addListener(() => render());
