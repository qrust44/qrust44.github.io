const $ = (id) => document.getElementById(id);
let state, locked = false, editingSch = null;

// hvězdy na pozadí
for (let i = 0; i < 80; i++) {
  const s = document.createElement('i');
  s.style.left = Math.random() * 100 + '%'; s.style.top = Math.random() * 100 + '%';
  s.style.animationDelay = (Math.random() * 3).toFixed(2) + 's';
  $('sky').appendChild(s);
}

function route() {
  let page = location.hash.slice(1) || 'prehled';
  if (page === 'vitej') { $('welcome').classList.remove('hidden'); page = 'prehled'; }
  document.querySelectorAll('[data-page]').forEach((el) => el.classList.toggle('hidden', el.dataset.page !== page));
  document.querySelectorAll('nav a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + page));
}
window.addEventListener('hashchange', route);

async function render() {
  state = await loadAll();
  const block = computeBlock(state);
  locked = block.deep;
  renderOverview(block);
  if (!editingSch) renderSchedules();
  renderGroups();
  renderRewards();
  renderSettings();
}

/* ---------- Přehled ---------- */
function renderOverview(block) {
  const { stats, config } = state;
  const lvl = levelInfo(stats.stars);
  $('topMascot').innerHTML = lumiSvg(lvl.index, 'happy', 44);
  $('topStars').textContent = `${stats.stars} ⭐`;
  $('heroMascot').innerHTML = lumiSvg(lvl.index, block.active && !block.paused ? 'happy' : 'sleepy', 130);
  $('heroLevel').textContent = `Lumi · ${lvl.name}`;
  $('heroBar').style.width = (lvl.progress * 100).toFixed(1) + '%';
  $('heroNext').textContent = lvl.next ? `Ještě ${lvl.next.at - stats.stars} ⭐ do úrovně ${lvl.next.name}` : 'Lumi dosáhla nejvyšší úrovně!';
  $('heroLive').innerHTML = block.active
    ? (block.paused ? '<span class="pill">☕ Probíhá pauza</span>' : `<span class="pill live">● Právě se soustředíš</span> ${block.deep ? '<span class="pill deep">🔒 hluboké</span>' : ''}`)
    : '<span class="muted">Lumi teď odpočívá. Soustředění spustíš kliknutím na ikonku sovy na liště.</span>';

  const t = today(stats);
  const goal = config.settings.dailyGoal;
  $('kToday').textContent = fmtMin(t.focus);
  $('kGoal').style.width = Math.min(100, (t.focus / goal) * 100) + '%';
  $('kGoalTxt').textContent = t.focus >= goal ? 'Denní cíl splněn! 🎉' : `Cíl: ${fmtMin(goal)}`;
  $('kStreak').textContent = `${streak(stats, goal)} 🔥`;
  $('kBlocked').textContent = `${t.blocked}×`;
  const total = Object.values(stats.days).reduce((a, d) => a + d.focus, 0);
  $('kTotal').textContent = fmtMin(total);
  $('kSessions').textContent = `${stats.sessionsDone} dokončených soustředění · nejdelší ${fmtMin(stats.longest || 0)}`;

  // týdenní graf
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push({ d, v: stats.days[dayKey(d)]?.focus || 0 }); }
  const max = Math.max(goal, ...days.map((x) => x.v));
  const W = 640, H = 180, bw = 56, gap = (W - bw * 7) / 6;
  const goalY = H - 24 - (goal / max) * (H - 50);
  const bars = days.map((x, i) => {
    const h = (x.v / max) * (H - 50);
    const xPos = i * (bw + gap);
    return `<rect x="${xPos}" y="${H - 24 - h}" width="${bw}" height="${Math.max(h, 2)}" rx="8" fill="${x.v >= goal ? '#ffd36b' : '#8f7cff'}"/>
      <text x="${xPos + bw / 2}" y="${H - 6}" text-anchor="middle" fill="#a9a4d0" font-size="12">${LUMI.DAY_NAMES[x.d.getDay()]}</text>
      ${x.v ? `<text x="${xPos + bw / 2}" y="${H - 30 - h}" text-anchor="middle" fill="#f1eefe" font-size="11">${x.v}</text>` : ''}`;
  }).join('');
  $('week').innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Minuty soustředění za posledních 7 dní">
    <line x1="0" x2="${W}" y1="${goalY}" y2="${goalY}" stroke="#ffd36b" stroke-dasharray="4 4" opacity=".5"/>${bars}</svg>`;
  $('weekSum').textContent = `celkem ${fmtMin(days.reduce((a, x) => a + x.v, 0))} · minuty za den`;
}

/* ---------- Plány ---------- */
function groupChips(container, selected) {
  container.innerHTML = state.config.groups.map((g) => `<span class="chip ${selected.includes(g.id) ? 'on' : ''}" data-id="${g.id}">${g.emoji} ${escapeHtml(g.name)}</span>`).join('');
  container.querySelectorAll('.chip').forEach((c) => c.onclick = () => c.classList.toggle('on'));
}
function renderSchedules() {
  const list = $('schList');
  const sch = state.config.schedules;
  if (!sch.length) { list.innerHTML = '<p class="muted">Zatím žádný plán.</p>'; return; }
  list.innerHTML = sch.map((s) => {
    const live = scheduleActive(s);
    const days = [1, 2, 3, 4, 5, 6, 0].filter((d) => s.days.includes(d)).map((d) => LUMI.DAY_NAMES[d]).join(' ');
    const groups = s.mode === 'allow' ? 'jen povolené stránky' : s.groupIds.map((id) => state.config.groups.find((g) => g.id === id)?.name).filter(Boolean).join(', ');
    return `<div class="item"><div><b>${escapeHtml(s.name)}</b> ${live ? '<span class="pill live">● běží</span>' : ''} ${s.deep ? '<span class="pill deep">🔒</span>' : ''}
      <div class="small muted">${days} · ${s.start}–${s.end} · ${escapeHtml(groups)}</div></div>
      <div class="row"><label class="switch"><input type="checkbox" data-toggle="${s.id}" ${s.enabled ? 'checked' : ''} ${locked ? 'disabled' : ''}></label>
      <button class="icon ghost" data-edit="${s.id}" ${locked ? 'disabled' : ''}>Upravit</button>
      <button class="icon danger" data-del="${s.id}" ${locked ? 'disabled' : ''}>Smazat</button></div></div>`;
  }).join('') + (locked ? '<p class="small muted">🔒 Během hlubokého soustředění nejde plány měnit.</p>' : '');
  list.querySelectorAll('[data-toggle]').forEach((el) => el.onchange = async () => { const s = sch.find((x) => x.id === el.dataset.toggle); s.enabled = el.checked; await saveConfig(state.config); });
  list.querySelectorAll('[data-del]').forEach((el) => el.onclick = async () => { if (!confirm('Smazat plán?')) return; state.config.schedules = sch.filter((x) => x.id !== el.dataset.del); await saveConfig(state.config); });
  list.querySelectorAll('[data-edit]').forEach((el) => el.onclick = () => openSchEditor(sch.find((x) => x.id === el.dataset.edit)));
}
function openSchEditor(s) {
  editingSch = s || { id: uid(), name: '', days: [1, 2, 3, 4, 5], start: '08:00', end: '16:00', groupIds: state.config.groups.slice(0, 1).map((g) => g.id), mode: 'block', deep: false, enabled: true, isNew: true };
  $('schEditor').classList.remove('hidden');
  $('schEditTitle').textContent = s ? 'Upravit plán' : 'Nový plán';
  $('sName').value = editingSch.name;
  $('sStart').value = editingSch.start; $('sEnd').value = editingSch.end;
  $('sAllow').checked = editingSch.mode === 'allow'; $('sDeep').checked = !!editingSch.deep;
  $('sDays').innerHTML = [1, 2, 3, 4, 5, 6, 0].map((d) => `<span class="chip ${editingSch.days.includes(d) ? 'on' : ''}" data-d="${d}">${LUMI.DAY_NAMES[d]}</span>`).join('');
  $('sDays').querySelectorAll('.chip').forEach((c) => c.onclick = () => c.classList.toggle('on'));
  groupChips($('sGroups'), editingSch.groupIds);
  $('schEditor').scrollIntoView({ behavior: 'smooth' });
}
$('addSch').onclick = () => { if (!locked) openSchEditor(null); };
$('sCancel').onclick = () => { editingSch = null; $('schEditor').classList.add('hidden'); render(); };
$('sSave').onclick = async () => {
  const s = editingSch;
  s.name = $('sName').value.trim() || 'Plán';
  s.start = $('sStart').value; s.end = $('sEnd').value;
  s.days = [...$('sDays').querySelectorAll('.chip.on')].map((c) => +c.dataset.d);
  s.groupIds = [...$('sGroups').querySelectorAll('.chip.on')].map((c) => c.dataset.id);
  s.mode = $('sAllow').checked ? 'allow' : 'block';
  s.deep = $('sDeep').checked;
  if (!s.days.length) return alert('Vyber aspoň jeden den.');
  if (s.mode === 'block' && !s.groupIds.length) return alert('Vyber aspoň jeden seznam stránek.');
  if (s.isNew) { delete s.isNew; state.config.schedules.push(s); }
  else state.config.schedules = state.config.schedules.map((x) => x.id === s.id ? s : x);
  editingSch = null;
  $('schEditor').classList.add('hidden');
  await saveConfig(state.config);
};

/* ---------- Seznamy ---------- */
function renderGroups() {
  const active = document.activeElement?.dataset?.addTo;
  $('groupList').innerHTML = state.config.groups.map((g) => `
    <div class="item" style="display:block">
      <div class="row spread">
        <div class="row"><input type="text" value="${escapeHtml(g.emoji)}" data-emoji="${g.id}" style="width:52px;text-align:center" ${locked ? 'disabled' : ''}>
          <input type="text" value="${escapeHtml(g.name)}" data-name="${g.id}" ${locked ? 'disabled' : ''}></div>
        <button class="icon danger" data-gdel="${g.id}" ${locked ? 'disabled' : ''}>Smazat seznam</button>
      </div>
      <div class="domains">${g.domains.map((d) => `<span class="dom">${escapeHtml(d)}<button data-rm="${g.id}|${d}" ${locked ? 'disabled' : ''} title="Odebrat">×</button></span>`).join('') || '<span class="muted small">Prázdný seznam</span>'}</div>
      <div class="row" style="margin-top:8px"><input type="text" placeholder="přidat doménu…" data-add-to="${g.id}" ${locked ? 'disabled' : ''}><button data-addbtn="${g.id}" ${locked ? 'disabled' : ''}>Přidat</button></div>
    </div>`).join('') + (locked ? '<p class="small muted">🔒 Během hlubokého soustředění nejde seznamy měnit.</p>' : '');
  if (active) document.querySelector(`[data-add-to="${active}"]`)?.focus();

  const groups = state.config.groups;
  const addDomain = async (gid) => {
    const inp = document.querySelector(`[data-add-to="${gid}"]`);
    const entries = inp.value.split(/[\s,]+/).map(cleanDomain).filter(Boolean);
    if (!entries.length) { inp.style.borderColor = 'var(--danger)'; return; }
    const g = groups.find((x) => x.id === gid);
    g.domains = [...new Set([...g.domains, ...entries])];
    await saveConfig(state.config);
  };
  document.querySelectorAll('[data-addbtn]').forEach((b) => b.onclick = () => addDomain(b.dataset.addbtn));
  document.querySelectorAll('[data-add-to]').forEach((i) => i.onkeydown = (e) => { if (e.key === 'Enter') addDomain(i.dataset.addTo); });
  document.querySelectorAll('[data-rm]').forEach((b) => b.onclick = async () => {
    const [gid, d] = b.dataset.rm.split('|');
    const g = groups.find((x) => x.id === gid); g.domains = g.domains.filter((x) => x !== d);
    await saveConfig(state.config);
  });
  document.querySelectorAll('[data-name]').forEach((i) => i.onchange = async () => { groups.find((x) => x.id === i.dataset.name).name = i.value.trim() || 'Seznam'; await saveConfig(state.config); });
  document.querySelectorAll('[data-emoji]').forEach((i) => i.onchange = async () => { groups.find((x) => x.id === i.dataset.emoji).emoji = i.value.trim() || '🧱'; await saveConfig(state.config); });
  document.querySelectorAll('[data-gdel]').forEach((b) => b.onclick = async () => {
    if (!confirm('Smazat celý seznam?')) return;
    state.config.groups = groups.filter((x) => x.id !== b.dataset.gdel);
    await saveConfig(state.config);
  });

  $('allowList').innerHTML = state.config.allowList.map((d) => `<span class="dom">${escapeHtml(d)}<button data-arm="${d}" ${locked ? 'disabled' : ''}>×</button></span>`).join('') || '<span class="muted small">Zatím nic</span>';
  document.querySelectorAll('[data-arm]').forEach((b) => b.onclick = async () => { state.config.allowList = state.config.allowList.filter((x) => x !== b.dataset.arm); await saveConfig(state.config); });
}
$('addGroup').onclick = async () => {
  if (locked) return;
  state.config.groups.push({ id: uid(), name: 'Nový seznam', emoji: '🧱', domains: [] });
  await saveConfig(state.config);
};
const addAllow = async () => {
  const entries = $('allowInput').value.split(/[\s,]+/).map(cleanDomain).filter(Boolean);
  if (!entries.length) return;
  state.config.allowList = [...new Set([...state.config.allowList, ...entries])];
  $('allowInput').value = '';
  await saveConfig(state.config);
};
$('allowAdd').onclick = addAllow;
$('allowInput').onkeydown = (e) => { if (e.key === 'Enter') addAllow(); };

/* ---------- Odměny ---------- */
function renderRewards() {
  const stars = state.stats.stars;
  const lvl = levelInfo(stars);
  $('path').innerHTML = LEVELS.map((l, i) => `<div class="step ${i === lvl.index ? 'cur' : ''} ${i > lvl.index ? 'locked' : ''}">
    ${lumiSvg(i, 'happy', 80)}<div><b>${l.name}</b></div><div class="small muted">${l.at} ⭐</div></div>`).join('');
  const unlocked = CONSTELLATIONS.filter((c) => stars >= c.cost).length;
  $('skyCount').textContent = `${unlocked} / ${CONSTELLATIONS.length} souhvězdí`;
  $('constellations').innerHTML = CONSTELLATIONS.map((c) => {
    const on = stars >= c.cost;
    return `<div class="card const ${on ? '' : 'locked'}">${constellationSvg(c, on)}<div><b>${on ? c.name : '???'}</b></div>
      <div class="small muted">${on ? 'odemčeno ✨' : `${c.cost - stars} ⭐ do odemčení`}</div></div>`;
  }).join('');
}

/* ---------- Nastavení ---------- */
let settingsFilled = false;
function renderSettings() {
  if (!settingsFilled) {
    const st = state.config.settings;
    $('setGoal').value = st.dailyGoal; $('setBreak').value = st.breakMinutes; $('setBreaks').value = st.breaksPerSession;
    settingsFilled = true;
  }
  $('donate').innerHTML = LUMI.DONATE_URL
    ? `<a class="btn gold" style="background:var(--gold);color:#2b2350" href="${escapeHtml(LUMI.DONATE_URL)}" target="_blank" rel="noopener">💛 Přispět dobrovolně</a>`
    : '<p class="small muted">Odkaz na příspěvek zatím není nastavený.</p>';
}
$('setSave').onclick = async () => {
  if (locked) { $('setMsg').textContent = '🔒 Během hlubokého soustředění nejde měnit.'; return; }
  const st = state.config.settings;
  st.dailyGoal = Math.max(10, +$('setGoal').value || 120);
  st.breakMinutes = Math.max(1, +$('setBreak').value || 5);
  st.breaksPerSession = Math.max(0, +$('setBreaks').value || 0);
  await saveConfig(state.config);
  $('setMsg').textContent = 'Uloženo ✓';
  setTimeout(() => $('setMsg').textContent = '', 2000);
};
$('exportBtn').onclick = async () => {
  const data = await api.storage.local.get(null);
  const blob = new Blob([JSON.stringify({ app: 'lumi', version: 1, data }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `lumi-zaloha-${dayKey()}.json`; a.click();
};
$('importFile').onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    if (j.app !== 'lumi') throw new Error('není to záloha Lumi');
    if (locked) throw new Error('během hlubokého soustředění nejde nahrát zálohu');
    const { config, stats } = j.data;
    await api.storage.local.set({ config, stats });
    alert('Záloha nahrána ✓');
  } catch (err) { alert('Nepodařilo se nahrát: ' + err.message); }
};

async function renderLight() {
  state = await loadAll();
  renderOverview(computeBlock(state));
  renderRewards();
}
// Změna statistik (každou minutu) nepřekresluje formuláře, aby se nesmazalo rozepsané.
api.storage.onChanged.addListener((changes) => {
  if (Object.keys(changes).every((k) => k === 'stats')) renderLight(); else render();
});
route();
render();
setInterval(renderLight, 30000);
