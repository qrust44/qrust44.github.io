const $ = (id) => document.getElementById(id);
const show = (id, on) => $(id).classList.toggle('hidden', !on);
const DURATIONS = [15, 25, 45, 60, 90];
let picked = { minutes: 25, groupIds: null };
let state, tabHost = '';

async function render() {
  state = await loadAll();
  const { config, stats } = state;
  const f = config.features;
  const lvl = levelInfo(stats.stars);
  const focus = computeFocus(state);

  $('mascot').innerHTML = lumiSvg(f.rewards ? lvl.index : 3, 'happy', 40);
  $('title').textContent = f.rewards ? `Lumi · ${lvl.name}` : 'Lumi';
  show('lvlBarWrap', f.rewards);
  $('lvlBar').style.width = (lvl.progress * 100).toFixed(1) + '%';
  $('stars').textContent = f.rewards ? `${stats.stars} ⭐` : '';

  show('setup', !config.onboarded);

  const running = focus.active;
  show('focusIdle', config.onboarded && f.focus && !running);
  show('focusRun', running);
  if (running) renderRunning(focus); else if (f.focus) renderIdle();

  renderSite();

  const t = today(stats);
  const cells = [[fmtMin(t.distract), 'na rozptylujících webech'], [`${t.resisted}×`, 'odoláno (zavřeno)']];
  cells.push(f.focus ? [fmtMin(t.focus), 'soustředění'] : [`${t.opened}×`, 'pokračováno']);
  $('stats').innerHTML = cells.map(([v, l]) => `<div class="stat"><div class="v">${v}</div><div class="l">${l}</div></div>`).join('');
}

function renderIdle() {
  const groups = state.config.groups;
  if (!picked.groupIds) picked.groupIds = (state.config.lastGroups || groups.map((g) => g.id)).filter((id) => groups.some((g) => g.id === id));
  $('durations').innerHTML = DURATIONS.map((m) => `<button data-m="${m}" class="${m === picked.minutes ? 'on' : ''}">${m < 60 ? m + ' min' : m / 60 + ' h'}</button>`).join('');
  $('durations').querySelectorAll('button').forEach((b) => b.onclick = () => { picked.minutes = +b.dataset.m; renderIdle(); });
  $('groups').innerHTML = groups.map((g) => `<span class="chip ${picked.groupIds.includes(g.id) ? 'on' : ''}" data-id="${g.id}" title="${escapeHtml(g.name)}">${g.emoji}</span>`).join('') || '<span class="small faint">nejdřív přidej weby</span>';
  $('groups').querySelectorAll('.chip').forEach((c) => c.onclick = () => {
    const id = c.dataset.id;
    picked.groupIds = picked.groupIds.includes(id) ? picked.groupIds.filter((x) => x !== id) : [...picked.groupIds, id];
    renderIdle();
  });
  $('startBtn').disabled = !picked.groupIds.length;
}

function renderRunning(focus) {
  const s = state.session && state.session.end > Date.now() ? state.session : null;
  const pills = [focus.paused ? '<span class="pill">☕ pauza</span>' : '<span class="pill live"><span class="dot"></span>soustředění</span>'];
  if (focus.deep) pills.push('<span class="pill deep">🔒 hluboké</span>');
  focus.sources.filter((x) => x.kind === 'schedule').forEach((x) => pills.push(`<span class="pill">🗓️ ${escapeHtml(x.name)}</span>`));
  $('runPills').innerHTML = pills.join('');
  const C = 490.1, arc = $('ringArc');
  if (s) {
    const left = s.end - Date.now();
    $('timeLeft').textContent = fmtClock(focus.paused ? state.breakUntil - Date.now() : left);
    $('runLabel').textContent = focus.paused ? 'pauza končí za' : 'zbývá';
    arc.style.strokeDashoffset = String(C * (1 - left / (s.end - s.start)));
  } else {
    $('timeLeft').textContent = focus.paused ? fmtClock(state.breakUntil - Date.now()) : '🗓️';
    $('runLabel').textContent = focus.paused ? 'pauza končí za' : 'běží podle plánu';
    arc.style.strokeDashoffset = '0';
  }
  const st = state.config.settings;
  const breaksLeft = s ? s.breaksLeft : st.breaksPerSession;
  $('breakBtn').disabled = focus.deep || focus.paused || breaksLeft <= 0;
  $('breakBtn').textContent = focus.deep ? '🔒 Bez pauz' : focus.paused ? '☕ Pauza běží' : `☕ Pauza ${st.breakMinutes} min (${breaksLeft}×)`;
  show('stopBtn', !!s && !focus.deep);
}

function renderSite() {
  const card = $('siteCard');
  if (!state.config.onboarded || !tabHost) { show('siteCard', false); return; }
  show('siteCard', true);
  const st = siteStatus(state, tabHost);
  const groups = state.config.groups;
  const deep = computeFocus(state).deep;
  const ownGroup = groups.find((g) => g.domains.some((d) => hostMatches(tabHost, d)));
  if (ownGroup) {
    const passLeft = st?.passed ? st.passUntil - Date.now() : 0;
    card.innerHTML = `<div class="row spread label"><span class="eyebrow">Tento web</span><span class="tiny faint">${ownGroup.emoji} ${escapeHtml(ownGroup.name)}</span></div>
      <div class="site">${escapeHtml(tabHost)}</div>
      ${passLeft > 0 ? `<div class="row spread" style="margin-top:8px"><span class="small muted">Pustila jsem tě ještě na ${fmtClock(passLeft)}</span><button class="sm" id="endPass">Odejít hned</button></div>` : ''}
      <div style="margin-top:10px">${levelPickerHtml(ownGroup.id, ownGroup.level, state.config.features)}</div>
      <p class="tiny faint" style="margin-top:6px">${deep ? '🔒 Během hlubokého soustředění nejde měnit.' : escapeHtml(levelMeta(ownGroup.level).short) + ' Platí pro celý seznam.'}</p>`;
    card.querySelectorAll('.lvl').forEach((x) => x.onclick = async () => {
      if (deep) return;
      ownGroup.level = x.dataset.level;
      await saveConfig(state.config);
    });
    const ep = $('endPass');
    if (ep) ep.onclick = async () => { await api.runtime.sendMessage({ type: 'pass-end', host: tabHost }); window.close(); };
  } else {
    card.innerHTML = `<div class="row spread label"><span class="eyebrow">Tento web</span></div>
      <div class="site">${escapeHtml(tabHost)}</div>
      <p class="small muted" style="margin:6px 0 8px">Rozptyluje tě? Přidej ho do seznamu:</p>
      <div class="chips">${groups.map((g) => `<span class="chip" data-add="${g.id}">${g.emoji} ${escapeHtml(g.name)}</span>`).join('')}
      <span class="chip" data-add="__new">＋ Nový seznam</span></div>`;
    card.querySelectorAll('[data-add]').forEach((c) => c.onclick = async () => {
      const domain = cleanDomain(tabHost);
      if (!domain) return;
      let g = groups.find((x) => x.id === c.dataset.add);
      if (!g) { g = newGroup(domain, '🧱', [], defaultLevel(state.config.features)); groups.push(g); }
      g.domains.push(domain);
      await saveConfig(state.config);
    });
  }
}

$('startBtn').onclick = async () => {
  const now = Date.now();
  state.config.lastGroups = picked.groupIds;
  await saveConfig(state.config);
  await api.storage.local.set({
    breakUntil: 0,
    session: { start: now, end: now + picked.minutes * 60000, groupIds: picked.groupIds, deep: $('deep').checked, breaksLeft: state.config.settings.breaksPerSession },
  });
};
$('breakBtn').onclick = async () => {
  const upd = { breakUntil: Date.now() + state.config.settings.breakMinutes * 60000 };
  if (state.session) upd.session = { ...state.session, breaksLeft: state.session.breaksLeft - 1 };
  await api.storage.local.set(upd);
};
$('stopBtn').onclick = async () => {
  if (!confirm('Opravdu ukončit? Za nedokončené soustředění nedostaneš bonus.')) return;
  await api.storage.local.set({ session: null, breakUntil: 0 });
};
$('openDash').onclick = () => { api.runtime.openOptionsPage(); window.close(); };
$('setupBtn').onclick = () => { api.tabs.create({ url: api.runtime.getURL('welcome.html') }); window.close(); };

async function checkPerm() {
  try { show('permWarn', !(await api.permissions.contains({ origins: ['<all_urls>'] }))); } catch { /* nevadí */ }
}
$('grantBtn').onclick = async () => { await api.permissions.request({ origins: ['<all_urls>'] }); checkPerm(); };

(async () => {
  try {
    const [tab] = await api.tabs.query({ active: true, currentWindow: true });
    const url = tab?.url || '';
    tabHost = hostOf(url);
    // Když je karta na bráně Lumi, ukaž web, na který vede.
    if (!tabHost && url.startsWith(api.runtime.getURL('gate.html'))) tabHost = hostOf((url.split('#')[1] || '').replace(/^!/, ''));
  } catch { /* nic */ }
  await render();
  checkPerm();
  setInterval(render, 1000);
  api.storage.onChanged.addListener(() => render());
})();
