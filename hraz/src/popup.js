const $ = (id) => document.getElementById(id);
const show = (id, on) => $(id).classList.toggle('hidden', !on);
const DURATIONS = [15, 25, 45, 60, 90];
let picked = { minutes: 25, groupIds: null };
let state, tabHost = '';

async function render() {
  state = await loadAll();
  const { config, stats } = state;
  const f = config.features;
  const focus = computeFocus(state);

  $('logs').textContent = f.rewards ? fmtLogs(stats.stars) : '';
  show('dam', f.rewards && config.onboarded);
  if (f.rewards) {
    const lvl = levelInfo(stats.stars);
    const key = stats.stars;
    if ($('dam').dataset.k !== String(key)) {
      $('dam').dataset.k = key;
      $('dam').innerHTML = `<div class="cap label"><span><b>${lvl.name}</b></span><span>${lvl.next ? `${lvl.next.at - stats.stars} do: ${lvl.next.name}` : 'hotovo'}</span></div>${damSvg(stats.stars, { w: 372, h: 96, compact: true })}`;
    }
  }

  show('setup', !config.onboarded);
  const running = focus.active;
  show('focusIdle', config.onboarded && f.focus && !running);
  show('focusRun', running);
  if (running) renderRunning(focus); else if (f.focus) renderIdle();

  renderSite();

  const t = today(stats);
  const cells = [[fmtMin(t.distract), 'rozptýlení'], [`${t.resisted}×`, 'odoláno']];
  cells.push(f.focus ? [fmtMin(t.focus), 'soustředění'] : [`${t.opened}×`, 'pokračováno']);
  $('stats').innerHTML = cells.map(([v, l]) => `<div><div class="num">${v}</div><div class="label">${l}</div></div>`).join('');
}

function renderIdle() {
  const groups = state.config.groups;
  if (!picked.groupIds) picked.groupIds = (state.config.lastGroups || groups.map((g) => g.id)).filter((id) => groups.some((g) => g.id === id));
  $('durations').innerHTML = DURATIONS.map((m) => `<button data-m="${m}" class="${m === picked.minutes ? 'on' : ''}">${m < 60 ? m + '′' : m / 60 + 'h'}</button>`).join('');
  $('durations').querySelectorAll('button').forEach((b) => b.onclick = () => { picked.minutes = +b.dataset.m; renderIdle(); });
  $('groups').innerHTML = groups.map((g) => `<span class="chip ${picked.groupIds.includes(g.id) ? 'on' : ''}" data-id="${g.id}">${escapeHtml(g.name)}</span>`).join('') || '<span class="small faint">nejdřív přidej weby</span>';
  $('groups').querySelectorAll('.chip').forEach((c) => c.onclick = () => {
    const id = c.dataset.id;
    picked.groupIds = picked.groupIds.includes(id) ? picked.groupIds.filter((x) => x !== id) : [...picked.groupIds, id];
    renderIdle();
  });
  $('startBtn').disabled = !picked.groupIds.length;
}

function renderRunning(focus) {
  const s = state.session && state.session.end > Date.now() ? state.session : null;
  const tags = [];
  if (focus.paused) tags.push('<span class="tag">pauza</span>');
  else tags.push('<span class="tag live"><span class="dot"></span>běží</span>');
  if (focus.deep) tags.push('<span class="tag deep">hluboké</span>');
  $('runTags').innerHTML = tags.join(' ');
  const sched = focus.sources.find((x) => x.kind === 'schedule');
  if (s) {
    const left = s.end - Date.now();
    $('timeLeft').textContent = fmtClock(focus.paused ? state.breakUntil - Date.now() : left);
    $('runLabel').textContent = focus.paused ? 'Pauza končí za' : 'Soustředění · zbývá';
    $('runBar').style.width = (100 * (1 - left / (s.end - s.start))).toFixed(1) + '%';
  } else {
    $('timeLeft').textContent = focus.paused ? fmtClock(state.breakUntil - Date.now()) : 'Plán';
    $('runLabel').textContent = focus.paused ? 'Pauza končí za' : `Plán · ${sched ? sched.name : ''}`;
    $('runBar').style.width = '100%';
  }
  const st = state.config.settings;
  const breaksLeft = s ? s.breaksLeft : st.breaksPerSession;
  $('breakBtn').disabled = focus.deep || focus.paused || breaksLeft <= 0;
  $('breakBtn').textContent = focus.deep ? 'Bez pauz' : focus.paused ? 'Pauza běží' : `Pauza ${st.breakMinutes} min · ${breaksLeft}×`;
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
    card.innerHTML = `<div class="label"><span>Tento web</span><span>${escapeHtml(ownGroup.name)}</span></div>
      <div class="host">${escapeHtml(tabHost)}</div>
      ${passLeft > 0 ? `<div class="row spread" style="margin-bottom:12px"><span class="small muted">Puštěno ještě na <span class="mono">${fmtClock(passLeft)}</span></span><button class="sm" id="endPass">Odejít hned</button></div>` : ''}
      ${levelPickerHtml(ownGroup.id, ownGroup.level, state.config.features)}
      <p class="tiny faint" style="margin-top:8px">${deep ? 'Během hlubokého soustředění nejde měnit.' : escapeHtml(levelMeta(ownGroup.level).short) + ' Platí pro celý seznam.'}</p>`;
    card.querySelectorAll('.lvl').forEach((x) => x.onclick = async () => {
      if (deep) return;
      ownGroup.level = x.dataset.level;
      await saveConfig(state.config);
    });
    const ep = $('endPass');
    if (ep) ep.onclick = async () => { await api.runtime.sendMessage({ type: 'pass-end', host: tabHost }); window.close(); };
  } else {
    card.innerHTML = `<div class="label"><span>Tento web</span></div>
      <div class="host">${escapeHtml(tabHost)}</div>
      <p class="small muted" style="margin-bottom:10px">Rozptyluje tě? Přidej ho do seznamu:</p>
      <div class="chips">${groups.map((g) => `<span class="chip" data-add="${g.id}">${escapeHtml(g.name)}</span>`).join('')}
      <span class="chip" data-add="__new">+ nový seznam</span></div>`;
    card.querySelectorAll('[data-add]').forEach((c) => c.onclick = async () => {
      const domain = cleanDomain(tabHost);
      if (!domain) return;
      let g = groups.find((x) => x.id === c.dataset.add);
      if (!g) { g = newGroup(domain, '', [], defaultLevel(state.config.features)); groups.push(g); }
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
    // Když je karta na bráně Hráze, ukaž web, na který vede.
    if (!tabHost && url.startsWith(api.runtime.getURL('gate.html'))) tabHost = hostOf((url.split('#')[1] || '').replace(/^!/, ''));
  } catch { /* nic */ }
  await render();
  checkPerm();
  setInterval(render, 1000);
  api.storage.onChanged.addListener(() => render());
})();
