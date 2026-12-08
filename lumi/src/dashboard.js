const $ = (id) => document.getElementById(id);
let state, locked = false, editingSch = null;

const PAGES = [
  { id: 'prehled', name: 'Přehled' },
  { id: 'weby', name: 'Weby' },
  { id: 'plany', name: 'Plány', feature: 'schedules' },
  { id: 'odmeny', name: 'Odměny', feature: 'rewards' },
  { id: 'nastaveni', name: 'Nastavení' },
];

function route() {
  const f = state?.config.features || {};
  const visible = PAGES.filter((p) => !p.feature || f[p.feature]);
  let page = location.hash.slice(1) || 'prehled';
  if (!visible.some((p) => p.id === page)) page = 'prehled';
  $('nav').innerHTML = visible.map((p) => `<a href="#${p.id}" class="${p.id === page ? 'on' : ''}">${p.name}</a>`).join('');
  document.querySelectorAll('[data-page]').forEach((el) => el.classList.toggle('hidden', el.dataset.page !== page));
}
window.addEventListener('hashchange', route);

async function render() {
  state = await loadAll();
  if (!state.config.onboarded) { location.href = 'welcome.html'; return; }
  locked = computeFocus(state).deep;
  $('lockNote').classList.toggle('hidden', !locked);
  route();
  renderOverview();
  if (!editingSch) renderSchedules();
  renderGroups();
  renderRewards();
  renderSettings();
}
async function renderLight() {
  state = await loadAll();
  renderOverview();
  renderRewards();
}

/* ---------- Přehled ---------- */
function renderOverview() {
  const { stats, config } = state;
  const f = config.features;
  const lvl = levelInfo(stats.stars);
  const focus = computeFocus(state);
  $('topMascot').innerHTML = lumiSvg(f.rewards ? lvl.index : 3, 'happy', 36);
  $('topStars').textContent = f.rewards ? `${stats.stars} ⭐` : '';

  const t = today(stats);
  const y = new Date(); y.setDate(y.getDate() - 1);
  const yd = stats.days[dayKey(y)]?.distract || 0;
  const h = new Date().getHours();
  const hello = h < 10 ? 'Dobré ráno' : h < 18 ? 'Ahoj' : 'Dobrý večer';
  const live = focus.active
    ? (focus.paused ? '<span class="pill">☕ Pauza</span>' : `<span class="pill live"><span class="dot"></span>Soustředění běží</span> ${focus.deep ? '<span class="pill deep">🔒 hluboké</span>' : ''}`)
    : '';
  $('hero').innerHTML = `<div class="bob">${lumiSvg(f.rewards ? lvl.index : 3, focus.active && !focus.paused ? 'happy' : 'sleepy', 104)}</div>
    <div class="grow stack gap8">
      <h2>${hello}! ${live}</h2>
      ${f.rewards ? `<div class="row spread small"><span><b>${lvl.name}</b></span><span class="muted">${lvl.next ? `${lvl.next.at - stats.stars} ⭐ do úrovně ${lvl.next.name}` : 'Nejvyšší úroveň'}</span></div>
        <div class="bar gold"><i style="width:${(lvl.progress * 100).toFixed(1)}%"></i></div>` : ''}
      <p class="muted small">${t.resisted ? `Odolání dnes: ${t.resisted}×${t.resisted > 4 ? ', skvělé' : ''}. ` : ''}${focus.active ? '' : f.focus ? 'Soustředění spustíš kliknutím na sovičku v liště.' : 'Web, na kterém právě jsi, přidáš kliknutím na sovičku v liště.'}</p>
    </div>`;

  const diff = t.distract - yd;
  const kpis = [
    { l: 'Na rozptylujících webech dnes', v: fmtMin(t.distract), s: yd || t.distract ? (diff <= 0 ? `o ${fmtMin(-diff)} méně než včera` : `o ${fmtMin(diff)} víc než včera`) : '' },
    { l: 'Odoláno', v: `${t.resisted}×`, s: `pokračováno ${t.opened}×` },
  ];
  if (f.focus) {
    const goal = config.settings.dailyGoal;
    kpis.push({ l: 'Soustředění dnes', v: fmtMin(t.focus), s: t.focus >= goal ? 'cíl splněn 🎉' : `cíl ${fmtMin(goal)}`, bar: Math.min(1, t.focus / goal) });
    kpis.push({ l: 'Série dní se splněným cílem', v: `${streak(stats, goal)} 🔥`, s: `${stats.sessionsDone} soustředění celkem` });
  }
  $('kpis').innerHTML = kpis.map((k) => `<div class="card kpi"><div class="small muted">${k.l}</div><div class="v">${k.v}</div>
    ${k.bar !== undefined ? `<div class="bar" style="margin:6px 0"><i style="width:${k.bar * 100}%"></i></div>` : ''}<div class="tiny faint">${k.s}</div></div>`).join('');

  // týdenní graf
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const s = stats.days[dayKey(d)] || {}; days.push({ d, a: s.distract || 0, b: s.focus || 0 }); }
  const max = Math.max(30, ...days.map((x) => Math.max(x.a, f.focus ? x.b : 0)));
  const W = 700, H = 170, slot = W / 7, bw = f.focus ? 22 : 36;
  const bars = days.map((x, i) => {
    const cx = i * slot + slot / 2;
    const ha = (x.a / max) * (H - 40), hb = (x.b / max) * (H - 40);
    const isToday = i === 6;
    return `${f.focus ? `<rect x="${cx - bw - 2}" y="${H - 22 - ha}" width="${bw}" height="${Math.max(ha, 2)}" rx="6" fill="#ff7b8b" opacity=".75"/>
      <rect x="${cx + 2}" y="${H - 22 - hb}" width="${bw}" height="${Math.max(hb, 2)}" rx="6" fill="#8b78ff"/>`
      : `<rect x="${cx - bw / 2}" y="${H - 22 - ha}" width="${bw}" height="${Math.max(ha, 2)}" rx="7" fill="#8b78ff"/>`}
      <text x="${cx}" y="${H - 4}" text-anchor="middle" fill="${isToday ? '#f4f2ff' : '#6c6890'}" font-size="12" font-weight="${isToday ? 700 : 500}">${isToday ? 'Dnes' : LUMI.DAY_NAMES[x.d.getDay()]}</text>`;
  }).join('');
  $('week').innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Minuty za posledních 7 dní">${bars}</svg>`;
  $('legend').innerHTML = f.focus ? '<span><i style="background:#ff7b8b"></i>rozptylování</span><span><i style="background:#8b78ff"></i>soustředění</span>' : '<span><i style="background:#8b78ff"></i>minuty na rozptylujících webech</span>';

  const rows = config.groups.map((g) => ({ g, used: t.usage[g.id] || 0, opens: t.opens[g.id] || 0 }));
  const maxU = Math.max(1, ...rows.map((r) => g_limit(r.g) || r.used));
  $('byGroup').innerHTML = rows.length ? rows.map(({ g, used, opens }) => {
    const lim = g_limit(g);
    const pct = lim ? used / lim : used / maxU;
    return `<div class="usage-row"><span>${g.emoji} ${escapeHtml(g.name)}</span>
      <div class="bar ${lim && pct >= .8 ? 'warn' : ''}"><i style="width:${Math.min(100, pct * 100)}%"></i></div>
      <span class="small muted" style="text-align:right">${used}${lim ? ` / ${lim}` : ''} min</span></div>
      <div class="tiny faint" style="margin:-6px 0 4px">${levelMeta(g.level).icon} ${levelMeta(g.level).name} · otevřeno ${opens}×</div>`;
  }).join('') : '<p class="muted small">Zatím žádné weby.</p>';
}
function g_limit(g) { return g.level === 'limit' ? g.limitMin : 0; }

/* ---------- Weby ---------- */
function renderGroups() {
  const cfg = state.config;
  const t = today(state.stats);
  const dis = locked ? 'disabled' : '';
  const focusedInput = document.activeElement?.dataset?.addTo;
  $('groupList').innerHTML = cfg.groups.map((g) => `
    <div class="card group" data-g="${g.id}">
      <div class="row spread" style="margin-bottom:14px">
        <div class="row gap8 grow"><input class="emo" value="${escapeHtml(g.emoji)}" data-emoji="${g.id}" ${dis}><input class="name grow" value="${escapeHtml(g.name)}" data-name="${g.id}" ${dis}></div>
        <span class="tiny faint">dnes ${t.usage[g.id] || 0} min · ${t.opens[g.id] || 0}×</span>
        <button class="text sm" data-gdel="${g.id}" ${dis} title="Smazat seznam">Smazat</button>
      </div>
      ${levelPickerHtml(g.id, g.level, cfg.features)}
      <p class="tiny faint" style="margin:8px 0 0">${escapeHtml(levelMeta(g.level).short)}${cfg.features.focus ? ' Během soustředění se zavře úplně.' : ''}</p>
      ${g.level === 'limit' ? `<div class="row wrap-row small gap12" style="margin-top:12px">
        <label class="row">Limit <input type="number" min="1" max="720" value="${g.limitMin}" data-lim="${g.id}" ${dis}> min denně</label>
        <label class="row">nejvýš <input type="number" min="0" max="200" value="${g.limitOpens}" data-lop="${g.id}" ${dis}> otevření <span class="faint">(0 = bez omezení)</span></label></div>` : ''}
      <div class="domains" style="margin-top:14px">${g.domains.map((d) => `<span class="domain">${escapeHtml(d)}<button data-rm="${g.id}|${d}" ${dis} title="Odebrat">×</button></span>`).join('') || '<span class="small faint">Zatím prázdné</span>'}</div>
      <div class="row" style="margin-top:10px"><input type="text" class="grow" placeholder="Přidat web, např. 9gag.com" data-add-to="${g.id}" ${dis}><button data-addbtn="${g.id}" ${dis}>Přidat</button></div>
    </div>`).join('') || '<div class="card muted">Zatím žádný seznam.</div>';
  if (focusedInput) document.querySelector(`[data-add-to="${focusedInput}"]`)?.focus();

  const groups = cfg.groups;
  const byId = (id) => groups.find((x) => x.id === id);
  const save = () => saveConfig(cfg);
  const addDomain = async (gid) => {
    const inp = document.querySelector(`[data-add-to="${gid}"]`);
    const entries = inp.value.split(/[\s,]+/).map(cleanDomain).filter(Boolean);
    if (!entries.length) { inp.style.borderColor = 'var(--danger)'; return; }
    const g = byId(gid); g.domains = [...new Set([...g.domains, ...entries])]; await save();
  };
  document.querySelectorAll('[data-picker] .lvl').forEach((x) => x.onclick = () => { if (locked) return; byId(x.parentElement.dataset.picker).level = x.dataset.level; save(); });
  document.querySelectorAll('[data-addbtn]').forEach((b) => b.onclick = () => addDomain(b.dataset.addbtn));
  document.querySelectorAll('[data-add-to]').forEach((i) => i.onkeydown = (e) => { if (e.key === 'Enter') addDomain(i.dataset.addTo); });
  document.querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => { const [gid, d] = b.dataset.rm.split('|'); const g = byId(gid); g.domains = g.domains.filter((x) => x !== d); save(); });
  document.querySelectorAll('[data-name]').forEach((i) => i.onchange = () => { byId(i.dataset.name).name = i.value.trim() || 'Seznam'; save(); });
  document.querySelectorAll('[data-emoji]').forEach((i) => i.onchange = () => { byId(i.dataset.emoji).emoji = i.value.trim() || '🧱'; save(); });
  document.querySelectorAll('[data-lim]').forEach((i) => i.onchange = () => { byId(i.dataset.lim).limitMin = Math.max(1, +i.value || 30); save(); });
  document.querySelectorAll('[data-lop]').forEach((i) => i.onchange = () => { byId(i.dataset.lop).limitOpens = Math.max(0, +i.value || 0); save(); });
  document.querySelectorAll('[data-gdel]').forEach((b) => b.onclick = () => {
    if (!confirm('Smazat celý seznam?')) return;
    cfg.groups = groups.filter((x) => x.id !== b.dataset.gdel); save();
  });
}
$('addGroup').onclick = async () => {
  if (locked) return;
  state.config.groups.push(newGroup('Nový seznam', '🧱', [], defaultLevel(state.config.features)));
  await saveConfig(state.config);
};

/* ---------- Plány ---------- */
const WEEK = [1, 2, 3, 4, 5, 6, 0];
function renderSchedules() {
  const sch = state.config.schedules;
  const dis = locked ? 'disabled' : '';
  $('schList').innerHTML = sch.length ? sch.map((s) => {
    const days = WEEK.filter((d) => s.days.includes(d)).map((d) => LUMI.DAY_NAMES[d]).join(' ');
    const groups = s.groupIds.map((id) => state.config.groups.find((g) => g.id === id)?.emoji).filter(Boolean).join(' ');
    return `<div class="sch"><div><b>${escapeHtml(s.name)}</b> ${scheduleActive(s) ? '<span class="pill live"><span class="dot"></span>běží</span>' : ''} ${s.deep ? '<span class="pill deep">🔒</span>' : ''}
      <div class="small muted">${days} · ${s.start}–${s.end} · ${groups}</div></div>
      <div class="row"><label class="switch"><input type="checkbox" data-toggle="${s.id}" ${s.enabled ? 'checked' : ''} ${dis}></label>
      <button class="text sm" data-edit="${s.id}" ${dis}>Upravit</button><button class="text sm" data-del="${s.id}" ${dis}>Smazat</button></div></div>`;
  }).join('') : '<p class="muted">Zatím žádný plán. Třeba „Škola“: Po–Pá 8:00–14:00.</p>';
  document.querySelectorAll('[data-toggle]').forEach((el) => el.onchange = () => { sch.find((x) => x.id === el.dataset.toggle).enabled = el.checked; saveConfig(state.config); });
  document.querySelectorAll('[data-del]').forEach((el) => el.onclick = () => { if (!confirm('Smazat plán?')) return; state.config.schedules = sch.filter((x) => x.id !== el.dataset.del); saveConfig(state.config); });
  document.querySelectorAll('[data-edit]').forEach((el) => el.onclick = () => openSchEditor(sch.find((x) => x.id === el.dataset.edit)));
}
function openSchEditor(s) {
  editingSch = s ? structuredClone(s) : { id: uid(), name: '', days: [1, 2, 3, 4, 5], start: '08:00', end: '14:00', groupIds: state.config.groups.map((g) => g.id), deep: false, enabled: true, isNew: true };
  $('schEditor').classList.remove('hidden');
  $('schEditTitle').textContent = s ? 'Upravit plán' : 'Nový plán';
  $('sName').value = editingSch.name; $('sStart').value = editingSch.start; $('sEnd').value = editingSch.end; $('sDeep').checked = !!editingSch.deep;
  $('sDays').innerHTML = WEEK.map((d) => `<span class="chip ${editingSch.days.includes(d) ? 'on' : ''}" data-d="${d}">${LUMI.DAY_NAMES[d]}</span>`).join('');
  $('sGroups').innerHTML = state.config.groups.map((g) => `<span class="chip ${editingSch.groupIds.includes(g.id) ? 'on' : ''}" data-id="${g.id}">${g.emoji} ${escapeHtml(g.name)}</span>`).join('');
  document.querySelectorAll('#sDays .chip, #sGroups .chip').forEach((c) => c.onclick = () => c.classList.toggle('on'));
  $('schEditor').scrollIntoView({ behavior: 'smooth' });
}
$('addSch').onclick = () => { if (!locked) openSchEditor(null); };
$('sCancel').onclick = () => { editingSch = null; $('schEditor').classList.add('hidden'); };
$('sSave').onclick = async () => {
  const s = editingSch;
  s.name = $('sName').value.trim() || 'Plán';
  s.start = $('sStart').value; s.end = $('sEnd').value; s.deep = $('sDeep').checked;
  s.days = [...document.querySelectorAll('#sDays .chip.on')].map((c) => +c.dataset.d);
  s.groupIds = [...document.querySelectorAll('#sGroups .chip.on')].map((c) => c.dataset.id);
  if (!s.days.length) return alert('Vyber aspoň jeden den.');
  if (!s.groupIds.length) return alert('Vyber aspoň jeden seznam.');
  const isNew = s.isNew; delete s.isNew;
  state.config.schedules = isNew ? [...state.config.schedules, s] : state.config.schedules.map((x) => x.id === s.id ? s : x);
  editingSch = null;
  $('schEditor').classList.add('hidden');
  await saveConfig(state.config);
};

/* ---------- Odměny ---------- */
function renderRewards() {
  const stars = state.stats.stars;
  const lvl = levelInfo(stars);
  $('path').innerHTML = LEVELS.map((l, i) => `<div class="step ${i === lvl.index ? 'cur' : ''} ${i > lvl.index ? 'locked' : ''}">
    ${lumiSvg(i, 'happy', 72)}<div class="small"><b>${l.name}</b></div><div class="tiny faint">${l.at} ⭐</div></div>`).join('');
  $('skyCount').textContent = `${CONSTELLATIONS.filter((c) => stars >= c.cost).length} / ${CONSTELLATIONS.length} souhvězdí`;
  $('constellations').innerHTML = CONSTELLATIONS.map((c) => {
    const on = stars >= c.cost;
    return `<div class="card const ${on ? '' : 'locked'}">${constellationSvg(c, on, 96)}<div class="small"><b>${on ? c.name : '???'}</b></div>
      <div class="tiny faint">${on ? 'odemčeno' : `ještě ${c.cost - stars} ⭐`}</div></div>`;
  }).join('');
}

/* ---------- Nastavení ---------- */
function renderSettings() {
  const cfg = state.config, f = cfg.features, st = cfg.settings;
  const dis = locked ? 'disabled' : '';
  $('featureList').innerHTML = FEATURES.map((x) => `<label class="switch set-row"><span><b>${x.icon} ${x.name}</b><br><span class="small muted">${x.desc}</span></span>
    <input type="checkbox" data-feat="${x.id}" ${f[x.id] ? 'checked' : ''} ${dis}></label>`).join('');
  document.querySelectorAll('[data-feat]').forEach((i) => i.onchange = () => { f[i.dataset.feat] = i.checked; saveConfig(cfg); });
  $('setBreath').classList.toggle('hidden', !f.friction);
  $('setFocus').classList.toggle('hidden', !f.focus);
  const bind = (id, key, min, max) => {
    const el = $(id);
    if (document.activeElement !== el) el.value = st[key];
    el.disabled = locked;
    el.onchange = () => { st[key] = Math.min(max, Math.max(min, +el.value || min)); saveConfig(cfg); };
  };
  bind('bBase', 'breathBase', 0, 60); bind('bStep', 'breathStep', 0, 30); bind('bMax', 'breathMax', 1, 120);
  bind('setGoal', 'dailyGoal', 10, 900); bind('setBreak', 'breakMinutes', 1, 60); bind('setBreaks', 'breaksPerSession', 0, 20);
  $('rerun').disabled = locked;
  $('donate').innerHTML = LUMI.DONATE_URL
    ? `<a class="btn" style="background:var(--gold);color:#231d45" href="${escapeHtml(LUMI.DONATE_URL)}" target="_blank" rel="noopener">💛 Přispět dobrovolně</a>`
    : '<p class="small faint">Odkaz na příspěvek zatím není nastavený.</p>';
}
$('rerun').onclick = () => { location.href = 'welcome.html'; };
$('exportBtn').onclick = async () => {
  const data = await api.storage.local.get(['config', 'stats']);
  const blob = new Blob([JSON.stringify({ app: 'lumi', version: 2, data }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `lumi-zaloha-${dayKey()}.json`; a.click();
};
$('importFile').onchange = async (e) => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const j = JSON.parse(await file.text());
    if (j.app !== 'lumi') throw new Error('tohle není záloha Lumi');
    if (locked) throw new Error('během hlubokého soustředění to nejde');
    await api.storage.local.set({ config: j.data.config, stats: j.data.stats });
    alert('Záloha nahrána ✓');
  } catch (err) { alert('Nepodařilo se nahrát: ' + err.message); }
};

// Změna samotných statistik (každou minutu) nepřekresluje formuláře, aby se nesmazalo rozepsané.
api.storage.onChanged.addListener((changes) => {
  if (Object.keys(changes).every((k) => k === 'stats' || k === 'passes')) renderLight(); else render();
});
render();
setInterval(renderLight, 30000);
