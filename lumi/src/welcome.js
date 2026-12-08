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
  if (pick.custom.length) cats.push({ cat: 'Moje weby', emoji: '🧱', chosen: pick.custom });
  return cats;
}

function render() {
  $('steps').innerHTML = STEPS.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('');
  $('back').style.visibility = step === 0 || step === STEPS.length - 1 ? 'hidden' : 'visible';
  $('err').classList.add('hidden');
  const el = $('step');
  el.classList.remove('fade'); void el.offsetWidth; el.classList.add('fade');
  ({ intro, features, sites, levels, done })[STEPS[step]](el);
}

function intro(el) {
  el.innerHTML = `<div class="center">
    <div class="bob">${lumiSvg(3, 'happy', 150)}</div>
    <h1 style="margin-top:14px">Ahoj, já jsem Lumi</h1>
    <p class="lead">Pomůžu ti trávit méně času na webech, které tě rozptylují. Můžu tě před nimi zastavit, dát ti limit, nebo je úplně zavřít.<br>Nastavení zabere asi minutu.</p>
  </div>`;
  $('next').textContent = 'Jdeme na to';
}

function features(el) {
  el.innerHTML = `<h1>Co ode mě chceš?</h1>
    <p class="lead">Zaškrtni, co budeš používat. Zbytek schovám, ať tě nic neruší. Změnit to jde kdykoli v nastavení.</p>
    <div class="feats">${FEATURES.map((f) => `<div class="feat ${pick.features[f.id] ? 'on' : ''}" data-f="${f.id}">
      <span class="chk">${pick.features[f.id] ? '✓' : ''}</span><span class="ic">${f.icon}</span><b>${f.name}</b><span class="small muted">${f.desc}</span></div>`).join('')}</div>`;
  el.querySelectorAll('[data-f]').forEach((c) => c.onclick = () => { pick.features[c.dataset.f] = !pick.features[c.dataset.f]; features(el); });
  $('next').textContent = 'Pokračovat';
}

function sites(el) {
  el.innerHTML = `<h1>Kam nejčastěji utíkáš?</h1>
    <p class="lead">Vyber weby, které tě rozptylují. Další přidáš kdykoli později.</p>
    ${SITE_CATALOG.map((c) => `<div class="cat"><div class="eyebrow">${c.emoji} ${c.cat}</div>
      <div class="chips">${c.sites.map((s) => `<span class="chip ${pick.sites.has(s) ? 'on' : ''}" data-s="${s}">${s}</span>`).join('')}</div></div>`).join('')}
    <div class="cat"><div class="eyebrow">➕ Vlastní</div>
      <div class="chips" id="customList">${pick.custom.map((d) => `<span class="chip on" data-c="${d}">${d} ×</span>`).join('')}</div>
      <div class="row" style="margin-top:8px"><input type="text" id="customIn" placeholder="např. 9gag.com" class="grow"><button id="customAdd">Přidat</button></div>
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
  cats.forEach((c) => { pick.catLevel[c.cat] ??= c.cat === 'Sociální sítě' && f.limits ? 'limit' : def; pick.catLimit[c.cat] ??= 30; });
  const desc = availableLevels(f).map((l) => `<div class="row gap8 small"><span>${l.icon}</span><span><b>${l.name}</b> <span class="muted">– ${l.short}</span></span></div>`).join('');
  el.innerHTML = `<h1>Jak přísná mám být?</h1>
    <p class="lead">Ke každé skupině vyber stupeň. ${f.focus ? 'Během soustředění se všechno zavře úplně, ať je stupeň jakýkoli.' : ''}</p>
    <div class="stack gap4" style="margin-bottom:20px">${desc}</div>
    <div class="catlevel">${cats.map((c) => `<div class="card">
      <div class="row spread" style="margin-bottom:10px"><b>${c.emoji} ${c.cat}</b><span class="tiny faint">${c.chosen.length} ${c.chosen.length === 1 ? 'web' : c.chosen.length < 5 ? 'weby' : 'webů'}</span></div>
      ${levelPickerHtml(c.cat, pick.catLevel[c.cat], f)}
      ${pick.catLevel[c.cat] === 'limit' ? `<div class="row small" style="margin-top:10px">Limit <input type="number" min="1" max="600" value="${pick.catLimit[c.cat]}" data-lim="${c.cat}"> minut denně</div>` : ''}
    </div>`).join('')}</div>`;
  el.querySelectorAll('[data-picker] .lvl').forEach((x) => x.onclick = () => { pick.catLevel[x.parentElement.dataset.picker] = x.dataset.level; levels(el); });
  el.querySelectorAll('[data-lim]').forEach((i) => i.onchange = () => { pick.catLimit[i.dataset.lim] = Math.max(1, +i.value || 30); });
  $('next').textContent = 'Uložit';
}

function done(el) {
  const f = pick.features;
  el.innerHTML = `<div class="center">
    <div class="bob">${lumiSvg(f.rewards ? 0 : 3, 'happy', 130)}</div>
    <h1 style="margin-top:12px">Hotovo!</h1>
    <p class="lead">${f.rewards ? 'Zatím jsem vajíčko. Za každou minutu soustředění a každé odolání dostaneš hvězdy ⭐ a já porostu.' : 'Lumi je připravená.'}</p>
    <div class="card" style="text-align:left">
      <b>Jeden tip:</b>
      <p class="muted" style="margin-top:4px">Připni si Lumi na lištu prohlížeče: klikni na ikonku dílku puzzle 🧩 vpravo nahoře a pak na špendlík u Lumi. ${f.focus ? 'Odtud spustíš soustředění.' : 'Odtud rychle přidáš web, na kterém právě jsi.'}</p>
    </div>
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
