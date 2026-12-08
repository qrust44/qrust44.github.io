/* Hraz – pixel art pro stránky: pixelové nadpisy, bobří hráz a průřezy dřev. Všechno se kreslí do canvasu. */
/* eslint-disable no-unused-vars */

/* ---------- pomocné ---------- */
function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hash2(x, y) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mixRgb(a, b, k) { return a.map((v, i) => Math.round(v + (b[i] - v) * k)); }
function shadeRgb(c, amt) { return c.map((v) => Math.max(0, Math.min(255, v + amt))); }
function u32([r, g, b], a = 255) { return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0; }
function hexU32(h) { return u32(hexRgb(h)); }

/* =====================================================================
   Pixelové nadpisy. Text se vykreslí písmem Titan One v malém rozlišení,
   bez vyhlazení, se světlou horní hranou, tmavší spodní třetinou a stínem.
   Pak se zvětší celými násobky, takže je to čistý pixel art i s háčky.
   ===================================================================== */
var PX_SEL = 'h1, h2, .ph';
const PX_FONT = 'Titan';
let pxReady = false;
const pxObserver = 'ResizeObserver' in globalThis ? new ResizeObserver((es) => es.forEach((e) => pxRender(e.target))) : null;
// nové nadpisy vložené skriptem se vykreslí samy
let pxQueued = false;
new MutationObserver(() => {
  if (pxQueued || !pxReady) return;
  pxQueued = true;
  queueMicrotask(() => { pxQueued = false; pxAll(); });
}).observe(document.documentElement, { childList: true, subtree: true });
(document.fonts ? Promise.all([
  document.fonts.load(`32px ${PX_FONT}`, 'Hraz 0123456789'),
  document.fonts.load(`32px ${PX_FONT}`, 'ěščřžýáíéůúťďňĚŠČŘŽÝÁÍÉŮÚŤĎŇ'),
]).catch(() => {}) : Promise.resolve()).then(() => { pxReady = true; pxAll(); });

function pxAll(root = document) {
  root.querySelectorAll(PX_SEL).forEach((el) => {
    if (pxObserver && !el._pxObs) { pxObserver.observe(el); el._pxObs = true; }
    pxRender(el);
  });
}
function pxSet(el, text) {
  if (!el) return;
  el.dataset.text = text;
  if (!pxReady) { el.textContent = text; return; }
  pxRender(el);
}

function pxRender(el) {
  if (!pxReady || !el.isConnected) return;
  const text = el.dataset.text ?? (el.dataset.text = el.textContent.trim());
  const cs = getComputedStyle(el);
  const nowrap = cs.whiteSpace === 'nowrap' || el.hasAttribute('data-nowrap');
  if (!nowrap && el.clientWidth === 0) return; // skryté – vykreslí se, až bude vidět
  const size = parseFloat(cs.fontSize);
  const p = +el.dataset.p || (size >= 150 ? 4 : size >= 90 ? 3 : size >= 48 ? 2 : 1); // do 48 px jemné pixely, ať se písmena nelepí
  const fs = Math.max(8, Math.round(size / p));
  const maxW = nowrap ? 1e9 : Math.max(24, Math.floor(el.clientWidth / p));
  const key = [text, fs, p, maxW, cs.color, cs.textAlign, el.dataset.shadow].join('|');
  if (el._pxKey === key) return;
  el._pxKey = key;

  // Kreslí se ve čtyřnásobném rozlišení po písmenech (s mezerou mezi nimi), tahy se o kousek ztenčí
  // a pak se to zmenší na cílovou mřížku. Písmena tak nesplývají a nejsou tak tlustá.
  const PC = globalThis.PXC || {};
  const S = PC.S || 4, sp = Math.max(1, Math.round(fs * S * (PC.sp ?? 0.07)));
  const hc = document.createElement('canvas');
  const x = hc.getContext('2d', { willReadFrequently: true });
  const font = `${fs * S}px ${PX_FONT}`;
  x.font = font;
  const cw = (ch) => x.measureText(ch === 'í' ? 'ı' : ch).width;
  const lineW = (l) => [...l].reduce((a, ch) => a + cw(ch), 0) + sp * Math.max(0, [...l].length - 1);
  const lines = [];
  let cur = '';
  for (const w of text.split(/\s+/)) {
    const tryS = cur ? `${cur} ${w}` : w;
    if (cur && lineW(tryS) > (maxW - 3) * S) { lines.push(cur); cur = w; } else cur = tryS;
  }
  if (cur || !lines.length) lines.push(cur);
  const ms = lines.map((l) => x.measureText(l || ' '));
  const lh = Math.round(fs * (+el.dataset.lh || 1.08)) * S;
  const asc = Math.ceil(Math.max(...ms.map((m) => m.actualBoundingBoxAscent)) / S) * S;
  const desc = Math.ceil(Math.max(0, ...ms.map((m) => m.actualBoundingBoxDescent)) / S) * S;
  const widths = lines.map((l) => Math.ceil(lineW(l)));
  const W = Math.ceil((Math.max(...widths) + 8) / S), H = Math.ceil((asc + (lines.length - 1) * lh + desc + 8) / S);
  hc.width = W * S; hc.height = H * S;
  x.font = font; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  const align = cs.textAlign;
  const xh = x.measureText('x').actualBoundingBoxAscent;
  // číslice kreslíme ještě zvlášť, ať jim zůstanou díry (8, 0, 6, 9); písmena mají plná bříška
  const hasDig = /\d/.test(text);
  const dc = hasDig ? document.createElement('canvas') : null, dx2 = dc?.getContext('2d', { willReadFrequently: true });
  if (dc) { dc.width = W * S; dc.height = H * S; dx2.font = font; dx2.fillStyle = '#fff'; dx2.textBaseline = 'alphabetic'; }
  lines.forEach((l, i) => {
    let xx = align === 'center' ? Math.round((W * S - widths[i]) / 2) : align === 'right' || align === 'end' ? W * S - 4 - widths[i] : 2;
    const by = 2 + asc + i * lh;
    for (const ch of l) {
      const w = cw(ch);
      if (ch === 'í') {
        // Titan One má „í“ jen s tečkou; čárku dokreslíme, ať je čeština čitelná
        x.fillText('ı', xx, by);
        const cx = xx + w / 2, top = by - xh - fs * S * 0.07, f = fs * S;
        x.beginPath();
        x.moveTo(cx - f * 0.11, top); x.lineTo(cx + f * 0.03, top);
        x.lineTo(cx + f * 0.19, top - f * 0.21); x.lineTo(cx + f * 0.03, top - f * 0.21);
        x.fill();
      } else {
        x.fillText(ch, xx, by);
        if (dc && ch >= '0' && ch <= '9') dx2.fillText(ch, xx, by);
        if (ch === '8') {
          // Titan One má v osmičce jen štěrbiny; vyřízneme pořádná očka, ať je to po zmenšení pořád osmička
          const m8 = x.measureText('8'), h8 = m8.actualBoundingBoxAscent, l8 = xx - m8.actualBoundingBoxLeft, w8 = m8.actualBoundingBoxRight + m8.actualBoundingBoxLeft;
          for (const c of [x, dx2]) {
            c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath();
            const mn = S * 1.1; // aspoň jeden pixel díry i v malém písmu
            c.ellipse(l8 + w8 * 0.5, by - h8 * 0.735, Math.max(mn, w8 * 0.15), Math.max(mn, h8 * 0.1), 0, 0, Math.PI * 2);
            c.ellipse(l8 + w8 * 0.5, by - h8 * 0.27, Math.max(mn, w8 * 0.18), Math.max(mn, h8 * 0.11), 0, 0, Math.PI * 2);
            c.fill(); c.restore();
          }
        }
      }
      xx += w + sp;
    }
  });
  const HW = W * S, src = x.getImageData(0, 0, HW, H * S).data;
  const hi1 = new Uint8Array(HW * H * S);
  for (let i = 0; i < hi1.length; i++) hi1[i] = src[i * 4 + 3] > 110 ? 1 : 0;
  // díry číslic: prázdná místa uvnitř číslice, kam se nedá dojít zvenku
  let hole = null;
  if (dc) {
    const dd = dx2.getImageData(0, 0, HW, H * S).data, N = HW * H * S;
    const out = new Uint8Array(N), st = [];
    for (let i = 0; i < N; i++) if (dd[i * 4 + 3] > 110) out[i] = 2; // inkoust číslice
    for (let X = 0; X < HW; X++) st.push(X, (H * S - 1) * HW + X);
    for (let Y = 0; Y < H * S; Y++) st.push(Y * HW, Y * HW + HW - 1);
    while (st.length) {
      const i = st.pop();
      if (out[i]) continue;
      out[i] = 1;
      const X = i % HW;
      if (X > 0) st.push(i - 1); if (X < HW - 1) st.push(i + 1);
      if (i >= HW) st.push(i - HW); if (i < N - HW) st.push(i + HW);
    }
    hole = out; // 0 = díra
  }
  const ink = new Uint8Array(W * H);
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
    let n = 0;
    for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) {
      const X = xx * S + dx, Y = yy * S + dy, i = Y * HW + X;
      // lehké ztenčení: pixel se počítá, jen když je plný i vlevo
      if (hi1[i] && X >= (PC.er || 2) && [...Array(PC.er || 2)].every((_, k) => hi1[i - k - 1])) n++;
    }
    let hl = false;
    if (hole) for (let dy = 0; dy < S && !hl; dy++) for (let dx = 0; dx < S; dx++) if (hole[(yy * S + dy) * HW + xx * S + dx] === 0) { hl = true; break; }
    ink[yy * W + xx] = n >= (PC.th || 9) && !hl ? 1 : 0;
  }
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const cx2 = c.getContext('2d');
  const ascL = asc / S, lhL = lh / S;

  const m = cs.color.match(/[\d.]+/g) || [232, 240, 248];
  const base = m.slice(0, 3).map(Number);
  const hi = mixRgb(base, [255, 255, 255], 0.6);
  const lo = mixRgb(base, hexRgb(el.dataset.low || '#2c6aa8'), 0.3);
  const sh = hexRgb(el.dataset.shadow || '#010409');
  const out = cx2.createImageData(W, H);
  const d = out.data;
  const put = (i, c) => { d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; };
  const lowFrom = Math.round(fs * 0.24); // spodní pruh písmen
  for (let yy = 0; yy < H; yy++) {
    const li = Math.max(0, Math.min(lines.length - 1, Math.floor((yy - 1 - ascL + lhL * 0.75) / lhL)));
    const baseY = 1 + ascL + li * lhL;
    for (let xx = 0; xx < W; xx++) {
      const i = yy * W + xx;
      if (ink[i]) {
        const above = yy > 0 && ink[i - W];
        put(i, !above ? hi : yy > baseY - lowFrom ? lo : base);
      } else if ((yy > 0 && ink[i - W]) || (yy > 0 && xx > 0 && ink[i - W - 1])) {
        put(i, sh);
      }
    }
  }
  cx2.putImageData(out, 0, 0);
  c.className = 'pxt';
  c.setAttribute('aria-hidden', 'true');
  c.style.width = `${W * p}px`;
  c.style.height = `${H * p}px`;
  c.style.transform = `translate(${-p}px, ${-p}px)`;
  const sr = document.createElement('span');
  sr.className = 'sr';
  sr.textContent = text;
  el.replaceChildren(c, sr);
}

/* =====================================================================
   Bobří hráz. Podle skutečných hrází: nepravidelná hromada klacků
   a větví propletená bahnem, široká u dna, strana proti proudu
   zamazaná bahnem, dole kameny, nahoře trčící klacky a tráva.
   Nad hrází vysoká voda, pod ní mělký potok a průsak.
   Klacky přibývají podle klád a nové padají na místo.
   ===================================================================== */
const DC = {
  sky: ['#010206', '#01040a', '#020610', '#030916', '#050d1e', '#071327'],
  star: ['#5f86b3', '#9fc3e8', '#dceaf7'],
  moon: ['#e3ecf5', '#b9cadb', '#8ea5bd'],
  far: '#050e1a', far2: '#071525', bank: '#030a13',
  water: ['#9ad6ff', '#56a6e6', '#3685cc', '#2a70b6', '#215d9f', '#1a4c88', '#143e72', '#10325f', '#0c274d', '#081d3c', '#06162f'],
  mud: ['#120c08', '#18100a', '#1f150e', '#271a11'],
  plaster: ['#3b2a1c', '#4a3524', '#5a422c', '#6b5036'],
  sticks: [['#5e4029', '#80603f', '#2c1d12'], ['#6b5946', '#91806a', '#372c22'], ['#4a3221', '#6c4c33', '#22170e'], ['#7a5532', '#a07649', '#38240f'], ['#584a3c', '#7b6a58', '#2a221a']],
  peeled: ['#bfa57a', '#e4d2a6', '#7d6848'],
  chew: '#f2e6c4',
  rock: ['#151a22', '#232a35', '#323b48', '#46515f', '#5c6879'],
  grass: ['#12301b', '#1f4a2a', '#2f6a3a', '#4b8a4c'],
  bed: ['#04070b', '#080d13', '#0d141d', '#141d28'],
  foam: '#cfe9ff',
};
const DCU = {}; // stejné barvy jako uint32
for (const [k, v] of Object.entries(DC)) DCU[k] = Array.isArray(v) ? v.map((x) => (Array.isArray(x) ? x.map(hexU32) : hexU32(x))) : hexU32(v);

// Rozptýlení, která hráz zadržuje: ikonky notifikací plovoucí ve vodě nad hrází.
const DISTRACT = [
  { rows: ['.rr.rr.', 'rWrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], pal: { r: '#ff4d6d', W: '#ffc2cd' } },       // srdíčko
  { rows: ['rrrrrrr', 'rrrwrrr', 'rrrwwrr', 'rrrwrrr', 'rrrrrrr'], pal: { r: '#ff3b3b', w: '#ffffff' } },                       // přehrát video
  { rows: ['...y...', '..yYy..', '.yyyyy.', '.yyyyy.', 'yyyyyyy', '...d...'], pal: { y: '#ffc14d', Y: '#ffe9a8', d: '#c98a1f' } }, // zvoneček
  { rows: ['wwwwwww', 'wbwbwbw', 'wwwwwww', '.ww....', 'w......'], pal: { w: '#e8f0f8', b: '#2a78d6' } },                       // zpráva
  { rows: ['.rrr.', 'rrwrr', 'rrwrr', 'rrrrr', '.rrr.'], pal: { r: '#ff3b3b', w: '#ffffff' } },                                 // červený odznak
  { rows: ['....o..', 'ppppppp', 'ppwwwpp', 'pwwkwwp', 'ppwwwpp', 'ppppppp'], pal: { p: '#e4407a', o: '#ffb347', w: '#ffffff', k: '#3a1030' } }, // foťák
  { rows: ['..cccc', '..c..c', '..c..c', 'ccc.cc', 'ccc.cc'], pal: { c: '#5ee0e0' } },                                          // hudba
  { rows: ['o......', '.oooooo', '.ooooo.', '..oooo.', '..o..o.'], pal: { o: '#ff9f43' } },                                   // košík
  { rows: ['.vvvvvv.', 'vvwvvvrv', 'vwwwvrvv', 'vvwvvvvv', 'vv....vv'], pal: { v: '#8e6cff', w: '#ffffff', r: '#ff6b9a' } },   // ovladač
  { rows: ['...y...', '..yyy..', 'yyyyyyy', '.yyyyy.', '.yy.yy.', 'y.....y'], pal: { y: '#ffd84d' } },                         // hvězda
  { rows: ['...r...', '..rr...', '.rrr.r.', '.rryrr.', 'rryyyrr', '.ryyyr.'], pal: { r: '#ff6a2b', y: '#ffd34d' } },           // trend, oheň
  { rows: ['ggggggg', 'gwgggwg', 'ggwgwgg', 'gggwggg', 'ggggggg'], pal: { g: '#e8f0f8', w: '#8aa3bd' } },                       // e-mail
  { rows: ['ggggg', 'gbbbg', 'gbwbg', 'gbbbg', 'gbbbg', 'ggwgg'], pal: { g: '#cfd8e3', b: '#2a78d6', w: '#ffffff' } },           // mobil
  { rows: ['.ggg.', 'gGgGg', 'ggggg', 'g.g.g'], pal: { g: '#9be15d', G: '#1b3a10' } },                                         // hra
];
for (const sp of DISTRACT) sp.rgb = Object.fromEntries(Object.entries(sp.pal).map(([k, v]) => [k, hexRgb(v)]));

function damGeometry(W, H, opts) {
  const y0 = H - Math.max(3, Math.round(H * 0.07));
  const hd = Math.round(y0 * 0.8);
  const cx = Math.round(W * (opts.cx || 0.6));
  const bl = Math.max(6, Math.min(cx - 3, hd * 1.75));
  const br = Math.max(5, Math.min(W - cx - 8, hd * 1.15));
  return { W, H, y0, hd, cx, bl, br, e: 2.9, horizon: Math.round(H * 0.46) };
}
// „vzdálenost“ od středu paty hráze; 1 = povrch hotové hráze
function damD(g, dx, dy) {
  const B = dx < 0 ? g.bl : g.br;
  return (Math.abs(dx / B) ** g.e + Math.abs(dy / g.hd) ** g.e) ** (1 / g.e);
}

function damSticks(g) {
  const r = rng(9001 + g.W * 31 + g.H);
  const area = 0.8 * (g.bl + g.br) * g.hd;
  const N = Math.round(area / 8);
  const scale = Math.max(0.7, g.H / 80);
  const out = [];
  let guard = 0;
  while (out.length < N && guard++ < N * 20) {
    const dx = -g.bl + r() * (g.bl + g.br), dy = r() * g.hd;
    const d = damD(g, dx, dy);
    if (d > 1) continue;
    const downstream = dx > 0 && d > 0.55;
    const upstream = dx < 0 && d > 0.7;
    let ang = (r() - 0.5) * (downstream ? 2.0 : 0.85);
    if (r() < 0.12) ang = (r() < 0.5 ? -1 : 1) * (0.9 + r() * 0.5); // šikmé klacky
    const peeled = r() < (upstream ? 0.03 : 0.08);
    const branch = !upstream && r() < 0.07; // větší větev, často s vidličkou
    const surface = d > 0.82;
    if (surface && dx > 0 && r() < 0.5) ang = (r() < 0.6 ? -1 : 1) * (0.5 + r() * 0.7); // na vzdušné straně trčí šikmo
    out.push({
      x: g.cx + dx, y: g.y0 - dy, d,
      key: d + r() * 0.05,
      len: Math.round((branch ? 18 + r() * 16 : 6 + r() * 13) * scale * (upstream ? 0.7 : 1)),
      ang, thick: branch || r() < 0.45 ? 2 : 1,
      pal: peeled ? DCU.peeled : DCU.sticks[Math.floor(r() * DCU.sticks.length)], peeled, w: r(), wp: r(),
      chew: r() < 0.12 ? (r() < 0.5 ? 1 : -1) : 0,
      fork: branch ? 0.3 + r() * 0.4 : 0, forkDir: r() < 0.5 ? -1 : 1,
      knot: Math.floor(r() * 6) + 4,
    });
  }
  out.sort((a, b) => a.key - b.key);
  return out;
}
// Odemčená dřeva se zabudují do hráze: část klacků dostane jejich kůru (oloupané jejich dřevo).
const woodPalCache = {};
function woodPal(w, peeled) {
  const k = w.id + peeled;
  if (!woodPalCache[k]) {
    const base = hexRgb(w.stick || (peeled ? w.core : w.bark));
    woodPalCache[k] = [u32(base), u32(shadeRgb(base, 34)), u32(shadeRgb(base, -52))];
  }
  return woodPalCache[k];
}
var DAM_CFG = null; // stránka sem dá config, ať hráz ví, ze kterých dřev stavět
function applyWoods(sticks, logs) {
  const got = typeof WOODS === 'undefined' ? [] : buildWoods(DAM_CFG, logs);
  for (const s of sticks) {
    s.base ??= s.pal;
    const w = got.length && s.wp < 0.7 ? got[Math.floor(s.w * got.length)] : null;
    s.pal = w ? woodPal(w, s.peeled) : s.base;
    s.fx = w?.fx || null;
  }
}
const FX_SPARK = { gem: '#ffffff', stars: '#ffffff', lava: '#ffd34d', void: '#b77dff', glass: '#8a6bd1' };
function damStickCount(sticks, logs) {
  const o = levelInfo(logs).overall;
  const dmax = 0.14 + 0.86 * Math.pow(o, 0.85);
  let lo = 0, hi = sticks.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (sticks[m].key <= dmax) lo = m + 1; else hi = m; }
  return Math.max(6, lo);
}

// pixely jednoho klacku (střed, délka, úhel) – vrací seznam [x, y, barva]
function stickPixels(s, oy = 0) {
  const px = [];
  const hx = Math.cos(s.ang) * s.len / 2, hy = Math.sin(s.ang) * s.len / 2;
  let x0 = Math.round(s.x - hx), y0 = Math.round(s.y - hy + oy);
  const x1 = Math.round(s.x + hx), y1 = Math.round(s.y + hy + oy);
  const pts = [];
  const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) { pts.push([x0, y0]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
  const [mid, hi, dark] = s.pal;
  const steep = Math.abs(s.ang) > 0.8;
  for (const [x, y] of pts) px.push(steep ? [x + 1, y, dark] : [x, y + 1, dark]);
  if (s.thick === 2) for (const [x, y] of pts) px.push(steep ? [x - 1, y, hi] : [x, y - 1, hi]);
  pts.forEach(([x, y], i) => px.push([x, y, i % s.knot === 0 && i ? dark : mid]));
  if (s.chew) { const [x, y] = s.chew > 0 ? pts[pts.length - 1] : pts[0]; px.push([x, y, DCU.chew]); }
  if (s.fork) { // odbočka větve
    const [fx, fy] = pts[Math.floor(pts.length * s.fork)];
    const a = s.ang + s.forkDir * 0.7, L = Math.max(3, Math.round(s.len * 0.35));
    for (let k = 1; k <= L; k++) { const X = Math.round(fx + Math.cos(a) * k), Y = Math.round(fy - Math.abs(Math.sin(a)) * k - k * 0.3); px.push([X, Y + 1, dark], [X, Y, mid]); }
  }
  return px;
}

function damBackground(g) {
  const { W, H } = g;
  const buf = new Uint32Array(W * H);
  const r = rng(77 + W);
  // nebe: pásy s rozpadem (dithering) na hranách
  const bandH = g.horizon / DC.sky.length;
  for (let y = 0; y < g.horizon; y++) {
    const f = y / bandH, b = Math.floor(f), frac = f - b;
    for (let x = 0; x < W; x++) {
      const up = frac > 0.75 && ((x + y) & 1) && b + 1 < DC.sky.length;
      buf[y * W + x] = DCU.sky[up ? b + 1 : b];
    }
  }
  // hvězdy
  for (let i = 0; i < W * g.horizon / 160; i++) {
    const x = Math.floor(r() * W), y = Math.floor(r() * g.horizon * 0.8);
    buf[y * W + x] = DCU.star[r() < 0.8 ? 0 : r() < 0.7 ? 1 : 2];
  }
  // měsíc
  const mx = Math.round(W * 0.42), my = Math.round(H * 0.15), mr = Math.max(3, Math.round(H * 0.055));
  for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) {
    if (x * x + y * y > mr * mr + mr * 0.6) continue;
    const shade = (x + mr * 0.45) ** 2 + (y - mr * 0.3) ** 2 < (mr * 0.95) ** 2 ? 0 : x + y > mr * 0.6 ? 2 : 1;
    const X = mx + x, Y = my + y;
    if (X >= 0 && X < W && Y >= 0) buf[Y * W + X] = DCU.moon[shade];
  }
  g.moon = { x: mx, r: mr };
  // dvě řady jehličnanů na protějším břehu
  const trees = (base, col, hMin, hMax, step) => {
    let x = -Math.floor(r() * step);
    while (x < W + 6) {
      const h = hMin + Math.floor(r() * (hMax - hMin));
      for (let k = 0; k < h; k++) {
        const half = Math.floor(((k + 1) / h) * h * 0.32 + (k % 3 === 2 ? 1 : 0));
        const y = base - h + k;
        for (let xx = x - half; xx <= x + half; xx++) if (xx >= 0 && xx < W && y >= 0) buf[y * W + xx] = col;
      }
      x += step + Math.floor(r() * step);
    }
  };
  trees(g.horizon, DCU.far, 4, Math.max(6, H * 0.16), 4);
  trees(g.horizon + 2, DCU.far2, 6, Math.max(8, H * 0.22), 6);
  for (let y = g.horizon; y < g.y0; y++) for (let x = 0; x < W; x++) buf[y * W + x] = y < g.horizon + 2 ? DCU.far2 : DCU.bank;
  // dno s oblázky
  for (let y = g.y0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = hash2(x, y);
    buf[y * W + x] = DCU.bed[y === g.y0 ? 2 : n > 0.93 ? 3 : n > 0.6 ? 1 : 0];
  }
  return buf;
}

function damLayer(g, sticks, n, overall) {
  const { W, H } = g;
  const buf = new Uint32Array(W * H);
  const curD = n ? sticks[n - 1].key * 0.97 : 0;
  const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < g.y0 + 1) buf[y * W + x] = c; };
  // bahno (výplň mezi klacky); strana proti proudu zamazaná
  const top = new Int16Array(W).fill(-1);
  for (let y = Math.max(0, Math.floor(g.y0 - g.hd * curD) - 1); y <= g.y0; y++) {
    for (let x = Math.floor(g.cx - g.bl * curD) - 1; x <= g.cx + g.br * curD + 1; x++) {
      if (x < 0 || x >= W) continue;
      const dx = x - g.cx, dy = g.y0 - y;
      const d = damD(g, dx, dy);
      if (d > curD) continue;
      if (top[x] < 0) top[x] = y;
      const n2 = hash2(x, y);
      let c;
      if (dx < 0 && d > curD - 0.12) c = DCU.plaster[y === top[x] ? 3 : n2 > 0.8 ? 2 : n2 > 0.35 ? 1 : 0];
      else c = DCU.mud[n2 > 0.9 ? 0 : n2 > 0.6 ? 3 : n2 > 0.3 ? 2 : 1];
      set(x, y, c);
    }
  }
  // kameny u paty
  const rr = rng(5 + W);
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1;
    const dx = side * (side < 0 ? g.bl : g.br) * (0.25 + rr() * 0.7) * curD;
    const rw = 2 + Math.floor(rr() * Math.max(2, g.H / 22)), rh = Math.max(2, Math.round(rw * 0.7));
    const cx = Math.round(g.cx + dx), cy = g.y0 - rh + 1;
    for (let y = -rh; y <= 0; y++) for (let x = -rw; x <= rw; x++) {
      if ((x / rw) ** 2 + (y / rh) ** 2 > 1) continue;
      const lit = x + y < -rw * 0.6 ? 4 : x + y < 0 ? 3 : x + y < rw * 0.5 ? 2 : 1;
      set(cx + x, cy + y, DCU.rock[(x / rw) ** 2 + (y / rh) ** 2 > 0.75 ? 0 : lit]);
    }
  }
  // klacky
  for (let i = 0; i < n; i++) {
    const st = sticks[i];
    // návodní strana je zamazaná bahnem, klacky z ní vykukují jen málo
    if (st.x < g.cx && st.key > curD - 0.1 && hash2(i, 3) < 0.7) continue;
    for (const [x, y, c] of stickPixels(st)) set(x, y, c);
  }
  // tráva a výhonky na vršku (hráz časem zarůstá)
  if (overall > 0.3) {
    for (let x = 0; x < W; x++) {
      if (top[x] < 0 || hash2(x, 7) > 0.22) continue;
      const h = 1 + Math.floor(hash2(x, 9) * 3);
      for (let k = 1; k <= h; k++) set(x + (k === h && hash2(x, 3) > 0.5 ? 1 : 0), top[x] - k, DCU.grass[Math.min(3, k + (hash2(x, 5) > 0.5 ? 1 : 0))]);
    }
  }
  return { buf, curD, top };
}

/**
 * Připojí scénu s hrází do elementu. Vrací { set(logs) }.
 * opts: p (velikost pixelu), h (výška v CSS px), intro (postavit od nuly), static (bez animace), key (paměť „už viděno“)
 */
function mountDam(host, logs, opts = {}) {
  const p = opts.p || 3;
  const canvas = document.createElement('canvas');
  canvas.className = 'dam-c';
  canvas.setAttribute('role', 'img');
  host.replaceChildren(canvas);
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const memKey = opts.key || 'hraz-dam-seen';
  let g, sticks, bg, layer, layerN = -1, img, frame;
  let target = logs, shownN = 0, queue = [], dust = [], lastW = 0, raf = 0, last = 0;
  let fl = null, flT = 0; // plovoucí rozptýlení: dokud hráz nečouhá nad vodu, přeplavou ji

  function build() {
    const W = Math.max(48, Math.ceil(host.clientWidth / p)), H = Math.round((opts.h || 240) / p);
    lastW = host.clientWidth;
    canvas.width = W; canvas.height = H;
    canvas.style.width = `${W * p}px`; canvas.style.height = `${H * p}px`;
    g = damGeometry(W, H, opts);
    sticks = damSticks(g);
    bg = damBackground(g);
    img = ctx.createImageData(W, H);
    frame = new Uint32Array(img.data.buffer);
    layerN = -1; queue = []; fl = null;
  }
  function label() { canvas.setAttribute('aria-label', `${levelInfo(target).name}: ${fmtLogs(target)}`); }

  function schedule(fromLogs) {
    const tN = damStickCount(sticks, target);
    if (fromLogs != null) shownN = Math.min(tN, fromLogs < 0 ? 0 : damStickCount(sticks, fromLogs));
    if (reduce || opts.static) { shownN = tN; queue = []; return; }
    if (tN < shownN) { shownN = tN; queue = []; return; }
    const queued = queue.length ? queue[queue.length - 1].i + 1 : shownN;
    if (tN <= queued) return;
    const maxAnim = opts.intro ? 900 : 70;
    if (!queue.length && tN - shownN > maxAnim) shownN = tN - maxAnim;
    const from = queue.length ? queued : shownN, k = tN - from;
    const stagger = opts.intro ? Math.max(6, Math.min(60, 5200 / k)) : Math.max(25, Math.min(170, 2600 / k));
    const t0 = Math.max(performance.now() + 250, queue.length ? queue[queue.length - 1].start + stagger : 0);
    for (let j = 0; j < k; j++) queue.push({ i: from + j, start: t0 + j * stagger });
  }

  function draw(now) {
    const { W, H } = g;
    // klacky, které už dopadly
    while (queue.length && now >= queue[0].start + 380) {
      const q = queue.shift();
      shownN = q.i + 1;
      const s = sticks[q.i];
      if (dust.length < 40) for (let k = 0; k < 3; k++) dust.push({ x: s.x + (k - 1) * 2, y: s.y - 1, t: now, vx: (k - 1) * 0.6 });
    }
    if (layerN !== shownN) {
      applyWoods(sticks, target);
      layer = damLayer(g, sticks, shownN, levelInfo(target).overall); layerN = shownN;
      layer.top = new Int16Array(W).fill(H); // nejvyšší pixel hráze v každém sloupci
      for (let i = 0; i < layer.buf.length; i++) if (layer.buf[i] && layer.top[i % W] === H) layer.top[i % W] = Math.floor(i / W);
    }
    frame.set(bg);
    const tick = Math.floor(now / 110); // voda se hýbe trhaně, jako ve staré hře
    // voda nad hrází
    const damTop = g.y0 - g.hd * layer.curD;
    const yd = g.y0 - Math.max(3, Math.round(g.H * 0.09)); // klidná hladina pod hrází
    const yw = Math.min(yd, Math.round(damTop + Math.max(2, g.hd * layer.curD * 0.14)));
    const depth = g.y0 - yw, nb = DCU.water.length;
    for (let y = yw; y < g.y0; y++) {
      const dd = y - yw;
      const f = 1 + (dd / Math.max(1, depth)) * (nb - 2), b = Math.floor(f), frac = f - b;
      for (let x = 0; x <= g.cx; x++) {
        let c;
        if (dd === 0) c = ((x * 5 + tick) % 17) < 6 ? DCU.water[0] : DCU.water[1];
        else if (dd === 1 && ((x * 7 + tick * 3) % 19) < 2) c = DCU.foam;
        else if (dd === 1) c = ((x * 3 - tick) % 23) < 3 ? DCU.water[1] : DCU.water[2];
        else c = DCU.water[Math.min(nb - 1, b + (frac > 0.6 && ((x + y) & 1) ? 1 : 0))];
        frame[y * W + x] = c;
      }
    }
    // odraz měsíce
    if (g.moon && g.moon.x < g.cx) {
      for (let k = 0; k < Math.min(depth - 1, 7); k++) {
        const y = yw + 1 + k * 2; const w = Math.max(1, g.moon.r - k) + ((tick + k) % 3) - 1;
        for (let x = g.moon.x - w; x <= g.moon.x + w; x++) if (y < g.y0 && x >= 0 && ((x + k + tick) % 4)) frame[y * W + x] = DCU.water[k < 2 ? 0 : 1];
      }
    }
    // neklidná hladina: hřebínky vln nad čarou vody
    for (let x = 0; x <= g.cx; x++) if (yw > 0 && ((x * 7 + tick * 2) % 13) < 3) frame[(yw - 1) * W + x] = DCU.water[((x + tick) % 5) ? 1 : 0];
    // plovoucí rozptýlení (zadržená hrází)
    const leftEdge = Math.floor(g.cx - g.bl * layer.curD * Math.max(0, 1 - ((g.y0 - yw) / Math.max(1, g.hd * layer.curD)) ** g.e) ** (1 / g.e));
    const room = leftEdge - 6;
    if (room > 14 && !opts.calm && yw < yd) {
      const fr = rng(21);
      const drawSprite = (sp, sx, top, fade) => sp.rows.forEach((row, ry) => {
        const Y = top + ry;
        if (Y < 0 || Y >= g.y0) return;
        for (let rx = 0; rx < row.length; rx++) {
          const ch = row[rx], X = sx + rx;
          if (ch === '.' || X < 0 || X >= leftEdge) continue;
          let col = sp.rgb[ch];
          if (Y > yw) col = mixRgb(col, hexRgb(DC.water[Math.min(nb - 1, 3 + Math.floor((Y - yw) / 6))]), Math.min(0.8, fade + 0.35)); // pod hladinou
          frame[Y * W + X] = u32(col);
        }
      });
      // ponořené, pomalu je to táhne k hrázi
      const n2 = Math.floor(room * Math.max(0, depth - 8) / 260);
      for (let k = 0; k < n2; k++) {
        const sp = DISTRACT[(k + 2) % DISTRACT.length], ph = fr() * 6.28, sp0 = fr();
        const sx = Math.round(((sp0 * room + now / 400 * (0.4 + fr() * 0.4)) % (room + 10)) - 8);
        const sy = Math.round(yw + 5 + fr() * (depth - 12) + Math.sin(now / 900 + ph));
        drawSprite(sp, sx, sy, 0.25 + 0.3 * ((sy - yw) / depth));
      }
    }
    // třpyt pod hladinou
    const sr = rng(3);
    for (let i = 0; i < g.cx / 9; i++) {
      const x = Math.floor(sr() * g.cx), y = yw + 3 + Math.floor(sr() * Math.max(1, depth - 4)), ph = Math.floor(sr() * 9);
      if (y < g.y0 && (tick + ph) % 9 < 2) frame[y * W + x] = DCU.water[2];
    }
    // potok pod hrází
    // klidná voda pod hrází: hladká hladina, pomalé odlesky, lekníny
    const slow = Math.floor(now / 700);
    for (let y = yd; y < g.y0; y++) for (let x = g.cx; x < W; x++) {
      const dd = y - yd;
      frame[y * W + x] = dd === 0 ? (((x + slow) % 31) < 4 ? DCU.water[0] : DCU.water[1]) : DCU.water[Math.min(nb - 1, 2 + dd)];
    }
    const lilyR = rng(8);
    for (let k = 0; k < Math.floor((W - g.cx) / 40); k++) {
      const lx = Math.round(g.cx + g.br * 0.9 + 6 + lilyR() * Math.max(1, W - g.cx - g.br * 0.9 - 14));
      for (let j = 0; j < 4; j++) if (lx + j < W) frame[yd * W + lx + j] = DCU.grass[j === 3 ? 0 : 2];
      if (lx + 1 < W && yd > 0 && k % 2 === 0) frame[(yd - 1) * W + lx + 1] = hexU32('#f3c6d8');
    }
    // hráz
    const lb = layer.buf;
    for (let i = 0; i < lb.length; i++) if (lb[i]) frame[i] = lb[i];
    // průsak po vzdušné straně
    if (layer.curD > 0.28) {
      const dyT = g.hd * layer.curD * 0.45;
      const xT = Math.round(g.cx + g.br * layer.curD * (1 - 0.45 ** g.e) ** (1 / g.e)) + 1, yT = Math.round(g.y0 - dyT);
      const fall = Math.max(2, yd - yT);
      for (let k = 0; k < 4; k++) {
        const y = yT + ((tick * 2 + k * Math.ceil(fall / 4)) % fall), x = xT + Math.floor((y - yT) / 6);
        if (x < W && y < yd) frame[y * W + x] = DCU.water[k % 2 ? 1 : 2];
      }
      for (let k = 0; k < 4; k++) { const x = xT + Math.floor(fall / 6) + k - 1; if (x < W && (tick + k) % 3) frame[yd * W + x] = DCU.foam; }
    }
    // vzácná dřeva se třpytí (láva žhne, vesmír bliká)
    for (let i = 0; i < shownN; i++) {
      const s = sticks[i];
      if (!s.fx || ((i * 13 + tick) % 17) > 1) continue;
      const x = Math.round(s.x + Math.cos(s.ang) * s.len * (((i * 7) % 5) / 10 - 0.2)), y = Math.round(s.y + Math.sin(s.ang) * s.len * (((i * 7) % 5) / 10 - 0.2));
      if (x >= 0 && x < W && y >= 0 && y < H && layer.buf[y * W + x]) frame[y * W + x] = hexU32(FX_SPARK[s.fx]);
    }
    if (!opts.calm) drawFloaters(now, yw, yd, damTop, leftEdge);
    // padající klacky
    for (const q of queue) {
      if (now < q.start) break;
      const k = Math.min(1, (now - q.start) / 380);
      const s = sticks[q.i];
      const oy = -(1 - k * k) * (s.y + 12);
      for (const [x, y, c] of stickPixels(s, Math.round(oy))) if (x >= 0 && x < W && y >= 0 && y < H) frame[y * W + x] = c;
    }
    // prach a cákance po dopadu
    dust = dust.filter((d) => now - d.t < 420);
    for (const d of dust) {
      const a = (now - d.t) / 420;
      const x = Math.round(d.x + d.vx * a * 6), y = Math.round(d.y - Math.sin(a * Math.PI) * 3);
      if (x >= 0 && x < W && y >= 0 && y < H) frame[y * W + x] = DCU.plaster[3];
    }
    ctx.putImageData(img, 0, 0);
  }

  // Ikonky rozptýlení plují zleva doprava. Hráz, která čouhá nad hladinu, je zastaví a hromadí se před ní;
  // nízkou hráz přeplavou po jejím hřbetu.
  function drawFloaters(now, yw, yd, damTop, leftEdge) {
    const { W } = g, nb = DCU.water.length;
    const blocked = yd - damTop >= 5;
    const bar = leftEdge - 2;
    const dt = flT ? Math.min(120, now - flT) : 0; flT = now;
    const pick = (r) => DISTRACT[Math.floor(r * DISTRACT.length)];
    // Kolik ikonek hráz zadrží, záleží na stupni: první nezastaví nic, další občas, velká skoro všechno.
    // I zadržená ikonka po chvíli přeteče přes hřbet (kromě té úplně největší hráze).
    const stage = levelInfo(target).index;
    const holdP = [0, 0.25, 0.45, 0.65, 0.8, 0.9, 0.97][stage] ?? 1;
    if (!fl) {
      const fr = rng(21 + W), n = Math.max(3, Math.round(W / 20));
      fl = Array.from({ length: n }, (_, k) => ({ x: (k + fr() * 0.6) * (W / n) - 6, sp: pick(fr()), ph: fr() * 6.28, v: 0.011 + fr() * 0.007, y: null, over: false, dec: false }));
    }
    const order = fl.slice().sort((a, b) => b.x - a.x);
    let lim = bar;
    for (const f of order) {
      const w = f.sp.rows[0].length;
      if (!f.dec && f.x + w > bar - 8) {
        f.dec = true;
        f.over = !blocked || f.x > bar - 3 || Math.random() >= holdP;
        f.until = now + (5000 + Math.random() * 14000) * (1 + holdP * 2);
      }
      // po chvíli zadržená ikonka buď přeteče přes hřbet, nebo (u velké hráze) nenápadně klesne ke dnu
      if (f.dec && !f.over && f.sink == null && now > f.until) { if (Math.random() < holdP) f.sink = 0; else f.over = true; }
      if (f.sink != null) f.sink += dt * 0.004;
      if (blocked && f.dec && !f.over) {
        f.x = Math.min(f.x + f.v * dt, lim - w);
        lim = f.x - 2 - (f.k = (f.k ?? Math.round(Math.random() * 2)));
      } else f.x += f.v * dt;
      if (f.x > W + 2 || f.sink > f.sp.rows.length + 4) { f.x = -w - 4 - Math.random() * 40; f.sp = pick(Math.random()); f.over = false; f.dec = false; f.sink = null; f.y = null; }
    }
    const lb = layer.buf, top = layer.top;
    for (const f of fl) {
      const sp = f.sp, w = sp.rows[0].length, h = sp.rows.length, sx = Math.round(f.x);
      const mid = sx + (w >> 1);
      const surf = mid <= g.cx ? yw : yd;
      // nízkou hráz přejede po jejím hřbetu
      let dSum = 0, dN = 0; // průměrná výška hráze pod ikonkou (jednotlivé trčící klacky nevadí)
      for (let X = Math.max(0, sx); X < Math.min(W, sx + w); X++) { dSum += Math.min(top[X], g.y0); dN++; }
      const dTop = dN ? Math.round(dSum / dN) : g.H;
      const want = f.sink != null ? surf - Math.ceil(h / 2) + f.sink : Math.min(surf - Math.ceil(h / 2) + Math.sin(now / 650 + f.ph), dTop - h);
      f.y = f.y == null ? want : f.y + (want - f.y) * Math.min(1, dt / 160);
      const ty = Math.round(f.y);
      sp.rows.forEach((row, ry) => {
        const Y = ty + ry;
        if (Y < 0 || Y >= g.y0) return;
        for (let rx = 0; rx < w; rx++) {
          const ch = row[rx], X = sx + rx;
          if (ch === '.' || X < 0 || X >= W) continue;
          const sl = X <= g.cx ? yw : yd;
          if (Y > sl && lb[Y * W + X]) continue; // pod vodou je hráz vpředu
          let col = sp.rgb[ch];
          if (Y > sl) col = mixRgb(col, hexRgb(DC.water[Math.min(nb - 1, 3 + Math.floor((Y - sl) / 3))]), Math.min(0.9, 0.4 + (Y - sl) * 0.08));
          frame[Y * W + X] = u32(col);
        }
      });
    }
  }

  function loop(now) {
    raf = 0;
    if (!canvas.isConnected) return;
    if (Math.abs(host.clientWidth - lastW) >= p) { build(); schedule(target); }
    if (!document.hidden && now - last > 33) { last = now; draw(now); }
    if (!opts.static) raf = requestAnimationFrame(loop);
  }

  build();
  label();
  let seen = null;
  try { seen = localStorage.getItem(memKey); } catch { /* nic */ }
  const from = opts.intro ? -1 : opts.static || seen === null ? logs : Math.min(+seen, logs);
  schedule(from);
  if (!opts.intro && !opts.static) try { localStorage.setItem(memKey, String(logs)); } catch { /* nic */ }
  if (opts.static) draw(performance.now()); else raf = requestAnimationFrame(loop);

  return {
    refresh() { layerN = -1; if (opts.static) draw(performance.now()); },
    set(v) {
      if (v === target) return;
      target = v; label();
      if (!opts.intro) try { localStorage.setItem(memKey, String(v)); } catch { /* nic */ }
      schedule();
      if (opts.static) draw(performance.now());
    },
  };
}

/* =====================================================================
   Průřez kmenem (sbírka dřev), 24×24 pixelů: kůra, běl, letokruhy,
   dřeň, prasklina a světlo zleva nahoře.
   ===================================================================== */
const woodCache = {};
// Výplň fantasy dřev: drahokam s fasetami, sopečné sklo, láva, prázdnota, vesmír.
function woodFx(w, f, a, xx, y, dx, dy, core) {
  switch (w.fx) {
    case 'gem': {
      const sec = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 8 + (f < 0.45 ? 0.5 : 0));
      let c = shadeRgb(core, (sec % 2 ? 0 : -45) + (f < 0.45 ? 28 : 0));
      if (hash2(xx * 3, y * 7) > 0.93) c = [255, 255, 255];
      return c;
    }
    case 'glass': {
      let c = shadeRgb(core, Math.round(-(dx + dy) * 1.5));
      if (Math.abs(dx - dy + 3) < 1.1 && f < 0.8) c = hexRgb('#8a6bd1');
      else if (Math.abs(dx - dy + 6) < 0.7 && f < 0.7) c = hexRgb('#4b3a78');
      return c;
    }
    case 'lava': {
      const n = hash2(Math.floor((xx + 1) / 3), Math.floor((y + 2) / 3));
      if (n > 0.62) return hexRgb('#3a1a10');
      if (n > 0.55) return hexRgb('#ffd34d');
      return shadeRgb(core, Math.round((0.4 - f) * 70));
    }
    case 'void': {
      if (f > 0.55) return mixRgb(hexRgb('#05030a'), hexRgb('#b77dff'), Math.min(1, (f - 0.55) / 0.3));
      return hash2(xx, y) > 0.96 ? hexRgb('#3d1f66') : core;
    }
    case 'stars': {
      if (f < 0.12) return hexRgb('#ffe9ff');
      if (hash2(xx * 5, y * 3) > 0.9) return hash2(y, xx) > 0.5 ? [255, 255, 255] : hexRgb('#9fd8ff');
      const sp = (Math.sin(a * 2 + f * 10) + 1) / 2;
      return mixRgb(hexRgb('#1a0f3d'), hexRgb('#7a4ae0'), sp * 0.7 + (1 - f) * 0.3);
    }
  }
  return core;
}

function woodImg(w, unlocked, size = 96) {
  const k = `${w.id}|${unlocked}`;
  if (!woodCache[k]) {
    const N = 24, c = 11.5;
    const cv = document.createElement('canvas'); cv.width = N; cv.height = N;
    const x = cv.getContext('2d');
    const im = x.createImageData(N, N), d = new Uint32Array(im.data.buffer);
    const r = rng([...w.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7));
    const harm = Array.from({ length: 4 }, (_, i) => [(r() - 0.5) * 0.9 / (i + 1), r() * 6.28]);
    const crackA = r() * 6.28;
    const core = hexRgb(w.core), bark = hexRgb(w.bark);
    const ringW = 0.72 / w.rings;
    const rad = (a) => 10.4 + harm.reduce((s, [amp, ph], i) => s + amp * Math.sin(a * (i + 2) + ph), 0);
    for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
      const dx = xx - c, dy = y - c, a = Math.atan2(dy, dx), dist = Math.hypot(dx, dy), R = rad(a), f = dist / R;
      let col = null;
      if (f > 1) {
        // obrys
        const fi = Math.hypot(dx * 0.9, dy * 0.9) / R;
        if (fi <= 1) col = unlocked ? shadeRgb(bark, -80) : hexRgb('#1d3550');
      } else if (!unlocked) {
        col = hexRgb(f > 0.86 ? '#102338' : (Math.floor(f / 0.16) % 2 ? '#0b1a2c' : '#0d1f33'));
      } else if (f > 0.86) {
        col = shadeRgb(bark, (hash2(xx, y) > 0.6 ? 18 : 0) - (dx + dy > 4 ? 30 : 0));
      } else if (w.fx) {
        col = shadeRgb(woodFx(w, f, a, xx, y, dx, dy, core), Math.round(-(dx + dy) * 0.8));
      } else {
        const wob = 0.03 * Math.sin(a * 3 + harm[0][1]);
        const rf = (f + wob) / ringW;
        const ring = Math.floor(rf), fr = rf - ring;
        if (f < 0.07) col = shadeRgb(core, -90);
        else if (f > 0.76) col = shadeRgb(core, 22); // běl
        else col = fr < 0.24 ? shadeRgb(core, -55) : ring % 2 ? shadeRgb(core, -16) : core;
        const da = Math.abs(((a - crackA + 9.42) % 6.28) - 3.14);
        if (f > 0.12 && f < 0.7 && da * dist < 0.7) col = shadeRgb(core, -100);
        col = shadeRgb(col, Math.round(-(dx + dy) * 1.2));
      }
      if (col) d[y * N + xx] = u32(col);
    }
    x.putImageData(im, 0, 0);
    woodCache[k] = cv.toDataURL();
  }
  return `<img class="wood-img" src="${woodCache[k]}" width="${size}" height="${size}" alt="">`;
}
