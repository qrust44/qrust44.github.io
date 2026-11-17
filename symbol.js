/* Picks the logo mark for this page: one of three, at random, never the same as on the previous page.
   The same mark is used for the header logo (CSS mask) and the browser-tab favicon (accent green).
   Runs in <head> before first paint so there is no flash. "Previous" is remembered in localStorage,
   with window.name as a fallback for browsers that isolate localStorage per file (file:// in Firefox/Safari). */
(function () {
  var NAMES = ["anarchy", "peace", "heart"];
  var SVG = [
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='20 20 1240 1240'><circle cx='640' cy='640' r='556' fill='none' stroke='black' stroke-width='128'/><path fill-rule='evenodd' d='M578 140L706 140L1097 951L1005 1063L860 760L428 760L277 1069L188 956Z M642 313L797 632L489 632Z'/></svg>",
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1800 1800'><path fill-rule='evenodd' d='M856 1799C319 1770 -73 1285 12 756C51 510 196 287 406 149C805 -114 1337 -20 1623 365C1783 580 1838 858 1773 1116C1681 1484 1373 1753 995 1795C960 1799 891 1801 856 1799ZM816 1361L816 1097L629 1283C467 1445 443 1470 444 1471C540 1548 658 1601 779 1621C799 1624 809 1626 813 1626L816 1626L816 1361ZM1012 1622C1138 1603 1252 1553 1356 1471C1357 1470 1334 1446 1171 1283L984 1097L984 1361L984 1626L990 1626C993 1625 1003 1624 1012 1622ZM570 1103L816 858L816 516C816 196 816 174 814 174C810 174 776 179 760 183C578 218 413 325 305 477C129 725 123 1051 291 1303C303 1322 323 1349 324 1349C324 1349 435 1238 570 1103ZM1486 1336C1651 1114 1677 822 1554 574C1447 361 1240 211 1005 177C995 175 987 174 986 174C984 174 984 191 984 516L984 857L1230 1103C1365 1238 1476 1349 1476 1349C1476 1349 1481 1343 1486 1336Z'/></svg>",
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1714 1565'><path fill-rule='evenodd' d='M835 1545C736 1452 654 1379 505 1249C366 1128 333 1099 280 1049C115 894 43 777 14 614C1 544 -3 443 4 385C30 177 188 23 397 3C576 -15 745 73 849 238L857 251L862 243C966 75 1136 -15 1317 3C1526 23 1684 177 1710 386C1717 441 1713 534 1701 606C1675 762 1610 876 1465 1020C1412 1072 1367 1112 1226 1234C1064 1374 981 1449 885 1539C870 1553 857 1565 857 1565C857 1565 847 1556 835 1545Z'/></svg>"
  ];
  /* the mark gets one of the section colours, a different one on every page load */
  var COLS = ["#f2c49b", "#7fe0a8", "#7cc4e8", "#f0a050", "#e67aa9", "#b49cf0", "#a9bba0"];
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
  var fav = svg.replace("stroke='black'", "stroke='" + GREEN + "'").replace(/<path /, "<path fill='" + GREEN + "' ").replace("fill-rule='evenodd' d=", "fill-rule='evenodd' d=");
  var link = document.createElement("link");
  link.rel = "icon";
  link.type = "image/svg+xml";
  link.href = "data:image/svg+xml," + encodeURIComponent(fav);
  document.head.appendChild(link);

  /* lets the easter eggs borrow a mark for a moment */
  window.qrLogo = {
    show: function (name) {
      var i = NAMES.indexOf(name); if (i < 0) return;
      root.style.setProperty("--logo", 'url("data:image/svg+xml,' + encodeURIComponent(SVG[i]) + '")');
      root.setAttribute("data-sym", name);
    },
    reset: function () { root.style.setProperty("--logo", 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'); root.setAttribute("data-sym", NAMES[pick]); }
  };
})();
/* Cats: on. Set QR_CATS to false to hide the cats, their paw prints, the yarn and the petting achievements. */
window.QR_CATS = false;
if (!window.QR_CATS) document.documentElement.classList.add("no-cats");
/* Language, set before the first paint so nothing flashes. */
(function () {
  var r = document.documentElement, th = null, lg = null;
  try { th = localStorage.getItem("qr:theme"); lg = localStorage.getItem("qr:lang"); } catch (e) {}
  try { localStorage.removeItem("qr:theme"); } catch (e) {}
  if (lg === "cs") { r.setAttribute("lang", "cs"); r.classList.add("i18n-wait"); setTimeout(function () { r.classList.remove("i18n-wait"); }, 1500); }
})();
