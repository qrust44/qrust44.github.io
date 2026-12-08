/* Minihry na prodloužení limitu. Každá zabere do půl minuty: není to žádná dřina,
   ale ani jedno kliknutí. Po dohrání se limit prodlouží o pár minut. */
const GAMES = ['math', 'avg', 'dots', 'seq', 'memory', 'odd', 'sort', 'reverse', 'color'];

function gRand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function gShuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function gShake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

// Otázka s číselnou (nebo textovou) odpovědí, několik kol za sebou.
function answerRounds(el, rounds, make, onDone, type = 'number') {
  let r = 0, cur;
  const next = () => {
    if (r === rounds) return onDone();
    cur = make(r);
    el.innerHTML = `${rounds > 1 ? `<div class="label">${r + 1} / ${rounds}</div>` : ''}
      <div class="ph gq" data-nowrap>${cur.q}</div>
      <form class="row gap8 gform"><input type="text" inputmode="${type === 'number' ? 'numeric' : 'text'}" autocomplete="off" class="grow" id="gAns"><button class="solid">OK</button></form>`;
    pxAll(el);
    const inp = el.querySelector('#gAns');
    inp.focus();
    el.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      const v = inp.value.trim().toLowerCase().replace(',', '.');
      if (v !== '' && v === String(cur.a).toLowerCase()) { r++; next(); }
      else { gShake(inp); inp.select(); }
    };
  };
  next();
}

const GAME_IMPL = {
  // tři příklady: sčítání, odčítání, násobení
  math(el, done) {
    answerRounds(el, 3, () => {
      const k = gRand(0, 2);
      if (k === 0) { const a = gRand(14, 89), b = gRand(14, 89); return { q: `${a} + ${b} =`, a: a + b }; }
      if (k === 1) { const a = gRand(40, 99), b = gRand(11, a - 6); return { q: `${a} − ${b} =`, a: a - b }; }
      const a = gRand(3, 9), b = gRand(4, 12); return { q: `${a} × ${b} =`, a: a * b };
    }, done);
  },
  // průměr čtyř čísel (vždy vyjde celé číslo)
  avg(el, done) {
    answerRounds(el, 1, () => {
      for (;;) {
        const m = gRand(8, 40), n = [0, 1, 2].map(() => m + gRand(-9, 9)), last = 4 * m - n.reduce((a, b) => a + b, 0);
        if (last > 0 && Math.abs(last - m) <= 14) return { q: [...n, last].join(', '), a: m };
      }
    }, done);
  },
  // spojovačka: klikej na čísla 1 až 8 popořadě
  dots(el, done) {
    const N = 8, W = Math.min(560, el.clientWidth || 560), H = 240, pts = [];
    while (pts.length < N) {
      const p = { x: gRand(24, W - 24), y: gRand(24, H - 24) };
      if (pts.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 62)) pts.push(p);
    }
    let k = 0;
    el.innerHTML = `<div class="gdots pxbox" style="width:${W}px;height:${H}px"><svg width="${W}" height="${H}" shape-rendering="crispEdges"></svg>
      ${pts.map((p, i) => `<button class="gdot" data-n="${i}" style="left:${p.x - 17}px;top:${p.y - 17}px">${i + 1}</button>`).join('')}</div>`;
    const svg = el.querySelector('svg');
    el.querySelectorAll('.gdot').forEach((b) => b.onclick = () => {
      if (+b.dataset.n !== k) return gShake(b);
      b.classList.add('on');
      if (k > 0) svg.insertAdjacentHTML('beforeend', `<line x1="${pts[k - 1].x}" y1="${pts[k - 1].y}" x2="${pts[k].x}" y2="${pts[k].y}" stroke="#7cc4ff" stroke-width="4"/>`);
      if (++k === N) setTimeout(done, 250);
    });
  },
  // jaké číslo bude dál
  seq(el, done) {
    answerRounds(el, 2, () => {
      const k = gRand(0, 2);
      let s;
      if (k === 0) { const a = gRand(2, 30), d = gRand(3, 13); s = [0, 1, 2, 3, 4].map((i) => a + i * d); }
      else if (k === 1) { const a = gRand(1, 20), x = gRand(2, 9), y = gRand(2, 9); s = [a]; for (let i = 1; i < 5; i++) s.push(s[i - 1] + (i % 2 ? x : y)); }
      else { const a = gRand(2, 7); s = [0, 1, 2, 3, 4].map((i) => a * 2 ** i); }
      return { q: `${s.slice(0, 4).join(', ')}, ?`, a: s[4] };
    }, done);
  },
  // zapamatuj si šestimístný kód
  memory(el, done) {
    const round = () => {
      const code = String(gRand(100000, 999999));
      el.innerHTML = `<div class="ph gq gcode" data-nowrap>${code}</div><div class="bar v" style="max-width:320px"><i id="gT" style="width:100%"></i></div>`;
      pxAll(el);
      requestAnimationFrame(() => { const b = el.querySelector('#gT'); b.style.transition = 'width 3s steps(12)'; b.style.width = '0%'; });
      setTimeout(() => {
        if (!el.isConnected) return;
        answerRounds(el, 1, () => ({ q: '••••••', a: code }), done);
        // špatně? nový kód
        el.querySelector('form').onsubmit = (e) => { e.preventDefault(); if (el.querySelector('#gAns').value.trim() === code) done(); else round(); };
      }, 3000);
    };
    round();
  },
  // najdi jiný znak
  odd(el, done) {
    const PAIRS = [['O', 'Q'], ['E', 'F'], ['b', 'd'], ['p', 'q'], ['M', 'N'], ['C', 'G'], ['u', 'v'], ['3', '8'], ['m', 'n'], ['I', 'l']];
    let r = 0;
    const next = () => {
      if (r === 3) return done();
      const [a, b] = gShuffle([...PAIRS[gRand(0, PAIRS.length - 1)]]), n = 35, odd = gRand(0, n - 1);
      el.innerHTML = `<div class="label">${r + 1} / 3</div><div class="godd">${Array.from({ length: n }, (_, i) => `<button data-o="${i === odd ? 1 : 0}">${i === odd ? b : a}</button>`).join('')}</div>`;
      el.querySelectorAll('[data-o]').forEach((x) => x.onclick = () => { if (x.dataset.o === '1') { r++; next(); } else gShake(x); });
    };
    next();
  },
  // seřaď od nejmenšího
  sort(el, done) {
    const nums = new Set();
    while (nums.size < 6) nums.add(gRand(10, 199));
    const order = [...nums].sort((a, b) => a - b);
    let k = 0;
    el.innerHTML = `<div class="gsort">${gShuffle([...nums]).map((v) => `<button data-v="${v}">${v}</button>`).join('')}</div>`;
    el.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => {
      if (b.classList.contains('on')) return;
      if (+b.dataset.v !== order[k]) return gShake(b);
      b.classList.add('on');
      if (++k === order.length) setTimeout(done, 250);
    });
  },
  // napiš slovo pozpátku
  reverse(el, done) {
    const words = gShuffle([...t('gm.words')]);
    answerRounds(el, 2, (r) => ({ q: words[r], a: [...words[r]].reverse().join('') }), done, 'text');
  },
  // klikni na barvu písma, ne na to, co je napsané
  color(el, done) {
    const C = { red: '#ff5a6a', blue: '#5aa8ff', green: '#6fd6a0', yellow: '#ffd166' }, names = t('gm.colors');
    let r = 0;
    const next = () => {
      if (r === 3) return done();
      const ids = Object.keys(C), word = ids[gRand(0, 3)], ink = gShuffle(ids.filter((x) => x !== word))[0];
      el.innerHTML = `<div class="label">${r + 1} / 3</div><div class="ph gq" data-nowrap style="color:${C[ink]}">${names[word]}</div>
        <div class="gcol">${gShuffle([...ids]).map((id) => `<button data-c="${id}">${names[id]}</button>`).join('')}</div>`;
      pxAll(el);
      el.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { if (b.dataset.c === ink) { r++; next(); } else gShake(b); });
    };
    next();
  },
};

// Spustí náhodnou hru (jinou než minule) a po dohrání zavolá onDone.
function playRandomGame(el, onDone) {
  let last = null;
  try { last = localStorage.getItem('hraz-last-game'); } catch { /* nic */ }
  const pool = GAMES.filter((g) => g !== last), id = pool[Math.floor(Math.random() * pool.length)];
  try { localStorage.setItem('hraz-last-game', id); } catch { /* nic */ }
  GAME_IMPL[id](el, onDone);
  return id;
}
