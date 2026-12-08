/* Úvodní průvodce: co chceš používat → které weby → jak přísně. */
const $ = (id) => document.getElementById(id);
let state;
let step = 0;
const pick = {
  features: { friction: true, limits: false, block: true, focus: true, schedules: false, rewards: true },
  sites: new Set(),
  custom: [],
  catLevel: {},
  catLimit: {},
};
const STEPS = ['intro', 'features', 'sites', 'levels', 'done'];

function protective() { const f = pick.features; return f.friction || f.limits || f.block || f.focus; }
function categoriesInUse() {
  const cats = siteCatalog().map((c) => ({ ...c, chosen: [...pick.sites].filter((s) => c.sites.includes(s)) })).filter((c) => c.chosen.length);
  if (pick.custom.length) cats.push({ id: 'custom', name: t('cat.custom'), chosen: pick.custom });
  return cats;
}

function render() {
  $('back').textContent = t('w.back');
  $('back').style.visibility = step === 0 || step === STEPS.length - 1 ? 'hidden' : 'visible';
  $('err').classList.add('hidden');
  $('langs').innerHTML = step === 0 ? langSwitchHtml() : '';
  $('langs').querySelectorAll('[data-lang]').forEach((b) => b.onclick = async () => {
    renameDefaultGroups(state.config, LANG, b.dataset.lang);
    setLang(b.dataset.lang);
    state.config.settings.lang = b.dataset.lang;
    await saveConfig(state.config);
    render();
  });
  const el = $('step');
  el.classList.remove('fade'); void el.offsetWidth; el.classList.add('fade');
  ({ intro, features, sites, levels, done })[STEPS[step]](el);
  pxAll();
}

let heroDam = null;
function intro(el) {
  el.innerHTML = `
    <h1>${t('w.title')}</h1>
    <p class="lead">${t('w.lead')}</p>
    <div class="hero-dam" id="hero"></div>
    <p class="small faint">${t('w.note')}</p>`;
  // ukázková hráz se postaví od nuly
  heroDam = mountDam($('hero'), 900, { p: 3, h: 240, intro: true });
  $('next').textContent = t('w.start');
}

function features(el) {
  el.innerHTML = `
    <h1>${t('w.featTitle')}</h1>
    <p class="lead">${t('w.featLead')}</p>
    <div class="opts">${FEATURES.map((f) => `<div class="opt pxbox ${pick.features[f.id] ? 'on' : ''}" data-f="${f.id}">
      <span><b>${t(`f.${f.id}`)}</b><span class="muted small">${t(`f.${f.id}.d`)}</span></span><span class="box"></span></div>`).join('')}</div>`;
  el.querySelectorAll('[data-f]').forEach((c) => c.onclick = () => { pick.features[c.dataset.f] = !pick.features[c.dataset.f]; c.classList.toggle('on'); });
  $('next').textContent = t('w.next');
}

function sites(el) {
  el.innerHTML = `
    <h1>${t('w.sitesTitle')}</h1>
    <p class="lead">${t('w.sitesLead')}</p>
    ${siteCatalog().map((c) => `<div class="cat"><div class="label">${c.name}</div>
      <div class="chips">${c.sites.map((s) => `<span class="chip ${pick.sites.has(s) ? 'on' : ''}" data-s="${s}">${s}</span>`).join('')}</div></div>`).join('')}
    <div class="cat"><div class="label">${t('w.custom')}</div>
      <div class="chips" style="margin-bottom:${pick.custom.length ? 10 : 0}px">${pick.custom.map((d) => `<span class="chip on" data-c="${d}">${d} ×</span>`).join('')}</div>
      <div class="row"><input type="text" id="customIn" placeholder="${t('w.customPh')}" class="grow"><button id="customAdd">${t('add')}</button></div>
    </div>`;
  el.querySelectorAll('[data-s]').forEach((c) => c.onclick = () => { const s = c.dataset.s; pick.sites.has(s) ? pick.sites.delete(s) : pick.sites.add(s); c.classList.toggle('on'); });
  el.querySelectorAll('[data-c]').forEach((c) => c.onclick = () => { pick.custom = pick.custom.filter((x) => x !== c.dataset.c); sites(el); });
  const add = () => {
    const ds = $('customIn').value.split(/[\s,]+/).map(cleanDomain).filter(Boolean);
    if (!ds.length) { $('customIn').style.setProperty('--bc', 'var(--danger)'); return; }
    pick.custom = [...new Set([...pick.custom, ...ds])]; sites(el); $('customIn').focus();
  };
  $('customAdd').onclick = add;
  $('customIn').onkeydown = (e) => { if (e.key === 'Enter') add(); };
  $('next').textContent = t('w.next');
}

function levels(el) {
  const f = pick.features;
  const cats = categoriesInUse();
  const def = defaultLevel(f);
  cats.forEach((c) => { pick.catLevel[c.id] ??= c.id === 'video' && f.limits ? 'limit' : def; pick.catLimit[c.id] ??= 30; });
  const legend = availableLevels(f).map((l) => `<div>${meterHtml(l.rank)}<span><b>${levelName(l.id)}</b><br><span class="small muted">${levelDesc(l.id)}</span></span></div>`).join('');
  el.innerHTML = `
    <h1>${t('w.levelsTitle')}</h1>
    <p class="lead">${t('w.levelsLead')}${f.focus ? t('w.levelsFocus') : ''}</p>
    <div class="legend">${legend}</div>
    <div>${cats.map((c) => `<div class="grp pxbox">
      <div class="row spread wrap-row" style="margin-bottom:12px"><h3>${c.name}</h3><span class="small faint">${c.chosen.join(', ')}</span></div>
      ${levelPickerHtml(c.id, pick.catLevel[c.id], f)}
      ${pick.catLevel[c.id] === 'limit' ? `<div class="row small" style="margin-top:12px">${t('w.limit', `<input type="number" min="1" max="600" value="${pick.catLimit[c.id]}" data-lim="${c.id}">`)}</div>` : ''}
    </div>`).join('')}</div>`;
  el.querySelectorAll('[data-picker] .lvl').forEach((x) => x.onclick = () => { pick.catLevel[x.parentElement.dataset.picker] = x.dataset.level; levels(el); });
  el.querySelectorAll('[data-lim]').forEach((i) => i.onchange = () => { pick.catLimit[i.dataset.lim] = Math.max(1, +i.value || 30); });
  $('next').textContent = t('w.save');
}

function done(el) {
  const f = pick.features;
  el.innerHTML = `
    <img class="logo done-logo" src="img/logo.png" alt="">
    <h1>${t('w.doneTitle')}</h1>
    <p class="lead">${f.rewards ? t('w.doneLeadR') : t('w.doneLead')}</p>
    <div class="panel">
      <h3 style="margin-bottom:6px">${t('w.tipTitle')}</h3>
      <p class="muted">${t('w.tip')}${f.focus ? t('w.tipFocus') : t('w.tipSite')}</p>
    </div>`;
  $('next').textContent = t('w.openDash');
}

async function save() {
  const cfg = state.config;
  cfg.features = { ...pick.features };
  const existing = new Set(cfg.groups.flatMap((g) => g.domains));
  for (const c of categoriesInUse()) {
    const fresh = c.chosen.filter((d) => !existing.has(d));
    let g = cfg.groups.find((x) => x.cat === c.id || x.name === c.name);
    if (g) { g.domains.push(...fresh); g.level = pick.catLevel[c.id]; }
    else {
      g = newGroup(c.name, c.id, fresh, pick.catLevel[c.id]);
      g.limitMin = pick.catLimit[c.id] || 30;
      cfg.groups.push(g);
    }
  }
  cfg.onboarded = true;
  await saveConfig(cfg);
}

$('next').onclick = async () => {
  const err = (m) => { $('err').textContent = m; $('err').classList.remove('hidden'); };
  const name = STEPS[step];
  if (name === 'features' && !protective()) return err(t('w.errFeat'));
  if (name === 'sites' && !pick.sites.size && !pick.custom.length) return err(t('w.errSites'));
  if (name === 'levels') await save();
  if (name === 'done') { location.href = 'dashboard.html'; return; }
  step++; render(); window.scrollTo(0, 0);
};
$('back').onclick = () => { if (step > 0) { step--; render(); } };

(async () => {
  state = await loadAll();
  if (state.config.onboarded) {
    pick.features = { ...state.config.features };
    // předvyplnit weby, které už má
    const all = Object.values(SITE_CATALOG).flatMap((c) => Object.values(c).flat());
    for (const g of state.config.groups) for (const d of g.domains) if (all.includes(d)) pick.sites.add(d);
  }
  render();
})();
