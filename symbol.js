/* Picks the logo mark for this page: one of three, at random, never the same as on the previous page.
   The same mark is used for the header logo (CSS mask) and the browser-tab favicon (accent green).
   Runs in <head> before first paint so there is no flash. "Previous" is remembered in localStorage,
   with window.name as a fallback for browsers that isolate localStorage per file (file:// in Firefox/Safari). */
(function () {
  var NAMES = ["anarchy", "peace", "heart"];
  /* pixel marks, 16 × 16, drawn on the same grid as everything else on the site */
  var SVG = [
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' shape-rendering='crispEdges'><path d='M5 0h6v1h-6zM3 1h2v1h-2zM6 1h4v1h-4zM11 1h2v1h-2zM2 2h1v1h-1zM6 2h4v1h-4zM13 2h1v1h-1zM1 3h1v1h-1zM5 3h2v1h-2zM9 3h2v1h-2zM14 3h1v1h-1zM1 4h1v1h-1zM5 4h2v1h-2zM9 4h2v1h-2zM14 4h1v1h-1zM0 5h1v1h-1zM5 5h2v1h-2zM9 5h2v1h-2zM15 5h1v1h-1zM0 6h1v1h-1zM4 6h2v1h-2zM10 6h2v1h-2zM15 6h1v1h-1zM0 7h1v1h-1zM4 7h2v1h-2zM10 7h2v1h-2zM15 7h1v1h-1zM0 8h1v1h-1zM3 8h2v1h-2zM11 8h2v1h-2zM15 8h1v1h-1zM0 9h1v1h-1zM3 9h2v1h-2zM11 9h2v1h-2zM15 9h1v1h-1zM0 10h1v1h-1zM3 10h10v1h-10zM15 10h1v1h-1zM1 11h3v1h-3zM12 11h3v1h-3zM1 12h3v1h-3zM12 12h3v1h-3zM1 13h2v1h-2zM13 13h2v1h-2zM1 14h4v1h-4zM11 14h4v1h-4zM1 15h2v1h-2zM5 15h6v1h-6zM13 15h2v1h-2z'/></svg>",
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' shape-rendering='crispEdges'><path d='M5 0h6v1h-6zM3 1h2v1h-2zM7 1h2v1h-2zM11 1h2v1h-2zM2 2h1v1h-1zM7 2h2v1h-2zM13 2h1v1h-1zM1 3h1v1h-1zM7 3h2v1h-2zM14 3h1v1h-1zM1 4h1v1h-1zM7 4h2v1h-2zM14 4h1v1h-1zM0 5h1v1h-1zM7 5h2v1h-2zM15 5h1v1h-1zM0 6h1v1h-1zM7 6h2v1h-2zM15 6h1v1h-1zM0 7h1v1h-1zM7 7h2v1h-2zM15 7h1v1h-1zM0 8h1v1h-1zM6 8h4v1h-4zM15 8h1v1h-1zM0 9h1v1h-1zM5 9h6v1h-6zM15 9h1v1h-1zM0 10h1v1h-1zM4 10h2v1h-2zM7 10h2v1h-2zM10 10h2v1h-2zM15 10h1v1h-1zM1 11h1v1h-1zM3 11h2v1h-2zM7 11h2v1h-2zM11 11h2v1h-2zM14 11h1v1h-1zM1 12h3v1h-3zM7 12h2v1h-2zM12 12h3v1h-3zM1 13h2v1h-2zM7 13h2v1h-2zM13 13h2v1h-2zM3 14h2v1h-2zM7 14h2v1h-2zM11 14h2v1h-2zM5 15h6v1h-6z'/></svg>",
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' shape-rendering='crispEdges'><path d='M2 2h4v1h-4zM10 2h4v1h-4zM1 3h6v1h-6zM9 3h6v1h-6zM0 4h16v1h-16zM0 5h16v1h-16zM0 6h16v1h-16zM0 7h16v1h-16zM1 8h14v1h-14zM2 9h12v1h-12zM3 10h10v1h-10zM4 11h8v1h-8zM5 12h6v1h-6zM6 13h4v1h-4zM7 14h2v1h-2z'/></svg>"
  ];
  /* the mark gets one of the section colours, a different one on every page load */
  var COLS = ["#f0c848", "#7fe0a8", "#7cc4e8", "#ec685a", "#e67aa9", "#b49cf0", "#a9bba0"];
  var lc = -1; try { lc = parseInt(localStorage.getItem("logoCol"), 10); } catch (e) {}
  var ci; do { ci = Math.floor(Math.random() * COLS.length); } while (ci === lc);
  try { localStorage.setItem("logoCol", String(ci)); } catch (e) {}
  document.documentElement.style.setProperty("--logo-c", COLS[ci]);
  var GREEN = COLS[ci]; /* favicon in the same colour */
  var KEY = "logoMark";
  var last = -1;
  try {
    var v = parseInt(localStorage.getItem(KEY), 10);
    if (v >= 0 && v < NAMES.length) last = v;
  } catch (e) {}
  if (last < 0) {
    var m = /(?:^|;)logoMark=(\d+)/.exec(window.name || "");
    if (m && +m[1] < NAMES.length) last = +m[1];
  }
  var pick;
  do { pick = Math.floor(Math.random() * NAMES.length); } while (pick === last);
  try { localStorage.setItem(KEY, String(pick)); } catch (e) {}
  try {
    var rest = (window.name || "").replace(/(^|;)logoMark=\d+/, "").replace(/^;/, "");
    window.name = (rest ? rest + ";" : "") + "logoMark=" + pick;
  } catch (e) {}

  var root = document.documentElement;
  var svg = SVG[pick];
  root.setAttribute("data-sym", NAMES[pick]);
  root.style.setProperty("--logo", 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")');

  /* favicon: same shape, accent green */
  var fav = svg.replace("<path ", "<path fill='" + GREEN + "' ");
  var link = document.createElement("link");
  link.rel = "icon";
  link.type = "image/svg+xml";
  link.href = "data:image/svg+xml," + encodeURIComponent(fav);
  document.head.appendChild(link);

  /* the mark in the header slowly morphs from one symbol into the next, pixel by pixel:
     every lit pixel of the old mark walks to the nearest free pixel of the new one */
  var paused = false, brandEl = null, cur = pick;
  function cells(svgText) {
    var out = [], re = /M(\d+) (\d+)h(\d+)v1/g, m;
    while ((m = re.exec(svgText))) for (var k = 0; k < +m[3]; k++) out.push([+m[1] + k, +m[2]]);
    return out;
  }
  var CELLS = SVG.map(cells);
  function toSvg(list) {
    var seen = {}, d = "";
    for (var i = 0; i < list.length; i++) {
      var x = list[i][0], y = list[i][1], k = x + "," + y;
      if (seen[k] || x < 0 || y < 0 || x > 15 || y > 15) continue;
      seen[k] = 1; d += "M" + x + " " + y + "h1v1h-1z";
    }
    return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' shape-rendering='crispEdges'><path d='" + d + "'/></svg>";
  }
  function setMark(svgText) { if (brandEl) brandEl.style.setProperty("--logo", 'url("data:image/svg+xml,' + encodeURIComponent(svgText) + '")'); }
  function pairs(a, b) {
    /* stretch both lists to the same length, then pair them greedily by distance */
    var n = Math.max(a.length, b.length), A = [], B = [], i;
    for (i = 0; i < n; i++) { A.push(a[Math.floor(i * a.length / n)]); B.push(b[Math.floor(i * b.length / n)]); }
    var all = [];
    for (i = 0; i < n; i++) for (var j = 0; j < n; j++) {
      var dx = A[i][0] - B[j][0], dy = A[i][1] - B[j][1];
      all.push([dx * dx + dy * dy + Math.random() * .3, i, j]);
    }
    all.sort(function (p, q) { return p[0] - q[0]; });
    var ua = {}, ub = {}, res = [];
    for (i = 0; i < all.length && res.length < n; i++) {
      var p = all[i]; if (ua[p[1]] || ub[p[2]]) continue;
      ua[p[1]] = ub[p[2]] = 1; res.push([A[p[1]], B[p[2]], Math.random() * .35]);
    }
    return res;
  }
  var HOLD = 3800, MORPH = 2200;
  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function morph() {
    if (paused || document.hidden) { setTimeout(morph, HOLD); return; }
    var next = (cur + 1) % NAMES.length, ps = pairs(CELLS[cur], CELLS[next]), t0 = performance.now(), last = "";
    (function step(now) {
      var t = Math.min(1, (now - t0) / MORPH);
      if (paused) return setTimeout(morph, HOLD);
      var list = ps.map(function (p) {
        var k = ease(Math.max(0, Math.min(1, (t - p[2] * .6) / (1 - p[2] * .6))));
        return [Math.round(p[0][0] + (p[1][0] - p[0][0]) * k), Math.round(p[0][1] + (p[1][1] - p[0][1]) * k)];
      });
      var s = toSvg(list);
      if (s !== last) { setMark(s); last = s; }
      if (t < 1) return requestAnimationFrame(step);
      cur = next; setMark(SVG[cur]); root.setAttribute("data-sym", NAMES[cur]);
      setTimeout(morph, HOLD);
    })(t0);
  }
  function startMorph() {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    brandEl = document.querySelector(".site-header .brand"); if (!brandEl) return;
    setTimeout(morph, HOLD);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startMorph); else startMorph();

  /* lets the easter eggs borrow a mark for a moment */
  window.qrLogo = {
    show: function (name) {
      var i = NAMES.indexOf(name); if (i < 0) return;
      paused = true; if (brandEl) brandEl.style.removeProperty("--logo");
      root.style.setProperty("--logo", 'url("data:image/svg+xml,' + encodeURIComponent(SVG[i]) + '")');
      root.setAttribute("data-sym", name);
    },
    reset: function () {
      root.style.setProperty("--logo", 'url("data:image/svg+xml,' + encodeURIComponent(SVG[cur]) + '")'); root.setAttribute("data-sym", NAMES[cur]);
      if (brandEl) setMark(SVG[cur]); paused = false;
    }
  };
})();
/* Cats: on. Set QR_CATS to false to hide the cats, their paw prints, the yarn and the petting achievements. */
window.QR_CATS = false;
if (!window.QR_CATS) document.documentElement.classList.add("no-cats");
/* English only now: forget an old choice of Czech. */
try { localStorage.removeItem("qr:theme"); localStorage.removeItem("qr:lang"); } catch (e) {}
