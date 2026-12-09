import { t, setLang, getLang, fmt, fmt1, detectLang } from "./i18n.js";
import { FOODS, norm } from "./foods.js";
import * as S from "./store.js";
import { startScan, lookupOFF, validEAN } from "./scan.js";

const VERSION = "1.0.0";
const $ = s => document.querySelector(s);
const app = $("#app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const r5 = v => Math.round(v / 5) * 5, r10 = v => Math.round(v / 10) * 10;

const ua = navigator.userAgent;
const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(ua);
const isMobile = isIOS || isAndroid || /Mobile|Mobi/.test(ua);
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
let installEvt = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; });

const P = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC = {
  scan: P('<path d="M3 7V4h3M18 4h3v3M21 17v3h-3M6 20H3v-3M7 8v8M10 8v8M13 8v8M16 8v8"/>'),
  search: P('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3"/>'),
  quick: P('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
  recent: P('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  gear: P('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  left: P('<path d="m15 18-6-6 6-6"/>'), right: P('<path d="m9 18 6-6-6-6"/>'),
  x: P('<path d="M18 6 6 18M6 6l12 12"/>'),
  star: P('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
  starOn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  share: P('<path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1"/>'),
  dots: P('<circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/>'),
  dotsH: P('<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>'),
  back: P('<path d="m15 18-6-6 6-6"/>'), book: P('<path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/>'),
  tabs: P('<rect x="4" y="7" width="13" height="13" rx="2"/><path d="M8 4h10a2 2 0 0 1 2 2v10"/>'),
  plus: P('<path d="M12 5v14M5 12h14"/>'), edit: P('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
};
// The bitten ring. Bites are cut out with a mask, so it works in one colour on anything.
const LOGO = (cls = "") => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><mask id="lb${cls}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/><circle cx="70.7" cy="11.2" r="10"/><circle cx="81.1" cy="18.9" r="10"/><circle cx="88.8" cy="29.3" r="10"/></mask><circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" stroke-width="16" mask="url(#lb${cls})"/></svg>`;
const bites = (deg, R = 96, r = 13) => [-13, 0, 13].map(o => { const a = (deg + o) * Math.PI / 180; return `<circle cx="${(100 + R * Math.cos(a)).toFixed(1)}" cy="${(100 + R * Math.sin(a)).toFixed(1)}" r="${r}" fill="#000"/>`; }).join("");

/* ---------- settings and targets ---------- */
const NUTS = [["p", "protein"], ["c", "carbs"], ["f", "fat"], ["fib", "fiber"], ["sug", "sugar"], ["salt", "salt"]];
const tracked = tr => ({ kcal: [], protein: ["p"], macros: ["p", "c", "f"], all: ["p", "c", "f", "fib", "sug", "salt"] }[tr] || ["p"]);
const DEF = { lang: null, track: "protein", goal: "keep", body: { sex: "m", age: 30, height: 175, weight: 75, act: 2 }, kcal: { rest: 2200, train: 2550 }, tg: { p: 120, c: 260, f: 75, fib: 30, sug: 50, salt: 5 }, onboarded: false };
let ST = Object.assign(structuredClone(DEF), S.get("settings", {}));

function calc(body, goal) {
  const { sex, age, height, weight, act } = body;
  const base = 10 * weight + 6.25 * height - 5 * age + (sex === "m" ? 5 : sex === "f" ? -161 : -78);
  const tdee = base * [1.2, 1.375, 1.55, 1.725][clamp(act, 1, 4) - 1];
  const rest = Math.max(1200, r10(tdee + { lose: -500, keep: 0, gain: 300 }[goal]));
  const p = r5(weight * (goal === "keep" ? 1.6 : 1.8));
  const f = r5(rest * .3 / 9);
  return { kcal: { rest, train: rest + 350 }, tg: { p, c: Math.max(50, r5((rest - p * 4 - f * 9) / 4)), f, fib: 30, sug: 50, salt: 5 } };
}
const saveST = () => S.set("settings", ST);

/* ---------- days ---------- */
let cur = S.dayKey(new Date());
const day = k => S.get("d:" + k, { mode: null, items: [] });
const saveDay = (k, d) => S.set("d:" + k, d);
const modeOf = k => day(k).mode || "rest";
const goalKcal = k => ST.kcal[modeOf(k)] || ST.kcal.rest;
// Carbs follow the training-day extra calories.
const goalOf = (k, n) => n === "c" && modeOf(k) === "train" ? ST.tg.c + Math.round((ST.kcal.train - ST.kcal.rest) / 4) : ST.tg[n];
const sumDay = k => day(k).items.reduce((s, e) => { for (const n of ["kcal", ...NUTS.map(x => x[0])]) s[n] += e.n[n] || 0; return s; }, { kcal: 0, p: 0, c: 0, f: 0, fib: 0, sug: 0, salt: 0 });
const mealNow = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h < 10.5 ? "b" : h < 14.5 ? "l" : h < 17 ? "s" : h < 21.5 ? "d" : "s"; };
const calcN = (per, g) => { const n = {}; for (const k of ["kcal", "p", "c", "f", "fib", "sug", "salt"]) n[k] = per[k] == null ? null : per[k] * g / 100; return n; };

/* ---------- products and favourites ---------- */
const products = () => S.get("products", {});
const saveProduct = p => { const all = products(); all[p.code] = p; S.set("products", all); };
const favs = () => S.get("favs", []);
const isFav = ref => favs().some(f => f.ref === ref);
const toggleFav = item => {
  const f = favs(), i = f.findIndex(x => x.ref === item.ref);
  if (i >= 0) f.splice(i, 1); else f.unshift({ ref: item.ref, name: item.name, sub: item.sub || "", per: item.per, portions: item.portions || [], g: item.g || 100 });
  S.set("favs", f);
};
const foodItem = f => ({ ref: f.id, name: getLang() === "cs" ? f.cs : f.en, sub: "", per: f.per, portions: f.portions.map(p => ({ g: p.g, label: getLang() === "cs" ? p.cs : p.en })) });
const prodItem = p => ({ ref: "p:" + p.code, name: p.name, sub: p.brand || "", per: p.per, portions: p.serving ? [{ g: p.serving, label: t("serving") }] : [] });

/* ---------- toast ---------- */
let toastT = 0;
function toast(msg, undo) {
  let el = $(".toast");
  if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.className = "toast" + (undo ? "" : " solo");
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button type="button">${t("undo")}</button>` : ""}`;
  if (undo) el.querySelector("button").onclick = () => { undo(); el.classList.remove("on"); };
  requestAnimationFrame(() => el.classList.add("on"));
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 4000);
}

/* ---------- sheets ---------- */
let sheetEl = null, scrimEl = null, sheetCleanup = null;
function openSheet(title, body, foot = "", head = "") {
  closeSheet(true);
  scrimEl = document.createElement("div"); scrimEl.className = "scrim";
  sheetEl = document.createElement("div"); sheetEl.className = "sheet"; sheetEl.setAttribute("role", "dialog"); sheetEl.setAttribute("aria-modal", "true");
  sheetEl.innerHTML = `<div class="sh-h"><h2>${esc(title)}</h2>${head}<button class="icon" data-close aria-label="${t("close")}">${IC.x}</button></div><div class="sh-b">${body}</div>${foot ? `<div class="sh-f">${foot}</div>` : ""}`;
  document.body.append(scrimEl, sheetEl);
  scrimEl.onclick = () => closeSheet();
  sheetEl.querySelector("[data-close]").onclick = () => closeSheet();
  requestAnimationFrame(() => { scrimEl.classList.add("on"); sheetEl.classList.add("on"); });
  if (!history.state?.sheet) history.pushState({ sheet: 1 }, "");
  return sheetEl;
}
function closeSheet(silent) {
  if (sheetCleanup) { sheetCleanup(); sheetCleanup = null; }
  if (!sheetEl) return;
  const s = sheetEl, c = scrimEl; sheetEl = scrimEl = null;
  s.classList.remove("on"); c.classList.remove("on");
  setTimeout(() => { s.remove(); c.remove(); }, 300);
  if (!silent && history.state?.sheet) history.back();
}
addEventListener("popstate", () => { if (sheetEl) closeSheet(true); });

/* ---------- views ---------- */
let ob = null, guideTimer = 0;
function render() {
  clearInterval(guideTimer);
  if (!isMobile && !standalone() && !sessionStorage.getItem("sousto-desk")) return renderDesk();
  if (!ST.onboarded) return renderOb();
  renderMain();
}

function renderDesk() {
  const url = location.origin + location.pathname;
  app.innerHTML = `<div class="desk"><div class="card">${LOGO("mark")}<h1>${t("desktopT")}</h1><p class="sub">${t("desktopS")}</p><canvas id="qr" width="480" height="480" aria-label="QR"></canvas><div class="url">${esc(url)}</div>
  <div class="seg" role="group" aria-label="${t("language")}"><button data-l="en" aria-pressed="${getLang() === "en"}">EN</button><button data-l="cs" aria-pressed="${getLang() === "cs"}">CS</button></div>
  <button class="link" id="anyway">${t("desktopAnyway")}</button></div></div>`;
  app.querySelector(".mark").style.cssText = "width:88px;height:88px;color:var(--pisd)";
  app.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { setLang(b.dataset.l); ST.lang = b.dataset.l; saveST(); render(); });
  $("#anyway").onclick = () => { sessionStorage.setItem("sousto-desk", "1"); render(); };
  const draw = () => {
    const q = window.qrcode(0, "M"); q.addData(url); q.make();
    const cv = $("#qr"); if (!cv) return;
    const g = cv.getContext("2d"), n = q.getModuleCount(), cell = Math.floor(cv.width / n), off = Math.floor((cv.width - cell * n) / 2);
    g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = "#22351c";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(off + c * cell, off + r * cell, cell, cell);
  };
  if (window.qrcode) draw();
  else { const s = document.createElement("script"); s.src = "vendor/qrcode.js"; s.onload = draw; document.head.appendChild(s); }
}

/* onboarding */
function renderOb() {
  if (!ob) ob = { step: 0, track: ST.track, goal: ST.goal, body: { ...ST.body }, kcal: { ...ST.kcal }, tg: { ...ST.tg }, manual: false };
  const steps = standalone() ? 5 : 6, s = ob.step;
  const dots = `<div class="dots" aria-hidden="true">${Array.from({ length: steps - 1 }, (_, i) => `<i class="${i === s - 1 ? "on" : ""}"></i>`).join("")}</div>`;
  const top = s ? `<div class="obtop"><button class="icon" data-ob="back" aria-label="${t("back")}">${IC.left}</button>${dots}<span style="width:44px"></span></div>` : "";
  const opt = (name, val, cur) => `<button class="opt" role="radio" aria-checked="${val === cur}" data-pick="${name}" data-v="${val}"><b>${t(name === "track" ? "trk_" + val : "goal_" + val)}</b><small>${t((name === "track" ? "trk_" : "goal_") + val + "_d")}</small><i class="tick"></i></button>`;
  let body = "", foot = `<button class="btn" data-ob="next">${t("next")}</button>`;
  if (s === 0) {
    body = `<div class="hello">${LOGO("mark")}<div class="word">sousto</div><div class="tag">${t("tagline")}</div>
      <div class="seg" role="group" aria-label="${t("language")}"><button data-l="en" aria-pressed="${getLang() === "en"}">English</button><button data-l="cs" aria-pressed="${getLang() === "cs"}">Čeština</button></div></div>`;
    foot = `<button class="btn" data-ob="next">${t("start")}</button><p class="sub" style="text-align:center;font-size:14px;margin:4px 0 0">${t("noAccount")}</p>`;
  } else if (s === 1) {
    body = `<h1>${t("obTrackT")}</h1><p class="sub">${t("obTrackS")}</p><div class="opts" role="radiogroup">${["kcal", "protein", "macros", "all"].map(v => opt("track", v, ob.track)).join("")}</div>`;
  } else if (s === 2) {
    body = `<h1>${t("obGoalT")}</h1><div class="opts" role="radiogroup">${["lose", "keep", "gain"].map(v => opt("goal", v, ob.goal)).join("")}</div>`;
  } else if (s === 3) {
    const b = ob.body;
    body = `<h1>${t("obBodyT")}</h1><p class="sub">${t("obBodyS")}</p>
      <div class="fld"><span>${t("sex")}</span><div class="pills">${["m", "f", "x"].map(v => `<button class="pill" data-sex="${v}" aria-pressed="${b.sex === v}">${t("sex_" + v)}</button>`).join("")}</div></div>
      <div class="fields">${bodyField("age", b.age, t("years"))}${bodyField("height", b.height, "cm")}${bodyField("weight", b.weight, "kg")}</div>
      <div class="fld"><span>${t("activity")}</span><div class="opts">${[1, 2, 3, 4].map(v => `<button class="opt" role="radio" aria-checked="${b.act === v}" data-act="${v}" style="min-height:52px;padding:10px 16px"><b style="font-size:16px">${t("act_" + v)}</b><i class="tick"></i></button>`).join("")}</div></div>`;
    foot = `<button class="btn" data-ob="next">${t("next")}</button><button class="link" data-ob="manual">${t("setManually")}</button>`;
  } else if (s === 4) {
    if (!ob.manual) Object.assign(ob, calc(ob.body, ob.goal));
    body = `<h1>${t("obTargetsT")}</h1><p class="sub">${ob.manual ? "" : t("obTargetsS")}</p>${targetFields(ob, ob.track)}`;
    foot = `<button class="btn" data-ob="next">${standalone() ? t("done") : t("next")}</button>`;
  } else {
    body = `<h1>${t("obInstallT")}</h1><p class="sub">${t("obInstallS")}</p>${guideHTML()}`;
    foot = `${installEvt ? `<button class="btn ras" data-ob="install">${t("installNow")}</button>` : ""}<button class="btn ${installEvt ? "ghost" : ""}" data-ob="finish">${installEvt ? t("later") : t("done")}</button>`;
  }
  app.innerHTML = `<div class="ob">${top}<div class="grow" style="display:grid;gap:14px;align-content:start">${body}</div><div class="foot">${foot}</div></div>`;
  const mk = app.querySelector(".hello .mark"); if (mk) mk.classList.add("mark");
  if (s === 5) startGuide();
  bindOb();
}
const bodyField = (k, v, unit) => `<label class="fld"><span>${t(k)}</span><div class="inp"><input id="b-${k}" type="number" inputmode="numeric" value="${v}" min="1" max="300"><em>${unit}</em></div></label>`;
function targetFields(src, track) {
  const n = tracked(track), unit = k => k === "salt" ? "g" : "g";
  return `<div class="tg"><label class="fld"><span>${t("kcalRest")}</span><div class="inp"><input data-tk="rest" type="number" inputmode="numeric" value="${src.kcal.rest}"><em>kcal</em></div></label>
    <label class="fld"><span>${t("kcalTrain")}</span><div class="inp"><input data-tk="train" type="number" inputmode="numeric" value="${src.kcal.train}"><em>kcal</em></div></label>
    ${n.map(k => `<label class="fld"><span>${t(NUTS.find(x => x[0] === k)[1])}</span><div class="inp"><input data-tn="${k}" type="number" inputmode="decimal" value="${src.tg[k]}"><em>${unit(k)}</em></div></label>`).join("")}</div>`;
}
function readTargets(root, dst) {
  root.querySelectorAll("[data-tk]").forEach(i => { const v = parseFloat(i.value); if (v > 0) dst.kcal[i.dataset.tk] = Math.round(v); });
  root.querySelectorAll("[data-tn]").forEach(i => { const v = parseFloat(String(i.value).replace(",", ".")); if (v >= 0) dst.tg[i.dataset.tn] = v; });
}
function readBody() {
  for (const k of ["age", "height", "weight"]) { const v = parseFloat($("#b-" + k)?.value); if (v > 0) ob.body[k] = v; }
}
function bindOb() {
  app.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { setLang(b.dataset.l); ST.lang = b.dataset.l; saveST(); renderOb(); });
  app.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => { ob[b.dataset.pick] = b.dataset.v; renderOb(); });
  app.querySelectorAll("[data-sex]").forEach(b => b.onclick = () => { readBody(); ob.body.sex = b.dataset.sex; renderOb(); });
  app.querySelectorAll("[data-act]").forEach(b => b.onclick = () => { readBody(); ob.body.act = +b.dataset.act; renderOb(); });
  app.querySelectorAll("[data-ob]").forEach(b => b.onclick = async () => {
    const a = b.dataset.ob;
    if (ob.step === 3) readBody();
    if (ob.step === 4) readTargets(app, ob);
    if (a === "back") { ob.step--; if (ob.step === 3) ob.manual = false; }
    else if (a === "manual") { ob.manual = true; ob.step = 4; }
    else if (a === "next") { if (ob.step === 4 && standalone()) return finishOb(); ob.step++; }
    else if (a === "install") { installEvt.prompt(); const r = await installEvt.userChoice.catch(() => null); installEvt = null; return finishOb(); }
    else if (a === "finish") return finishOb();
    renderOb(); scrollTo(0, 0);
  });
}
function finishOb() {
  Object.assign(ST, { track: ob.track, goal: ob.goal, body: ob.body, kcal: ob.kcal, tg: ob.tg, onboarded: true, lang: getLang() });
  saveST(); ob = null; render(); scrollTo(0, 0);
}

/* install guide: an animated phone that shows the three taps */
function guideHTML() {
  const ios = isIOS || !isAndroid;
  const s = ios ? ["ios1", "ios2", "ios3"] : ["and1", "and2", "and3"];
  const mock = ios
    ? `<div class="mock" id="mock"><div class="bar">${IC.back}<span style="opacity:.4">${IC.right}</span><span class="hi" id="m-share">${IC.share}</span>${IC.book}${IC.tabs}</div>
        <div class="msheet" id="m-sheet"><div class="row">${getLang() === "cs" ? "Kopírovat" : "Copy"} ${IC.tabs}</div><div class="row">${getLang() === "cs" ? "Přidat do záložek" : "Add Bookmark"} ${IC.book}</div><div class="row hi2">${getLang() === "cs" ? "Přidat na plochu" : "Add to Home Screen"} ${IC.plus}</div></div>
        <div class="confirm" id="m-conf"><div class="ct"><span>${t("cancel")}</span><span>${getLang() === "cs" ? "Přidat na plochu" : "Add to Home Screen"}</span><b class="hi">${t("add")}</b></div><div class="ap"><div>${LOGO()}</div><b>Sousto</b></div></div></div>`
    : `<div class="mock" id="mock"><div class="bar top"><span style="font-size:13px">hrot.org/sousto</span><span class="hi" id="m-share">${IC.dots}</span></div>
        <div class="menu" id="m-sheet"><div class="row">${getLang() === "cs" ? "Nová karta" : "New tab"}</div><div class="row">${getLang() === "cs" ? "Záložky" : "Bookmarks"}</div><div class="row hi2">${getLang() === "cs" ? "Instalovat aplikaci" : "Install app"}</div></div>
        <div class="confirm" id="m-conf"><div class="ap"><div>${LOGO()}</div><b>Sousto</b></div><div class="ct"><span>${t("cancel")}</span><b class="hi">${getLang() === "cs" ? "Instalovat" : "Install"}</b></div></div></div>`;
  return `<div class="guide">${mock}${s.map((k, i) => `<div class="stepbox" data-gs="${i}"><span class="n">${i + 1}</span><span>${t(k)}</span></div>`).join("")}${ios && /CriOS|FxiOS|EdgiOS/.test(ua) ? `<p class="small">${t("iosOtherBrowser")}</p>` : ""}</div>`;
}
function startGuide() {
  const m = $("#mock"); if (!m) return;
  m.querySelectorAll(".confirm svg, .ap svg").forEach(s => { s.style.cssText = "width:36px;height:36px;color:#b5d06a"; });
  let f = 0;
  const show = () => {
    $("#m-sheet")?.classList.toggle("on", f === 1);
    $("#m-conf")?.classList.toggle("on", f === 2);
    $("#m-share")?.classList.toggle("hi", f === 0);
    app.querySelectorAll("[data-gs]").forEach(b => b.classList.toggle("on", +b.dataset.gs === f));
    f = (f + 1) % 3;
  };
  show();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) guideTimer = setInterval(show, 2200);
}

/* main screen */
let lastF = 0;
function dayLabel(k) {
  const d = S.parseDay(k), today = S.dayKey(new Date()), y = new Date(); y.setDate(y.getDate() - 1);
  if (k === today) return t("today");
  if (k === S.dayKey(y)) return t("yesterday");
  return d.toLocaleDateString(getLang() === "cs" ? "cs-CZ" : "en-GB", { weekday: "short", day: "numeric", month: "short" });
}
function renderMain() {
  const d = day(cur), sum = sumDay(cur), goal = goalKcal(cur), left = goal - sum.kcal, over = left < 0;
  const f = clamp(sum.kcal / goal, 0, 1), C = 2 * Math.PI * 80, isToday = cur === S.dayKey(new Date());
  const n = tracked(ST.track);
  const nb = k => { const g = goalOf(cur, k), v = sum[k], pc = g ? clamp(v / g * 100, 0, 100) : 0, lim = k === "sug" || k === "salt";
    return `<div class="nb ${k === "c" ? "c" : k === "f" ? "f" : ["fib", "sug", "salt"].includes(k) ? "x" : ""} ${lim && v > g ? "full" : ""}"><div class="l"><span>${t(NUTS.find(x => x[0] === k)[1])}</span><span>${k === "salt" ? fmt1(v) : fmt(v)} / ${k === "salt" ? fmt1(g) : fmt(g)} g</span></div><div class="bar"><i style="width:${pc}%"></i></div></div>`; };
  const meals = ["b", "l", "d", "s"].map(m => {
    const it = d.items.filter(e => e.meal === m); if (!it.length) return "";
    const tot = it.reduce((s, e) => s + (e.n.kcal || 0), 0);
    return `<div class="meal"><h3>${t("meal_" + m)}<span>${fmt(tot)} kcal</span></h3>${it.map(e => `<button class="ent" data-ent="${e.id}"><span class="nm"><span>${esc(e.name)}</span><small>${esc([e.g ? fmt(e.g) + " g" : "", e.sub].filter(Boolean).join(" · "))}</small></span><b>${fmt(e.n.kcal || 0)} kcal</b></button>`).join("")}</div>`;
  }).join("");
  app.innerHTML = `
  <div class="top"><button class="icon" data-day="-1" aria-label="−1">${IC.left}</button><button class="day" data-day="0">${esc(dayLabel(cur))}</button><button class="icon" data-day="1" aria-label="+1" ${isToday ? 'style="visibility:hidden"' : ""}>${IC.right}</button><button class="icon" id="set" aria-label="${t("settings")}">${IC.gear}</button></div>
  <div class="modebar"><button class="chip ${modeOf(cur) === "train" ? "tr" : ""}" id="mode">${t(modeOf(cur))} · ${fmt(goal)} kcal</button></div>
  <div class="ringw"><svg viewBox="0 0 200 200" role="img" aria-label="${fmt(Math.abs(left))} ${over ? t("over") : t("left")}">
    <defs><mask id="ab" maskUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="240"><rect x="-20" y="-20" width="240" height="240" fill="#fff"/><g id="bm">${f > 0 ? bites(-90 + 360 * Math.min(lastF, .999)) : ""}</g></mask></defs>
    <circle cx="100" cy="100" r="80" fill="none" stroke="var(--line)" stroke-width="22"/>
    <g mask="url(#ab)"><circle id="arc" cx="100" cy="100" r="80" fill="none" stroke="${over ? "var(--ras)" : "var(--pisd)"}" stroke-width="22" stroke-linecap="round" transform="rotate(-90 100 100)" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${(C * (1 - lastF)).toFixed(2)}" ${f > 0 ? "" : 'opacity="0"'}/></g></svg>
    <div class="ringc ${over ? "over" : ""}"><b>${fmt(Math.abs(left))}</b><span>${over ? t("over") : t("left")}</span><span>${t("of")} ${fmt(goal)}</span></div></div>
  ${over ? `<p class="overmsg">${t("overMsg")}</p>` : ""}
  ${n.length ? `<div class="nut ${n.length >= 3 ? "cols" : ""}">${n.map(nb).join("")}</div>` : ""}
  <div class="acts">${["scan", "search", "quick", "recent"].map(a => `<button class="act" data-a="${a}"><span>${IC[a]}</span>${t(a)}</button>`).join("")}</div>
  ${meals || `<div class="emptyst"><b>${t("empty")}</b>${t("emptyHint")}</div>`}`;
  // Animate the arc (and its bite) from where it was.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const arc = $("#arc"); if (!arc) return;
    arc.style.strokeDashoffset = (C * (1 - f)).toFixed(2);
    $("#bm").innerHTML = f > 0 ? bites(-90 + 360 * Math.min(f, .999)) : "";
    lastF = f;
  }));
  app.querySelectorAll("[data-day]").forEach(b => b.onclick = () => {
    const v = +b.dataset.day; if (!v) cur = S.dayKey(new Date());
    else { const x = S.parseDay(cur); x.setDate(x.getDate() + v); if (S.dayKey(x) <= S.dayKey(new Date())) cur = S.dayKey(x); }
    renderMain();
  });
  $("#mode").onclick = () => { const dd = day(cur); dd.mode = modeOf(cur) === "train" ? "rest" : "train"; saveDay(cur, dd); renderMain(); };
  $("#set").onclick = openSettings;
  app.querySelectorAll("[data-a]").forEach(b => b.onclick = () => ({ scan: openScan, search: openSearch, quick: openQuick, recent: openRecent })[b.dataset.a]());
  app.querySelectorAll("[data-ent]").forEach(b => b.onclick = () => { const e = day(cur).items.find(x => x.id === b.dataset.ent); if (e) openEntry(e); });
}

/* ---------- logging ---------- */
function addEntry(item, g, meal) {
  const e = { id: uid(), ts: Date.now(), meal, name: item.name, sub: item.sub || "", ref: item.ref || null, g: g ?? null, per: item.per || null, n: item.per ? calcN(item.per, g) : item.n };
  const d = day(cur); d.items.push(e); saveDay(cur, d);
  renderMain();
  toast(t("added", { name: item.name }), () => { const dd = day(cur); dd.items = dd.items.filter(x => x.id !== e.id); saveDay(cur, dd); renderMain(); });
}

// One sheet for choosing an amount: new food, or editing an entry (opts.entry).
function openAmount(item, opts = {}) {
  const e = opts.entry, n = tracked(ST.track);
  let g = e?.g ?? item.g ?? item.portions?.[0]?.g ?? 100, meal = e?.meal || mealNow();
  const maxG = Math.max(500, ...(item.portions || []).map(p => p.g * 3), g * 2);
  const head = item.ref ? `<button class="icon" id="fav" aria-label="${t("fav")}" style="color:var(--ras)">${isFav(item.ref) ? IC.starOn : IC.star}</button>` : "";
  const sh = openSheet(item.name, `
    ${item.sub ? `<p class="sub" style="margin:-8px 0 0">${esc(item.sub)}</p>` : ""}
    <div class="big"><b id="a-k">0</b><span>kcal</span></div>
    ${item.portions?.length ? `<div class="pills">${item.portions.map(p => `<button class="pill" data-pg="${p.g}">${esc(p.label)} · ${fmt(p.g)} g</button>`).join("")}</div>` : ""}
    <div class="row2"><label class="fld" style="flex:1"><span>${t("gramsLabel")}</span><div class="inp"><input id="a-g" type="number" inputmode="decimal" min="0" value="${g}"><em>g</em></div></label></div>
    <input id="a-r" type="range" min="0" max="${maxG}" step="1" value="${g}" aria-label="${t("gramsLabel")}">
    ${n.length ? `<div class="mini" id="a-n"></div>` : ""}
    <div class="fld"><span>${t("meal")}</span><div class="pills">${["b", "l", "d", "s"].map(m => `<button class="pill" data-m="${m}" aria-pressed="${m === meal}">${t("meal_" + m)}</button>`).join("")}</div></div>`,
    e ? `<div class="row2"><button class="btn ghost small" id="a-del" style="flex:none">${t("del")}</button><button class="btn" id="a-ok">${t("save")}</button></div>` : `<button class="btn" id="a-ok">${t("add")}</button>`, head);
  const gi = sh.querySelector("#a-g"), ri = sh.querySelector("#a-r");
  const upd = (from) => {
    g = Math.max(0, parseFloat(String(from === "r" ? ri.value : gi.value).replace(",", ".")) || 0);
    if (from === "r") gi.value = g; else ri.value = Math.min(g, maxG);
    ri.style.setProperty("--v", (Math.min(g, maxG) / maxG * 100) + "%");
    const nn = calcN(item.per, g);
    sh.querySelector("#a-k").textContent = fmt(nn.kcal || 0);
    const box = sh.querySelector("#a-n");
    if (box) box.innerHTML = n.map(k => `<div><b>${nn[k] == null ? "–" : (k === "salt" ? fmt1(nn[k]) : fmt1(nn[k])) + " g"}</b>${t(NUTS.find(x => x[0] === k)[1])}</div>`).join("");
    sh.querySelectorAll("[data-pg]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.pg === g));
  };
  gi.oninput = () => upd("g"); ri.oninput = () => upd("r");
  sh.querySelectorAll("[data-pg]").forEach(b => b.onclick = () => { gi.value = b.dataset.pg; upd("g"); });
  sh.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { meal = b.dataset.m; sh.querySelectorAll("[data-m]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
  const fb = sh.querySelector("#fav");
  if (fb) fb.onclick = () => { toggleFav({ ...item, g }); fb.innerHTML = isFav(item.ref) ? IC.starOn : IC.star; };
  sh.querySelector("#a-ok").onclick = () => {
    if (!(g > 0)) { gi.focus(); return; }
    if (e) { const d = day(cur), x = d.items.find(y => y.id === e.id); if (x) { x.g = g; x.meal = meal; x.n = calcN(x.per, g); } saveDay(cur, d); closeSheet(); renderMain(); }
    else { closeSheet(); addEntry(item, g, meal); }
  };
  const del = sh.querySelector("#a-del");
  if (del) del.onclick = () => deleteEntry(e);
  upd("g");
}
function deleteEntry(e) {
  const d = day(cur), i = d.items.findIndex(x => x.id === e.id); if (i < 0) return;
  const [rm] = d.items.splice(i, 1); saveDay(cur, d); closeSheet(); renderMain();
  toast(t("deleted"), () => { const dd = day(cur); dd.items.splice(i, 0, rm); saveDay(cur, dd); renderMain(); });
}
function openEntry(e) {
  if (e.per) return openAmount({ ref: e.ref, name: e.name, sub: e.sub, per: e.per, portions: portionsFor(e.ref) }, { entry: e });
  // Quick-add entries are edited as numbers.
  openQuick(e);
}
function portionsFor(ref) {
  if (!ref) return [];
  if (ref.startsWith("b:")) { const f = FOODS.find(x => x.id === ref); return f ? foodItem(f).portions : []; }
  if (ref.startsWith("p:")) { const p = products()[ref.slice(2)]; return p ? prodItem(p).portions : []; }
  return [];
}

/* search */
function openSearch() {
  const sh = openSheet(t("search"), `<div class="inp"><input id="q" type="search" placeholder="${t("searchPh")}" autocomplete="off" enterkeyhint="search"></div><div id="res" class="list"></div><button class="btn ghost" id="mk">${IC.plus} ${t("createFood")}</button>`);
  const q = sh.querySelector("#q"), res = sh.querySelector("#res");
  const row = (it, i) => `<button class="li" data-i="${i}"><span class="nm"><span>${esc(it.name)}</span><small>${esc([it.sub, fmt(it.per.kcal) + " kcal / 100 g"].filter(Boolean).join(" · "))}</small></span><span class="plus">+</span></button>`;
  let items = [];
  const draw = () => {
    const s = norm(q.value.trim());
    const fv = favs().map(f => ({ ...f, grp: "favs" }));
    const pr = Object.values(products()).filter(p => p.per).map(p => ({ ...prodItem(p), grp: "yours" }));
    const bs = FOODS.map(f => ({ ...foodItem(f), grp: "basics", alt: norm(f.en + " " + f.cs) }));
    let all = [...fv, ...pr.filter(p => !isFav(p.ref)), ...bs.filter(b => !isFav(b.ref))];
    if (s) all = all.filter(it => (it.alt || norm(it.name + " " + it.sub)).includes(s))
      .sort((a, b) => (norm(b.name).startsWith(s) - norm(a.name).startsWith(s)));
    items = all.slice(0, 80);
    let html = "", last = "";
    items.forEach((it, i) => { if (!s && it.grp !== last) { html += `<div class="grp">${t(it.grp)}</div>`; last = it.grp; } html += row(it, i); });
    res.innerHTML = html || `<p class="sub">${t("noResults")}</p>`;
    res.querySelectorAll("[data-i]").forEach(b => b.onclick = () => openAmount(items[+b.dataset.i]));
  };
  q.oninput = draw; draw();
  sh.querySelector("#mk").onclick = () => openProductForm({ name: q.value.trim() });
  setTimeout(() => q.focus(), 320);
}

/* quick add */
function openQuick(e) {
  const isE = e && e.id, n = tracked(ST.track).filter(k => ["p", "c", "f"].includes(k));
  let meal = e?.meal || mealNow();
  const sh = openSheet(t("quickT"), `
    <label class="fld"><span>${t("kcal")}</span><div class="inp"><input id="q-k" type="number" inputmode="numeric" value="${isE ? Math.round(e.n.kcal || 0) : ""}" placeholder="0"><em>kcal</em></div></label>
    ${n.length ? `<div class="fields">${n.map(k => `<label class="fld"><span>${t(NUTS.find(x => x[0] === k)[1])}</span><div class="inp"><input data-qn="${k}" type="number" inputmode="decimal" value="${isE && e.n[k] != null ? Math.round(e.n[k]) : ""}" placeholder="0"><em>g</em></div></label>`).join("")}</div>` : ""}
    <label class="fld"><span>${t("quickName")}</span><div class="inp"><input id="q-n" type="text" value="${isE ? esc(e.name) : ""}" placeholder="${t("quickNamePh")}"></div></label>
    <div class="fld"><span>${t("meal")}</span><div class="pills">${["b", "l", "d", "s"].map(m => `<button class="pill" data-m="${m}" aria-pressed="${m === meal}">${t("meal_" + m)}</button>`).join("")}</div></div>`,
    isE ? `<div class="row2"><button class="btn ghost small" id="q-del" style="flex:none">${t("del")}</button><button class="btn" id="q-ok">${t("save")}</button></div>` : `<button class="btn" id="q-ok">${t("add")}</button>`);
  sh.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { meal = b.dataset.m; sh.querySelectorAll("[data-m]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
  if (!isE) setTimeout(() => sh.querySelector("#q-k").focus(), 320);
  sh.querySelector("#q-ok").onclick = () => {
    const k = parseFloat(sh.querySelector("#q-k").value);
    if (!(k >= 0) || sh.querySelector("#q-k").value === "") { sh.querySelector("#q-k").focus(); return; }
    const nn = { kcal: k, p: null, c: null, f: null, fib: null, sug: null, salt: null };
    sh.querySelectorAll("[data-qn]").forEach(i => { const v = parseFloat(String(i.value).replace(",", ".")); nn[i.dataset.qn] = isFinite(v) ? v : null; });
    const name = sh.querySelector("#q-n").value.trim() || t("quickT");
    if (isE) { const d = day(cur), x = d.items.find(y => y.id === e.id); if (x) Object.assign(x, { n: nn, name, meal }); saveDay(cur, d); closeSheet(); renderMain(); }
    else { closeSheet(); addEntry({ name, n: nn, ref: "q:" + norm(name) }, null, meal); }
  };
  const del = sh.querySelector("#q-del"); if (del) del.onclick = () => deleteEntry(e);
}

/* recent */
function recentItems() {
  const map = new Map(), today = new Date();
  for (let i = 0; i < 30; i++) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    for (const e of day(S.dayKey(d)).items) {
      const key = e.ref || "n:" + e.name, r = map.get(key);
      if (r) { r.count++; if (e.ts > r.e.ts) r.e = e; } else map.set(key, { e, count: 1 });
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || b.e.ts - a.e.ts).slice(0, 30).map(x => x.e);
}
function openRecent() {
  const fv = favs(), rc = recentItems().filter(e => !e.ref || !isFav(e.ref));
  const rows = [...fv.map(f => ({ fav: 1, ...f, kcal: f.per ? f.per.kcal * f.g / 100 : 0 })), ...rc.map(e => ({ ...e, kcal: e.n.kcal || 0 }))];
  const sh = openSheet(t("recentT"), rows.length ? `${fv.length ? `<div class="grp">${t("favs")}</div>` : ""}<div class="list">${rows.map((r, i) => `${i === fv.length && fv.length ? `<div class="grp">${t("recent")}</div>` : ""}<div style="display:flex;align-items:center;gap:6px"><button class="li" data-r="${i}" style="flex:1"><span class="nm"><span>${esc(r.name)}</span><small>${esc([r.g ? fmt(r.g) + " g" : "", r.sub].filter(Boolean).join(" · "))}</small></span><span class="k">${fmt(r.kcal)} kcal</span><span class="plus">+</span></button>${r.per ? `<button class="icon" data-re="${i}" aria-label="${t("edit")}">${IC.edit}</button>` : ""}</div>`).join("")}</div>` : `<div class="emptyst">${t("recentEmpty")}</div>`);
  const item = r => ({ ref: r.ref, name: r.name, sub: r.sub, per: r.per, n: r.n, g: r.g, portions: portionsFor(r.ref) });
  sh.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { const r = rows[+b.dataset.r]; closeSheet(); addEntry(item(r), r.per ? r.g || 100 : null, mealNow()); });
  sh.querySelectorAll("[data-re]").forEach(b => b.onclick = () => openAmount(item(rows[+b.dataset.re])));
}

/* scanner */
function openScan() {
  const sh = openSheet(t("scanT"), `
    <div class="cam" id="cam"><video id="vid" playsinline muted></video><div class="frame"></div></div>
    <div id="sc-msg" class="msg">${t("scanHint")}</div>
    <div class="fld"><span>${t("scanManual")}</span><div class="row2"><div class="inp"><input id="ean" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="${t("eanPh")}" maxlength="14"></div><button class="btn small" id="ean-go">${t("lookUp")}</button></div></div>
    <p class="small">${t("offAttr")}</p>`);
  const msg = (s, warn) => { const m = sh.querySelector("#sc-msg"); m.textContent = s; m.classList.toggle("warn", !!warn); };
  let stop = null;
  startScan(sh.querySelector("#vid"), code => handleCode(code, msg))
    .then(s => { stop = s; if (!sheetEl) s(); })
    .catch(() => { sh.querySelector("#cam").classList.add("hide"); msg(t("camDenied"), true); });
  sheetCleanup = () => stop && stop();
  const go = () => { const v = sh.querySelector("#ean").value.replace(/\D/g, ""); if (v.length >= 8) { stop && stop(); handleCode(v, msg); } };
  sh.querySelector("#ean-go").onclick = go;
  sh.querySelector("#ean").onkeydown = e => { if (e.key === "Enter") go(); };
}
async function handleCode(code, msg) {
  const known = products()[code];
  if (known?.per) return openAmount(prodItem(known));
  msg(t("looking"));
  try {
    const p = await lookupOFF(code);
    if (p && !p.partial) { saveProduct(p); return openAmount(prodItem(p)); }
    openProductForm({ code, name: p?.name || "", brand: p?.brand || "" }, true);
  } catch (_) {
    msg(navigator.onLine === false ? t("offline") : t("offline"), true);
    setTimeout(() => openProductForm({ code }, true), 1200);
  }
}

/* own product from a label */
function openProductForm(pre = {}, unknown = false) {
  const fields = [["kcal", "kcal"], ["p", "g"], ["c", "g"], ["f", "g"], ["fib", "g"], ["sug", "g"], ["salt", "g"]];
  const lab = k => k === "kcal" ? t("kcal") : t(NUTS.find(x => x[0] === k)[1]);
  const sh = openSheet(unknown ? t("notFoundT") : t("createFood"), `
    ${unknown ? `<p class="sub" style="margin:-6px 0 0">${t("notFoundS")}</p>` : ""}
    <label class="fld"><span>${t("prodName")}</span><div class="inp"><input id="pf-n" type="text" value="${esc(pre.name || "")}"></div></label>
    <label class="fld"><span>${t("brand")}</span><div class="inp"><input id="pf-b" type="text" value="${esc(pre.brand || "")}"></div></label>
    <div class="grp">${t("per100")}</div>
    <div class="nutgrid">${fields.map(([k, u]) => `<label class="fld"><span>${lab(k)}${k === "kcal" ? " *" : ""}</span><div class="inp"><input data-pf="${k}" type="number" inputmode="decimal" placeholder="0"><em>${u}</em></div></label>`).join("")}</div>
    <label class="fld"><span>${t("serving")}</span><div class="inp"><input id="pf-s" type="number" inputmode="decimal" placeholder="${t("servingPh")}"><em>g</em></div></label>
    ${pre.code ? `<p class="small">EAN ${esc(pre.code)}</p>` : ""}`, `<button class="btn" id="pf-ok">${t("saveFood")}</button>`);
  setTimeout(() => sh.querySelector(pre.name ? '[data-pf="kcal"]' : "#pf-n").focus(), 320);
  sh.querySelector("#pf-ok").onclick = () => {
    const name = sh.querySelector("#pf-n").value.trim(), kEl = sh.querySelector('[data-pf="kcal"]');
    if (!name) { sh.querySelector("#pf-n").focus(); return; }
    if (kEl.value === "") { kEl.focus(); return; }
    const per = {};
    sh.querySelectorAll("[data-pf]").forEach(i => { const v = parseFloat(String(i.value).replace(",", ".")); per[i.dataset.pf] = isFinite(v) ? v : null; });
    const p = { code: pre.code || "u:" + uid(), src: "user", name, brand: sh.querySelector("#pf-b").value.trim(), per, serving: parseFloat(sh.querySelector("#pf-s").value) || null };
    saveProduct(p); openAmount(prodItem(p));
  };
}

/* settings */
function openSettings() {
  const b = ST.body;
  const sh = openSheet(t("settings"), `
    <div class="setgrp"><h3>${t("language")}</h3><div class="seg" role="group"><button data-l="en" aria-pressed="${getLang() === "en"}">English</button><button data-l="cs" aria-pressed="${getLang() === "cs"}">Čeština</button></div></div>
    <div class="setgrp"><h3>${t("tracking")}</h3><div class="pills">${["kcal", "protein", "macros", "all"].map(v => `<button class="pill" data-tr="${v}" aria-pressed="${ST.track === v}">${t("trk_" + v)}</button>`).join("")}</div></div>
    <div class="setgrp" id="tgs"><h3>${t("targets")}</h3>${targetFields(ST, ST.track)}</div>
    <div class="setgrp"><h3>${t("profile")}</h3>
      <div class="pills">${["lose", "keep", "gain"].map(v => `<button class="pill" data-goal="${v}" aria-pressed="${ST.goal === v}">${t("goal_" + v)}</button>`).join("")}</div>
      <div class="pills">${["m", "f", "x"].map(v => `<button class="pill" data-sx="${v}" aria-pressed="${b.sex === v}">${t("sex_" + v)}</button>`).join("")}</div>
      <div class="fields">${["age", "height", "weight"].map(k => `<label class="fld"><span>${t(k)}</span><div class="inp"><input data-bd="${k}" type="number" inputmode="numeric" value="${b[k]}"><em>${k === "age" ? t("years") : k === "height" ? "cm" : "kg"}</em></div></label>`).join("")}</div>
      <label class="fld"><span>${t("activity")}</span><div class="inp"><select id="s-act">${[1, 2, 3, 4].map(v => `<option value="${v}" ${b.act === v ? "selected" : ""}>${t("act_" + v)}</option>`).join("")}</select></div></label>
      <button class="btn ghost small" id="recalc">${t("recalc")}</button></div>
    ${standalone() ? "" : `<div class="setgrp"><h3>${t("installAgain")}</h3>${guideHTML()}${installEvt ? `<button class="btn ras small" id="inst">${t("installNow")}</button>` : ""}</div>`}
    <div class="setgrp"><h3>${t("data")}</h3><p class="small">${t("privacy")}</p>
      <button class="btn ghost small" id="exp">${t("exportD")}</button>
      <label class="btn ghost small" style="cursor:pointer">${t("importD")}<input id="imp" type="file" accept="application/json,.json" class="hide"></label>
      <button class="btn ghost small" id="wipe" style="color:var(--ras)">${t("wipe")}</button></div>
    <p class="small">${t("offAttr")} · ${t("version")} ${VERSION}</p>`, `<button class="btn" id="s-ok">${t("save")}</button>`);
  const readAll = () => {
    readTargets(sh, ST);
    sh.querySelectorAll("[data-bd]").forEach(i => { const v = parseFloat(i.value); if (v > 0) ST.body[i.dataset.bd] = v; });
    ST.body.act = +sh.querySelector("#s-act").value;
  };
  sh.querySelectorAll("[data-l]").forEach(x => x.onclick = () => { readAll(); setLang(x.dataset.l); ST.lang = x.dataset.l; saveST(); closeSheet(true); renderMain(); openSettings(); });
  sh.querySelectorAll("[data-tr]").forEach(x => x.onclick = () => { readAll(); ST.track = x.dataset.tr; sh.querySelectorAll("[data-tr]").forEach(y => y.setAttribute("aria-pressed", y === x)); sh.querySelector("#tgs").innerHTML = `<h3>${t("targets")}</h3>${targetFields(ST, ST.track)}`; });
  sh.querySelectorAll("[data-goal]").forEach(x => x.onclick = () => { ST.goal = x.dataset.goal; sh.querySelectorAll("[data-goal]").forEach(y => y.setAttribute("aria-pressed", y === x)); });
  sh.querySelectorAll("[data-sx]").forEach(x => x.onclick = () => { ST.body.sex = x.dataset.sx; sh.querySelectorAll("[data-sx]").forEach(y => y.setAttribute("aria-pressed", y === x)); });
  sh.querySelector("#recalc").onclick = () => { readAll(); Object.assign(ST, calc(ST.body, ST.goal)); sh.querySelector("#tgs").innerHTML = `<h3>${t("targets")}</h3>${targetFields(ST, ST.track)}`; };
  sh.querySelector("#s-ok").onclick = () => { readAll(); saveST(); closeSheet(); renderMain(); };
  const inst = sh.querySelector("#inst"); if (inst) inst.onclick = () => { installEvt.prompt(); installEvt = null; };
  if (sh.querySelector("#mock")) startGuideIn(sh);
  sh.querySelector("#exp").onclick = () => {
    const blob = new Blob([JSON.stringify({ app: "sousto", v: 1, exported: new Date().toString(), data: S.dump() }, null, 1)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `sousto-${S.dayKey(new Date())}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };
  sh.querySelector("#imp").onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (j.app !== "sousto" || typeof j.data !== "object") throw 0;
      S.restore(j.data); ST = Object.assign(structuredClone(DEF), S.get("settings", {})); if (ST.lang) setLang(ST.lang);
      closeSheet(); render(); toast(t("imported"));
    } catch (_) { toast(t("importBad")); }
  };
  sh.querySelector("#wipe").onclick = () => wipeConfirm(sh.querySelector("#wipe"));
}
// Two taps to delete: the button turns into the question.
function wipeConfirm(btn) {
  if (btn.dataset.armed) {
    S.wipe(); ST = structuredClone(DEF); setLang(detectLang()); ST.lang = getLang(); closeSheet(); cur = S.dayKey(new Date()); render(); return;
  }
  btn.dataset.armed = "1"; btn.classList.remove("ghost"); btn.classList.add("ras"); btn.style.color = ""; btn.style.height = "auto"; btn.style.padding = "12px 16px"; btn.style.fontSize = "14px";
  btn.textContent = t("wipeQ");
}
function startGuideIn(root) {
  clearInterval(guideTimer);
  root.querySelectorAll(".confirm svg, .ap svg").forEach(s => { s.style.cssText = "width:36px;height:36px;color:#b5d06a"; });
  let f = 0;
  const show = () => {
    root.querySelector("#m-sheet")?.classList.toggle("on", f === 1);
    root.querySelector("#m-conf")?.classList.toggle("on", f === 2);
    root.querySelector("#m-share")?.classList.toggle("hi", f === 0);
    root.querySelectorAll("[data-gs]").forEach(b => b.classList.toggle("on", +b.dataset.gs === f));
    f = (f + 1) % 3;
  };
  show();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) guideTimer = setInterval(show, 2200);
  const prev = sheetCleanup; sheetCleanup = () => { clearInterval(guideTimer); prev && prev(); };
}

/* ---------- start ---------- */
(async () => {
  await S.load();
  ST = Object.assign(structuredClone(DEF), S.get("settings", {}));
  setLang(ST.lang || detectLang());
  render();
  // A new day starts at midnight even if the app stays open.
  let lastToday = S.dayKey(new Date());
  setInterval(() => { const k = S.dayKey(new Date()); if (k !== lastToday) { if (cur === lastToday) { cur = k; if (ST.onboarded && !sheetEl) renderMain(); } lastToday = k; } }, 60000);
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
