const $ = (id) => document.getElementById(id);
let target = location.hash.slice(1);
if (!/^https?:/i.test(target)) { try { target = decodeURIComponent(target); } catch { target = ''; } }
let host = '';
try { host = new URL(target).hostname.replace(/^www\./, ''); } catch { /* neznámá adresa */ }

const QUOTES = [
  'Soustředění je umění vynechat to, na čem nezáleží.',
  'Za deset minut budeš rád, že jsi tam nešel.',
  'Malé kroky každý den dělají velké věci.',
  'Telefon i web počkají. Tvůj čas ne.',
  'Nejdřív práce, pak sova dostane hvězdy. A ty taky.',
  'Rozptýlení je levné. Pozornost je drahá.',
  'Jedna věc najednou. Pořádně.',
  'Lumi věří, že to dáš. 🦉',
];
$('quote').textContent = QUOTES[Math.floor(Math.random() * QUOTES.length)];
$('site').textContent = host || 'Tahle stránka';

// hvězdná obloha
const sky = $('sky');
for (let i = 0; i < 70; i++) {
  const s = document.createElement('i');
  s.style.left = Math.random() * 100 + '%';
  s.style.top = Math.random() * 100 + '%';
  s.style.animationDelay = (Math.random() * 3).toFixed(2) + 's';
  sky.appendChild(s);
}

api.runtime.sendMessage({ type: 'blocked-hit' }).catch(() => {});

async function render() {
  const state = await loadAll();
  const block = computeBlock(state);
  const lvl = levelInfo(state.stats.stars);
  if (!$('mascot').innerHTML) $('mascot').innerHTML = lumiSvg(lvl.index, 'stern', 150);

  // Blokování skončilo nebo běží pauza → vrátit uživatele, kam chtěl.
  if (target && !isUrlBlocked(target, block)) { location.replace(target); return; }

  const s = state.session && state.session.end > Date.now() ? state.session : null;
  if (s) { $('left').textContent = fmtClock(s.end - Date.now()); $('leftLabel').textContent = 'do konce soustředění'; }
  else { $('left').textContent = ''; $('leftLabel').textContent = block.sources.map((x) => 'Plán: ' + x.name).join(' · '); }

  const st = state.config.settings;
  const breaksLeft = s ? s.breaksLeft : st.breaksPerSession;
  const br = $('breakBtn');
  if (block.deep) { br.disabled = true; br.textContent = '🔒 Hluboké soustředění – bez pauzy'; }
  else if (breaksLeft <= 0) { br.disabled = true; br.textContent = 'Pauzy pro toto soustředění došly'; }
  else { br.disabled = false; br.textContent = `☕ Dát si pauzu ${st.breakMinutes} min (zbývá ${breaksLeft}×)`; }
  $('hits').textContent = `Dnes tě Lumi zastavila už ${today(state.stats).blocked}×.`;
}

$('backBtn').onclick = () => {
  if (history.length > 1) history.back();
  else api.tabs.getCurrent().then((t) => api.tabs.remove(t.id));
};
$('breakBtn').onclick = async () => {
  const state = await loadAll();
  const upd = { breakUntil: Date.now() + state.config.settings.breakMinutes * 60000 };
  if (state.session) upd.session = { ...state.session, breaksLeft: state.session.breaksLeft - 1 };
  await api.storage.local.set(upd);
};

render();
setInterval(render, 1000);
