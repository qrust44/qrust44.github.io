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
  const cats = SITE_CATALOG.map((c) => ({ ...c, chosen: c.sites.filter((s) => pick.sites.has(s)) })).filter((c) => c.chosen.length);
  if (pick.custom.length) cats.push({ cat: 'Moje weby', emoji: '■', chosen: pick.custom });
  return cats;
}

const pad = (n) => String(n).padStart(2, '0');

function render() {
  $('counter').innerHTML = step < STEPS.length - 1 ? `Krok <b>${pad(step + 1)}</b> / ${pad(STEPS.length - 1)}` : 'Hotovo';
  $('back').style.visibility = step === 0 || step === STEPS.length - 1 ? 'hidden' : 'visible';
  $('err').classList.add('hidden');
  const el = $('step');
  el.classList.remove('fade'); void el.offsetWidth; el.classList.add('fade');
  ({ intro, features, sites, levels, done })[STEPS[step]](el);
}

function intro(el) {
  el.innerHTML = `
    <div class="row gap12">${beaverSvg('calm', 64)}<span class="label">Ahoj. Já jsem bobr.</span></div>
    <h1>Postav si hráz proti <em>rozptýlení.</em></h1>
    <p class="lead">Hráz stojí mezi tebou a weby, které ti kradou čas. Umí tě zpomalit, dát ti denní limit, nebo web úplně zavřít. Za každou minutu soustředění dostaneš kládu a hráz roste.</p>
    <div class="hero-dam">${damSvg(900, { w: 720, h: 200 })}</div>
    <p class="small faint">Nastavení zabere asi minutu. Všechno zůstává jen v tvém prohlížeči.</p>`;
  $('next').textContent = 'Začít';
}

function features(el) {
  el.innerHTML = `
    <div class="label">Co od Hráze chceš</div>
    <h1>Vyber, co budeš <em>používat.</em></h1>
    <p class="lead">Co nezaškrtneš, to se schová. Změnit to jde kdykoli v nastavení.</p>
    <div>${FEATURES.map((f, i) => `<div class="opt ${pick.features[f.id] ? 'on' : ''}" data-f="${f.id}">
      <span class="n">${pad(i + 1)}</span><span><b>${f.name}</b><span class="muted small">${f.desc}</span></span><span class="box">${pick.features[f.id] ? '✓' : ''}</span></div>`).join('')}</div>`;
  el.querySelectorAll('[data-f]').forEach((c) => c.onclick = () => { pick.features[c.dataset.f] = !pick.features[c.dataset.f]; features(el); });
  $('next').textContent = 'Pokračovat';
}

function sites(el) {
  el.innerHTML = `
    <div class="label">Weby</div>
    <h1>Kam nejčastěji <em>utíkáš?</em></h1>
    <p class="lead">Vyber weby, které tě rozptylují. Další přidáš kdykoli.</p>
    ${SITE_CATALOG.map((c) => `<div class="cat"><div class="label">${c.cat}</div>
      <div class="chips">${c.sites.map((s) => `<span class="chip ${pick.sites.has(s) ? 'on' : ''}" data-s="${s}">${s}</span>`).join('')}</div></div>`).join('')}
    <div class="cat"><div class="label">Vlastní</div>
      <div class="chips" style="margin-bottom:${pick.custom.length ? 10 : 0}px">${pick.custom.map((d) => `<span class="chip on" data-c="${d}">${d} ×</span>`).join('')}</div>
      <div class="row"><input type="text" id="customIn" placeholder="např. 9gag.com" class="grow"><button id="customAdd">Přidat</button></div>
    </div>`;
  el.querySelectorAll('[data-s]').forEach((c) => c.onclick = () => { const s = c.dataset.s; pick.sites.has(s) ? pick.sites.delete(s) : pick.sites.add(s); c.classList.toggle('on'); });
  el.querySelectorAll('[data-c]').forEach((c) => c.onclick = () => { pick.custom = pick.custom.filter((x) => x !== c.dataset.c); sites(el); });
  const add = () => {
    const ds = $('customIn').value.split(/[\s,]+/).map(cleanDomain).filter(Boolean);
    if (!ds.length) { $('customIn').style.borderColor = 'var(--danger)'; return; }
    pick.custom = [...new Set([...pick.custom, ...ds])]; sites(el); $('customIn').focus();
  };
  $('customAdd').onclick = add;
  $('customIn').onkeydown = (e) => { if (e.key === 'Enter') add(); };
  $('next').textContent = 'Pokračovat';
}

function levels(el) {
  const f = pick.features;
  const cats = categoriesInUse();
  const def = defaultLevel(f);
  cats.forEach((c) => { pick.catLevel[c.cat] ??= c.cat === 'Videa a streamy' && f.limits ? 'limit' : def; pick.catLimit[c.cat] ??= 30; });
  const legend = availableLevels(f).map((l) => `<div>${meterHtml(l.rank).replace('meter', 'meter')}<span><b>${l.name}</b><br><span class="small muted">${l.short}</span></span></div>`).join('');
  el.innerHTML = `
    <div class="label">Přísnost</div>
    <h1>Jak pevná má hráz <em>být?</em></h1>
    <p class="lead">Ke každé skupině vyber stupeň. ${f.focus ? 'Během soustředění se zavře všechno, ať je stupeň jakýkoli.' : ''}</p>
    <div class="legend">${legend}</div>
    <div>${cats.map((c) => `<div class="grp">
      <div class="row spread" style="margin-bottom:12px"><h3>${c.cat}</h3><span class="label">${c.chosen.join(' · ')}</span></div>
      ${levelPickerHtml(c.cat, pick.catLevel[c.cat], f)}
      ${pick.catLevel[c.cat] === 'limit' ? `<div class="row small" style="margin-top:12px">Limit <input type="number" min="1" max="600" value="${pick.catLimit[c.cat]}" data-lim="${c.cat}"> minut denně</div>` : ''}
    </div>`).join('')}</div>`;
  el.querySelectorAll('[data-picker] .lvl').forEach((x) => x.onclick = () => { pick.catLevel[x.parentElement.dataset.picker] = x.dataset.level; levels(el); });
  el.querySelectorAll('[data-lim]').forEach((i) => i.onchange = () => { pick.catLimit[i.dataset.lim] = Math.max(1, +i.value || 30); });
  $('next').textContent = 'Uložit';
}

function done(el) {
  const f = pick.features;
  el.innerHTML = `
    <div class="row gap12">${beaverSvg('calm', 64)}<span class="label">Připraveno</span></div>
    <h1>Hráz <em>stojí.</em></h1>
    <p class="lead">${f.rewards ? 'Zatím je to jen klacík. Každá minuta soustředění a každé zavření rozptylujícího webu přidá kládu.' : 'Od teď tě Hráz hlídá.'}</p>
    <div class="panel">
      <div class="label" style="margin-bottom:8px">Jeden tip</div>
      <p class="muted">Připni si Hráz na lištu prohlížeče: klikni na ikonu dílku puzzle vpravo nahoře a pak na špendlík. ${f.focus ? 'Odtud spustíš soustředění.' : 'Odtud rychle přidáš web, na kterém právě jsi.'}</p>
    </div>`;
  $('next').textContent = 'Otevřít přehled';
}

async function save() {
  const cfg = state.config;
  cfg.features = { ...pick.features };
  const existing = new Set(cfg.groups.flatMap((g) => g.domains));
  for (const c of categoriesInUse()) {
    const fresh = c.chosen.filter((d) => !existing.has(d));
    let g = cfg.groups.find((x) => x.name === c.cat);
    if (g) { g.domains.push(...fresh); g.level = pick.catLevel[c.cat]; }
    else {
      g = newGroup(c.cat, c.emoji, fresh, pick.catLevel[c.cat]);
      g.limitMin = pick.catLimit[c.cat] || 30;
      cfg.groups.push(g);
    }
  }
  cfg.onboarded = true;
  await saveConfig(cfg);
}

$('next').onclick = async () => {
  const err = (m) => { $('err').textContent = m; $('err').classList.remove('hidden'); };
  const name = STEPS[step];
  if (name === 'features' && !protective()) return err('Vyber aspoň jednu z prvních čtyř funkcí.');
  if (name === 'sites' && !pick.sites.size && !pick.custom.length) return err('Vyber aspoň jeden web.');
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
    for (const g of state.config.groups) for (const d of g.domains) {
      if (SITE_CATALOG.some((c) => c.sites.includes(d))) pick.sites.add(d);
    }
  }
  render();
})();
