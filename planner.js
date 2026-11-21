/* planner.js: the Czech time test for your own coins.
   Every purchase has its own three years; the day of the third anniversary is still taxed.
   Everything lives in localStorage on this device. Nothing is sent anywhere. */
(() => {
  const root = document.getElementById("pl"); if (!root) return;
  const cs = () => document.documentElement.lang === "cs";
  const L = (en, c) => (cs() ? c : en);
  const $ = s => document.querySelector(s);
  const KEY = "qr:planner", EPS = 1e-12, VALUE_LIMIT = 100000, TIME_LIMIT = 40000000, RATE = 0.15;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- data ---------- */
  let S = { lots: [], sales: [] }, sealed = null;
  try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v && v.locked) sealed = v; else if (v && Array.isArray(v.lots)) S = { lots: v.lots, sales: Array.isArray(v.sales) ? v.sales : [] }; } catch (e) {}

  /* ---------- a password, if you want one ----------
     AES-256-GCM with a key made from the password by PBKDF2-SHA256, 600 000 rounds, the same as the Secret note.
     While the planner is open, the key stays in memory only; on this device the data is saved encrypted. */
  const ITER = 600000, te = new TextEncoder(), td = new TextDecoder();
  const b64e = u => { let x = ""; for (let i = 0; i < u.length; i += 0x8000) x += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(x); };
  const b64d = x => Uint8Array.from(atob(x), c => c.charCodeAt(0));
  const derive = (pw, salt, iter = ITER) => crypto.subtle.importKey("raw", te.encode(pw), "PBKDF2", false, ["deriveKey"]).then(k => crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]));
  let LOCK = null;   // { key, salt } while unlocked
  const seal = async (obj, lock) => { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, lock.key, te.encode(JSON.stringify(obj)))); return { app: "qrust44-planner", v: 1, locked: true, iter: ITER, salt: b64e(lock.salt), iv: b64e(iv), data: b64e(ct) }; };
  const unseal = async (box, pw) => { const salt = b64d(box.salt), key = await derive(pw, salt, box.iter || ITER); const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64d(box.iv) }, key, b64d(box.data)); return { obj: JSON.parse(td.decode(pt)), lock: { key, salt } }; };
  let queue = Promise.resolve();
  const save = () => {
    if (!LOCK) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} return queue; }
    const snap = JSON.parse(JSON.stringify(S)), lock = LOCK;
    queue = queue.then(() => seal(snap, lock)).then(b => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch (e) {} }).catch(() => {});
    return queue;
  };
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

  /* ---------- dates: plain "YYYY-MM-DD", counted in UTC so no time zone moves a day ---------- */
  const pad = n => String(n).padStart(2, "0");
  const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
  const parts = s => s.split("-").map(Number);
  const utc = s => { const [y, m, d] = parts(s); return Date.UTC(y, m - 1, d); };
  const today = () => { const t = new Date(); return iso(t.getFullYear(), t.getMonth() + 1, t.getDate()); };
  const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  // the third anniversary; a 29 February purchase ends on the last day of February
  const anniv = s => { const [y, m, d] = parts(s); return iso(y + 3, m, Math.min(d, daysIn(y + 3, m))); };
  const nextDay = s => { const t = new Date(utc(s) + 864e5); return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); };
  const freeFrom = s => nextDay(anniv(s));
  const between = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
  const okDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(utc(s)) && (() => { const [y, m, d] = parts(s); return m >= 1 && m <= 12 && d >= 1 && d <= daysIn(y, m); })();
  const readDate = s => { // 2023-05-10, 10.5.2023 or 10/05/2023
    s = String(s || "").trim(); let m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return iso(+m[1], +m[2], +m[3]);
    if ((m = s.match(/^(\d{1,2})[./]\s*(\d{1,2})[./]\s*(\d{4})/))) return iso(+m[3], +m[2], +m[1]);
    return "";
  };

  /* ---------- numbers ---------- */
  const num = s => { if (typeof s === "number") return s; s = String(s || "").replace(/[\s ]/g, "").replace(/(czk|kč)$/i, ""); if (!s) return NaN; if (/,/.test(s) && !/\./.test(s)) s = s.replace(",", "."); else s = s.replace(/,/g, ""); return /^-?\d*\.?\d+$/.test(s) ? Number(s) : NaN; };
  const loc = () => (cs() ? "cs-CZ" : "en-GB");
  const fmtAmt = (n, coin) => new Intl.NumberFormat(loc(), { maximumFractionDigits: coin === "XMR" ? 12 : 8 }).format(Math.abs(n) < EPS ? 0 : n);
  const fmtCZK = n => { const v = new Intl.NumberFormat(loc(), { maximumFractionDigits: 0 }).format(Math.round(n)); return cs() ? `${v} Kč` : `CZK ${v}`; };
  const fmtDate = s => { const [y, m, d] = parts(s); return cs() ? `${d}. ${m}. ${y}` : new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }); };
  const fmtWait = n => {
    if (n <= 0) return L("now", "teď");
    if (n === 1) return L("tomorrow", "zítra");
    if (n < 60) return L(`in ${n} days`, `za ${n} ${n < 5 ? "dny" : "dní"}`);
    const mo = Math.round(n / 30.44);
    if (mo < 24) return L(`in about ${mo} months`, `zhruba za ${mo} ${mo < 5 ? "měsíce" : "měsíců"}`);
    const y = Math.round(n / 365.25 * 2) / 2, w = String(y).replace(".", ",");
    return L(`in about ${y} years`, `zhruba za ${w} ${y % 1 ? "roku" : y < 5 ? "roky" : "let"}`);
  };
  const coinName = c => ({ BTC: "BTC", XMR: "XMR" }[c] || c);

  /* ---------- adding purchases ---------- */
  const add = $("#pl-add"), err = $("#pl-err");
  const showErr = t => { err.textContent = t; err.hidden = !t; };
  const nameBox = () => { const v = add.elements.coin.value; add.querySelector(".pl-name").hidden = !(v === "other" || v === "stable"); };
  add.elements.coin.addEventListener("change", nameBox);
  add.elements.date.max = today();
  add.addEventListener("submit", e => {
    e.preventDefault();
    const f = add.elements, date = f.date.value, amt = num(f.amt.value), paid = f.paid.value.trim() ? num(f.paid.value) : null;
    let coin = f.coin.value, stable = coin === "stable";
    if (coin === "other" || stable) { coin = f.name.value.trim().toUpperCase().slice(0, 12); if (!coin) return showErr(L("Write which coin it is.", "Napiš, o jakou minci jde.")); }
    if (!okDate(date)) return showErr(L("Pick the date of the purchase.", "Vyber datum nákupu."));
    if (date > today()) return showErr(L("That date is in the future.", "To datum je v budoucnu."));
    if (!(amt > 0)) return showErr(L("The amount has to be a number above zero, like 0.015.", "Množství musí být číslo větší než nula, třeba 0,015."));
    if (paid !== null && !(paid >= 0)) return showErr(L("The price has to be a number in CZK, or leave it empty.", "Cena musí být číslo v Kč, nebo ji nech prázdnou."));
    showErr("");
    S.lots.push({ id: uid(), date, coin, stable, amt, left: amt, paid, note: f.note.value.trim().slice(0, 80) });
    save(); f.amt.value = ""; f.paid.value = ""; f.note.value = ""; f.amt.focus();
    render();
  });

  /* ---------- the purchases table ---------- */
  const status = (l, on) => {
    const ff = freeFrom(l.date), n = between(on, ff);
    return n <= 0 ? { free: true, txt: L("tax-free", "bez daně"), cls: "pl-ok" } : { free: false, txt: fmtWait(n), cls: "pl-wait" };
  };
  function lotsTable() {
    const box = $("#pl-lots"), t = today();
    if (!S.lots.length) { box.innerHTML = `<p class="muted">${L("No purchases yet. Add your first one above, or try it with made-up data below.", "Zatím tu nejsou žádné nákupy. Přidej první nahoře, nebo si to vyzkoušej s vymyšlenými daty dole.")}</p>`; return; }
    const rows = [...S.lots].sort((a, b) => a.date.localeCompare(b.date)).map(l => {
      const st = status(l, t), used = l.left < l.amt - EPS;
      return `<tr class="${l.left <= EPS ? "pl-gone" : ""}"><td>${fmtDate(l.date)}</td><td>${esc(coinName(l.coin))}</td>
        <td class="pl-n">${fmtAmt(l.left, l.coin)}${used ? `<small> / ${fmtAmt(l.amt, l.coin)}</small>` : ""}</td>
        <td class="pl-n">${l.paid == null ? "—" : fmtCZK(l.paid)}</td>
        <td>${fmtDate(freeFrom(l.date))}</td>
        <td><span class="pl-tag ${l.left <= EPS ? "" : st.cls}">${l.left <= EPS ? L("sold", "prodáno") : st.txt}</span></td>
        <td>${l.note ? `<small>${esc(l.note)}</small>` : ""}</td>
        <td><button type="button" class="pl-x" data-del="${l.id}" aria-label="${L("Delete this purchase", "Smazat tento nákup")}" title="${L("Delete", "Smazat")}">×</button></td></tr>`;
    }).join("");
    box.innerHTML = `<div class="pl-scroll"><table class="pl-t"><thead><tr><th>${L("Bought", "Nákup")}</th><th>${L("Coin", "Mince")}</th><th>${L("Amount left", "Zbývá")}</th><th>${L("Paid", "Cena")}</th><th>${L("Tax-free from", "Bez daně od")}</th><th>${L("Status", "Stav")}</th><th>${L("Note", "Poznámka")}</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  $("#pl-lots").addEventListener("click", e => {
    const b = e.target.closest("[data-del]"); if (!b) return;
    const l = S.lots.find(x => x.id === b.dataset.del); if (!l) return;
    if (!confirm(L(`Delete the purchase from ${fmtDate(l.date)}?`, `Smazat nákup z ${fmtDate(l.date)}?`))) return;
    S.lots = S.lots.filter(x => x !== l); save(); render();
  });

  /* ---------- over time: how much you hold, and how much of it is tax-free ---------- */
  const addDays = (d, n) => { const x = new Date(utc(d) + n * 864e5); return iso(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()); };
  const CH = {};   // the numbers behind each chart, for the hover
  function series(coin) {
    const lots = S.lots.filter(l => l.coin === coin), t = today(), sold = {};
    S.sales.forEach(x => (x.parts || []).forEach(q => (sold[q.id] = sold[q.id] || []).push([x.date, q.take])));
    // what was left of a purchase on a given day; anything taken off without a recorded sale counts from today
    const held = (l, d) => {
      if (d < l.date) return 0;
      const ss = sold[l.id] || [], known = ss.reduce((a, [, k]) => a + k, 0);
      let h = l.amt - ss.filter(([sd]) => sd <= d).reduce((a, [, k]) => a + k, 0);
      if (d >= t) h -= Math.max(0, l.amt - l.left - known);
      return Math.max(0, h);
    };
    const start = lots.map(l => l.date).sort()[0];
    const last = [t, ...lots.filter(l => l.left > EPS).map(l => freeFrom(l.date))].sort().pop();
    const end = addDays(last, Math.max(60, Math.round(between(start, last) * .06)));
    const pts = new Set([start, t, end]);
    lots.forEach(l => { pts.add(l.date); pts.add(freeFrom(l.date)); (sold[l.id] || []).forEach(([sd]) => pts.add(sd)); });
    const rows = [...pts].filter(d => d >= start && d <= end).sort().map(d => {
      let total = 0, free = 0;
      lots.forEach(l => { const h = held(l, d); total += h; if (d >= freeFrom(l.date)) free += h; });
      return { d, total, free };
    });
    return { start, end, rows, t };
  }
  function chart(coin) {
    const D = series(coin); CH[coin] = D;
    const W = 640, H = 160, PL = 8, PR = 8, PT = 10, PB = 26, x0 = utc(D.start), x1 = utc(D.end);
    const max = Math.max(...D.rows.map(r => r.total)) || 1;
    const X = d => PL + (utc(d) - x0) / (x1 - x0 || 1) * (W - PL - PR), Y = v => PT + (1 - v / (max * 1.12)) * (H - PT - PB), base = Y(0);
    const step = key => D.rows.map((r, i) => { const nx = i + 1 < D.rows.length ? X(D.rows[i + 1].d) : X(D.end); return `L${X(r.d).toFixed(1)},${Y(r[key]).toFixed(1)}L${nx.toFixed(1)},${Y(r[key]).toFixed(1)}`; }).join("");
    const stepBack = key => D.rows.map((r, i) => { const nx = i + 1 < D.rows.length ? X(D.rows[i + 1].d) : X(D.end); return [`L${nx.toFixed(1)},${Y(r[key]).toFixed(1)}`, `L${X(r.d).toFixed(1)},${Y(r[key]).toFixed(1)}`]; }).reverse().flat().join("");
    const freeP = `M${X(D.start).toFixed(1)},${base.toFixed(1)}${step("free")}L${X(D.end).toFixed(1)},${base.toFixed(1)}Z`;
    const waitP = `M${X(D.start).toFixed(1)},${Y(D.rows[0].free).toFixed(1)}${step("total")}${stepBack("free")}Z`;
    const y0 = +D.start.slice(0, 4), y1 = +D.end.slice(0, 4), every = Math.max(1, Math.ceil((y1 - y0) / 6));
    let ticks = ""; for (let y = y0 + 1; y <= y1; y += every) { const d = `${y}-01-01`; if (d > D.start && d < D.end) ticks += `<line x1="${X(d)}" x2="${X(d)}" y1="${PT}" y2="${base}" class="pl-ch-grid"/><text x="${X(d)}" y="${H - 8}" text-anchor="middle">${y}</text>`; }
    const tx = X(D.t);
    return `<figure class="pl-chart" data-coin="${esc(coin)}">
      <figcaption><b>${esc(coinName(coin))}</b> <span class="pl-key"><i class="k-free"></i>${L("tax-free", "bez daně")}</span> <span class="pl-key"><i class="k-wait"></i>${L("still waiting", "ještě čeká")}</span></figcaption>
      <div class="pl-ch-wrap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${L(`${coinName(coin)} over time: how much you hold and how much of it is tax-free`, `${coinName(coin)} v čase: kolik držíš a kolik z toho je bez daně`)}">
        ${ticks}<line x1="${PL}" x2="${W - PR}" y1="${base}" y2="${base}" class="pl-ch-axis"/>
        <path d="${waitP}" class="pl-ch-wait"/><path d="${freeP}" class="pl-ch-free"/>
        <line x1="${tx}" x2="${tx}" y1="${PT - 4}" y2="${base}" class="pl-ch-today"/><text x="${tx + 4}" y="${PT + 6}" class="pl-ch-tl">${L("today", "dnes")}</text>
        <text x="${PL + 2}" y="${Y(max) - 4}" class="pl-ch-max">${fmtAmt(max, coin)}</text>
        <line class="pl-ch-cross" x1="0" x2="0" y1="${PT}" y2="${base}" visibility="hidden"/>
        <rect x="${PL}" y="0" width="${W - PL - PR}" height="${H}" fill="transparent" class="pl-ch-hit"/>
      </svg><div class="pl-ch-tip" hidden></div></div>
    </figure>`;
  }
  $("#pl-when").addEventListener("pointermove", e => {
    const fig = e.target.closest(".pl-chart"); if (!fig) return;
    const D = CH[fig.dataset.coin], svg = fig.querySelector("svg"), r = svg.getBoundingClientRect(), W = 640, PL = 8, PR = 8;
    const vx = (e.clientX - r.left) / r.width * W; if (vx < PL || vx > W - PR) return;
    const ms = utc(D.start) + (vx - PL) / (W - PL - PR) * (utc(D.end) - utc(D.start)), t2 = new Date(ms), d = iso(t2.getUTCFullYear(), t2.getUTCMonth() + 1, t2.getUTCDate());
    const row = [...D.rows].reverse().find(x => x.d <= d) || D.rows[0];
    const cross = svg.querySelector(".pl-ch-cross"); cross.setAttribute("x1", vx); cross.setAttribute("x2", vx); cross.setAttribute("visibility", "visible");
    const tip = fig.querySelector(".pl-ch-tip"); tip.hidden = false;
    tip.innerHTML = `<b>${fmtDate(d)}</b><span><i class="k-free"></i>${L("tax-free", "bez daně")} ${fmtAmt(row.free, fig.dataset.coin)}</span><span><i class="k-wait"></i>${L("still waiting", "ještě čeká")} ${fmtAmt(row.total - row.free, fig.dataset.coin)}</span>`;
    const px = (e.clientX - r.left); tip.style.left = Math.min(Math.max(px + 12, 0), r.width - tip.offsetWidth) + "px";
  });
  $("#pl-when").addEventListener("pointerleave", () => { document.querySelectorAll(".pl-ch-tip").forEach(x => (x.hidden = true)); document.querySelectorAll(".pl-ch-cross").forEach(x => x.setAttribute("visibility", "hidden")); }, true);

  /* ---------- when they're tax-free ---------- */
  function when() {
    const box = $("#pl-when"), t = today(), live = S.lots.filter(l => l.left > EPS);
    if (!live.length) { box.innerHTML = `<p class="muted">${L("Add a purchase and you'll see it here.", "Přidej nákup a uvidíš to tady.")}</p>`; return; }
    const coins = [...new Set(live.map(l => l.coin))];
    const cards = coins.map(c => {
      const ls = live.filter(l => l.coin === c), free = ls.filter(l => status(l, t).free), wait = ls.filter(l => !status(l, t).free);
      const sum = a => a.reduce((s, l) => s + l.left, 0);
      const next = wait.sort((a, b) => a.date.localeCompare(b.date))[0];
      const total = sum(ls), pct = total > 0 ? Math.round(sum(free) / total * 100) : 0;
      return `<div class="pl-card"><b class="pl-coin">${esc(coinName(c))}</b>
        <div class="pl-bar" role="img" aria-label="${L(`${pct} % tax-free`, `${pct} % bez daně`)}"><span style="width:${pct}%"></span></div>
        <p><span class="pl-ok">${L("Tax-free now", "Teď bez daně")}:</span> ${fmtAmt(sum(free), c)}</p>
        <p><span class="pl-wait">${L("Still waiting", "Ještě čeká")}:</span> ${fmtAmt(sum(ls) - sum(free), c)}</p>
        ${next ? `<p class="muted">${L(`Next: ${fmtAmt(next.left, c)} on ${fmtDate(freeFrom(next.date))}, ${fmtWait(between(t, freeFrom(next.date)))}.`, `Další: ${fmtAmt(next.left, c)} od ${fmtDate(freeFrom(next.date))}, ${fmtWait(between(t, freeFrom(next.date)))}.`)}</p>` : ""}</div>`;
    }).join("");
    const up = live.filter(l => freeFrom(l.date) > t).sort((a, b) => freeFrom(a.date).localeCompare(freeFrom(b.date))).slice(0, 8);
    const list = up.length ? `<h3>${L("Coming up", "Co přijde")}</h3><ol class="pl-up">${up.map(l => `<li><b>${fmtDate(freeFrom(l.date))}</b> ${fmtAmt(l.left, l.coin)} ${esc(coinName(l.coin))} <span class="muted">(${L("bought", "koupeno")} ${fmtDate(l.date)}, ${fmtWait(between(t, freeFrom(l.date)))})</span></li>`).join("")}</ol>`
      : `<p class="pl-ok">${L("Everything you have is past the time test.", "Všechno, co máš, už prošlo časovým testem.")}</p>`;
    const charts = [...new Set(S.lots.map(l => l.coin))].filter(c => S.lots.some(l => l.coin === c && l.left > EPS));
    box.innerHTML = `<div class="pl-cards">${cards}</div>${list}<h3>${L("Over time", "V čase")}</h3><p class="muted">${L("How much you hold, and how much of it is past the time test. The part after today assumes you don't sell.", "Kolik držíš a kolik z toho už prošlo časovým testem. Část po dnešku počítá s tím, že nic neprodáš.")}</p><div class="pl-charts">${charts.map(chart).join("")}</div>`;
  }

  /* ---------- simulating a sale ---------- */
  const sim = $("#pl-sim");
  sim.elements.date.value = today();
  function coinOptions() {
    const sel = sim.elements.coin, was = sel.value, coins = [...new Set(S.lots.filter(l => l.left > EPS).map(l => l.coin))];
    sel.innerHTML = coins.map(c => `<option value="${esc(c)}">${esc(coinName(c))}</option>`).join("") || `<option value="">${L("add a purchase first", "nejdřív přidej nákup")}</option>`;
    if (coins.includes(was)) sel.value = was;
  }
  const yearSales = y => S.sales.filter(s => s.date.slice(0, 4) === y);
  function plan() {
    const f = sim.elements, coin = f.coin.value, amt = num(f.amt.value), got = num(f.got.value), date = f.date.value, order = f.order.value;
    const other = f.other.value.trim() ? num(f.other.value) : 0;
    if (!coin) return { msg: L("Add a purchase first, then you can try a sale.", "Nejdřív přidej nákup, pak si můžeš zkusit prodej.") };
    if (!(amt > 0) || !(got >= 0) || !okDate(date)) return { msg: L("Fill in the amount, what you'd get in CZK and the date.", "Vyplň množství, kolik bys dostal v Kč, a datum.") };
    if (!(other >= 0)) return { msg: L("Other sales have to be a number in CZK.", "Ostatní prodeje musí být číslo v Kč.") };
    let ls = S.lots.filter(l => l.coin === coin && l.left > EPS && l.date <= date).sort((a, b) => a.date.localeCompare(b.date));
    if (order === "free") ls = [...ls.filter(l => status(l, date).free), ...ls.filter(l => !status(l, date).free)];
    const used = []; let rest = amt;
    for (const l of ls) { if (rest <= EPS) break; const take = Math.min(l.left, rest); used.push({ lot: l, take, free: status(l, date).free }); rest -= take; }
    const have = amt - rest;
    if (rest > EPS) return { msg: L(`You only have ${fmtAmt(have, coin)} ${coinName(coin)} bought before that date.`, `Do toho data máš koupeno jen ${fmtAmt(have, coin)} ${coinName(coin)}.`) };
    const share = u => got * u.take / amt;
    // e-money tokens (USDC, EURC…) are left out of the value test, but the time test applies to them like to any coin
    const stable = used.some(u => u.lot.stable);
    const y = date.slice(0, 4), before = yearSales(y);
    // the value test counts every crypto sale of the year except e-money tokens, including sales the time test already covers
    const yearIncome = (stable ? 0 : got) + other + before.filter(x => !x.stable).reduce((s, x) => s + x.got, 0);
    const valueOK = !stable && yearIncome <= VALUE_LIMIT;
    // the time test: the purchases past their three years; above CZK 40 million a year, a proportional part of every such income is taxed
    const timeRaw = used.filter(u => u.free).reduce((s, u) => s + share(u), 0);
    const yearTime = before.reduce((s, x) => s + (x.timeRaw != null ? x.timeRaw : x.timeFree || 0), 0) + timeRaw;
    const over = yearTime > TIME_LIMIT ? timeRaw * (yearTime - TIME_LIMIT) / yearTime : 0, timeOK = timeRaw - over;
    const taxedParts = used.filter(u => !u.free);
    const taxedIncome = valueOK ? 0 : got - timeOK;
    const costOf = u => (u.lot.paid == null ? 0 : u.lot.paid * u.take / u.lot.amt);
    const costKnown = taxedParts.every(u => u.lot.paid != null) && (over <= 0 || used.every(u => u.lot.paid != null));
    const cost = taxedParts.reduce((s, u) => s + costOf(u), 0) + (over > 0 && timeRaw > 0 ? used.filter(u => u.free).reduce((s, u) => s + costOf(u), 0) * over / timeRaw : 0);
    const gain = valueOK ? 0 : taxedIncome - cost;
    const waitTill = taxedParts.map(u => freeFrom(u.lot.date)).sort().pop();
    const timeFree = valueOK ? 0 : timeOK;
    return { coin, amt, got, date, used, stable, timeFree, timeRaw: valueOK ? 0 : timeRaw, over, valueOK, yearIncome, taxedIncome, costKnown, gain, tax: Math.max(0, gain) * RATE, waitTill, y };
  }
  function simOut() {
    const box = $("#pl-out"), r = plan();
    $("#pl-out").dataset.ok = r.msg ? "" : "1";
    if (r.msg) { box.innerHTML = `<p class="muted">${r.msg}</p>`; return; }
    const head = r.valueOK ? [L("Tax-free", "Bez daně"), "pl-ok", L(`All your crypto sales in ${r.y} stay within CZK 100,000, so the value test covers all of it.`, `Všechny tvoje prodeje krypta v roce ${r.y} se vejdou do 100 000 Kč, takže všechno pokryje hodnotový test.`)]
      : r.taxedIncome <= 0.5 ? [L("Tax-free", "Bez daně"), "pl-ok", L("Every purchase in this sale is past its three years.", "Každý nákup v tomhle prodeji už má své tři roky za sebou.") + (r.stable ? " " + L("(E-money tokens get the time test, not the value test.)", "(U elektronických peněžních tokenů platí časový test, hodnotový ne.)") : "")]
      : r.over > 0.5 && r.used.every(u => u.free) ? [L("Partly taxed", "Částečně se daní"), "pl-wait", L("Every purchase is past its three years, but the time test has a CZK 40 million yearly limit.", "Všechny nákupy mají tři roky za sebou, ale časový test má roční limit 40 mil. Kč.")]
      : r.timeFree > 0.5 ? [L("Partly taxed", "Částečně se daní"), "pl-wait", L("Some of the purchases are past their three years, some aren't yet.", "Část nákupů už má tři roky za sebou, část ještě ne.")]
      : [L("Taxed", "Daní se"), "pl-no", r.stable ? L("E-money tokens don't get the value test, and these purchases aren't past their three years yet.", "Elektronické peněžní tokeny hodnotový test nemají a tyhle nákupy ještě nemají tři roky za sebou.") : L("None of these purchases is past its three years yet.", "Žádný z těchhle nákupů ještě nemá tři roky za sebou.")];
    const rows = r.used.map(u => `<tr><td>${fmtDate(u.lot.date)}</td><td class="pl-n">${fmtAmt(u.take, r.coin)}</td><td class="pl-n">${fmtCZK(r.got * u.take / r.amt)}</td><td><span class="pl-tag ${u.free ? "pl-ok" : "pl-wait"}">${u.free ? L("tax-free", "bez daně") : L(`from ${fmtDate(freeFrom(u.lot.date))}`, `od ${fmtDate(freeFrom(u.lot.date))}`)}</span></td></tr>`).join("");
    const dl = [
      [L("Tax-free by the time test", "Bez daně díky časovému testu"), fmtCZK(r.timeFree)],
      [r.stable ? L(`Crypto sales in ${r.y} for the value test (without e-money tokens)`, `Prodeje krypta v roce ${r.y} pro hodnotový test (bez peněžních tokenů)`) : L(`All crypto sales in ${r.y}, with this one`, `Všechny prodeje krypta v roce ${r.y} i s tímhle`), fmtCZK(r.yearIncome) + (r.valueOK ? L(" (within 100,000)", " (do 100 000)") : "")],
      [L("Taxed income", "Zdaněný příjem"), fmtCZK(r.taxedIncome)],
    ];
    if (r.taxedIncome > 0.5) dl.push(r.costKnown ? [L("Gain on the taxed part", "Zisk ze zdaněné části"), fmtCZK(r.gain)] : [L("Gain on the taxed part", "Zisk ze zdaněné části"), L("add the price you paid to see it", "doplň u nákupů cenu a uvidíš ho")]);
    if (r.taxedIncome > 0.5 && r.costKnown) dl.push([L("Tax, roughly (15 %)", "Daň, zhruba (15 %)"), fmtCZK(r.tax)]);
    const tips = [];
    if (r.over > 0) tips.push(L(`Your time-test income in ${r.y} goes over CZK 40 million, so a proportional part of it is taxed: ${fmtCZK(r.over)} of this sale.`, `Tvoje příjmy osvobozené časovým testem v roce ${r.y} přesahují 40 mil. Kč, takže se poměrná část daní: ${fmtCZK(r.over)} z tohoto prodeje.`));
    if (!r.valueOK && r.taxedIncome > 0.5 && r.waitTill) tips.push(L(`Wait until <b>${fmtDate(r.waitTill)}</b> and the same purchases are all past the time test.`, `Počkej do <b>${fmtDate(r.waitTill)}</b> a všechny tyhle nákupy projdou časovým testem.`));
    if (!r.valueOK && r.taxedIncome > 0.5 && sim.elements.order.value === "fifo" && S.lots.some(l => l.coin === r.coin && l.left > EPS && status(l, r.date).free && !r.used.some(u => u.lot === l))) tips.push(L("Some of your tax-free purchases aren't in this sale. Selling those first would change the result.", "Některé tvoje nákupy bez daně v tomhle prodeji nejsou. Kdybys prodal nejdřív je, výsledek by vyšel jinak."));
    box.innerHTML = `<div class="pl-res ${head[1]}"><b>${head[0]}</b><span>${head[2]}</span></div>
      <dl class="pl-dl">${dl.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>
      ${tips.map(t => `<p class="pl-tip">${t}</p>`).join("")}
      <details class="pl-which"><summary>${L(`Which purchases this sells (${r.used.length})`, `Které nákupy se prodají (${r.used.length})`)}</summary><div class="pl-scroll"><table class="pl-t"><thead><tr><th>${L("Bought", "Nákup")}</th><th>${L("Amount", "Množství")}</th><th>${L("Share of the sale", "Podíl z prodeje")}</th><th>${L("Time test", "Časový test")}</th></tr></thead><tbody>${rows}</tbody></table></div></details>
      <p class="btn-row"><button class="btn" type="button" id="pl-record">${L("I made this sale: record it", "Tenhle prodej jsem udělal: zapsat")}</button></p>
      <p class="muted">${L("Recording takes the coins off those purchases and counts the sale towards this year's value test.", "Zápis odečte mince z těch nákupů a započítá prodej do letošního hodnotového testu.")}</p>`;
  }
  sim.addEventListener("input", simOut); sim.addEventListener("change", simOut);
  $("#pl-out").addEventListener("click", e => {
    if (!e.target.closest("#pl-record")) return;
    const r = plan(); if (r.msg) return;
    if (r.date > today() && !confirm(L("That sale is in the future. Record it anyway?", "Ten prodej je v budoucnu. Zapsat ho i tak?"))) return;
    r.used.forEach(u => { u.lot.left = Math.max(0, u.lot.left - u.take); });
    S.sales.push({ id: uid(), date: r.date, coin: r.coin, amt: r.amt, got: r.got, stable: r.stable, timeFree: r.timeFree, timeRaw: r.timeRaw, taxed: r.taxedIncome, parts: r.used.map(u => ({ id: u.lot.id, take: u.take })) });
    save(); sim.elements.amt.value = ""; sim.elements.got.value = ""; render();
    $("#pl-sales").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  /* ---------- recorded sales ---------- */
  function salesTable() {
    const box = $("#pl-sales");
    if (!S.sales.length) { box.innerHTML = `<p class="muted">${L("None yet. When you sell, record it in the simulation above.", "Zatím žádné. Když prodáš, zapiš to v simulaci nahoře.")}</p>`; return; }
    const years = [...new Set(S.sales.map(s => s.date.slice(0, 4)))].sort().reverse();
    box.innerHTML = years.map(y => {
      const ss = S.sales.filter(s => s.date.slice(0, 4) === y).sort((a, b) => a.date.localeCompare(b.date));
      const tot = ss.filter(s => !s.stable).reduce((a, s) => a + s.got, 0);
      return `<h3>${y} <small class="muted">${L(`sales: ${fmtCZK(tot)}`, `prodeje: ${fmtCZK(tot)}`)}${tot <= VALUE_LIMIT ? L(", within the value test so far", ", zatím v hodnotovém testu") : ""}</small></h3>
      <div class="pl-scroll"><table class="pl-t"><thead><tr><th>${L("Sold", "Prodej")}</th><th>${L("Coin", "Mince")}</th><th>${L("Amount", "Množství")}</th><th>${L("Got", "Příjem")}</th><th>${L("Tax-free by the time test", "Bez daně časovým testem")}</th><th></th></tr></thead><tbody>
      ${ss.map(s => `<tr><td>${fmtDate(s.date)}</td><td>${esc(coinName(s.coin))}</td><td class="pl-n">${fmtAmt(s.amt, s.coin)}</td><td class="pl-n">${fmtCZK(s.got)}</td><td class="pl-n">${fmtCZK(s.timeFree || 0)}</td><td><button type="button" class="pl-x" data-undo="${s.id}" aria-label="${L("Undo this sale", "Vrátit tento prodej")}" title="${L("Undo: the coins go back", "Vrátit: mince se vrátí zpátky")}">×</button></td></tr>`).join("")}</tbody></table></div>`;
    }).join("");
  }
  $("#pl-sales").addEventListener("click", e => {
    const b = e.target.closest("[data-undo]"); if (!b) return;
    const s = S.sales.find(x => x.id === b.dataset.undo); if (!s) return;
    if (!confirm(L(`Undo the sale from ${fmtDate(s.date)}? The coins go back to their purchases.`, `Vrátit prodej z ${fmtDate(s.date)}? Mince se vrátí k nákupům.`))) return;
    (s.parts || []).forEach(p => { const l = S.lots.find(x => x.id === p.id); if (l) l.left = Math.min(l.amt, l.left + p.take); });
    S.sales = S.sales.filter(x => x !== s); save(); render();
  });

  /* ---------- backup, import, demo, wipe ---------- */
  const download = (name, text, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  window.QRX && QRX.bar($("#pl-x"), {
    id: "planner", formats: ["xlsx", "ods", "csv", "pdf", "json"],
    name: () => L(`time-test-planner-${today()}`, `planovac-casoveho-testu-${today()}`), title: () => L("Time-test planner", "Plánovač časového testu"),
    extra: { json: { label: () => L("Backup for this planner (.json)", "Záloha pro tenhle plánovač (.json)"), make: async () => ({ blob: new Blob([JSON.stringify(LOCK ? await seal(S, LOCK) : { app: "qrust44-planner", v: 1, ...S }, null, 1)], { type: "application/json" }), ext: "json" }) } },
    blocks: () => {
      const t = today();
      return [{ k: "h", lvl: 1, runs: [{ t: L("Time-test planner", "Plánovač časového testu") }] },
        { k: "p", small: true, runs: [{ t: L(`As of ${fmtDate(t)}. Not tax advice.`, `Stav k ${fmtDate(t)}. Není to daňové poradenství.`) }] },
        { k: "table", title: L("Purchases", "Nákupy"), head: [L("Bought", "Nákup"), L("Coin", "Mince"), L("Amount", "Množství"), L("Left", "Zbývá"), L("Paid (CZK)", "Cena (Kč)"), L("Tax-free from", "Bez daně od"), L("Status", "Stav"), L("Note", "Poznámka")],
          rows: [...S.lots].sort((a, b) => a.date.localeCompare(b.date)).map(l => [l.date, l.coin, l.amt, l.left, l.paid == null ? "" : l.paid, freeFrom(l.date), l.left <= EPS ? L("sold", "prodáno") : status(l, t).txt, l.note || ""]) },
        S.sales.length ? { k: "table", title: L("Sales", "Prodeje"), head: [L("Sold", "Prodej"), L("Coin", "Mince"), L("Amount", "Množství"), L("Got (CZK)", "Příjem (Kč)"), L("Tax-free by the time test (CZK)", "Bez daně časovým testem (Kč)")],
          rows: [...S.sales].sort((a, b) => a.date.localeCompare(b.date)).map(s => [s.date, s.coin, s.amt, Math.round(s.got), Math.round(s.timeFree || 0)]) } : { k: "p", small: true, runs: [{ t: L("No sales recorded yet.", "Zatím žádné zapsané prodeje.") }] }];
    },
  });
  function fromCSV(text) {
    const rows = text.split(/\r?\n/).map(r => r.trim()).filter(Boolean);
    if (!rows.length) return [];
    const sep = rows[0].includes(";") && !rows[0].includes(",") ? ";" : ",";
    const split = r => { const out = []; let cur = "", q = false; for (const ch of r) { if (ch === '"') q = !q; else if (ch === sep && !q) { out.push(cur); cur = ""; } else cur += ch; } out.push(cur); return out.map(x => x.trim()); };
    let cols = { date: 0, coin: 1, amount: 2, paid: 3, note: -1, stable: -1 };
    const h = split(rows[0]).map(x => x.toLowerCase());
    if (h.some(x => /date|datum/.test(x))) {
      const at = re => h.findIndex(x => re.test(x));
      cols = { date: at(/date|datum/), coin: at(/coin|asset|currency|měna|mince/), amount: at(/^(amount|množství|mnozstvi|quantity)$/) >= 0 ? at(/^(amount|množství|mnozstvi|quantity)$/) : at(/amount|množ|quantity/), paid: at(/paid|price|cost|cena|czk/), note: at(/note|pozn/), stable: at(/stable/) };
      rows.shift();
    }
    const lots = [];
    for (const r of rows) {
      const c = split(r), date = readDate(c[cols.date]), amt = num(c[cols.amount]), coin = String(c[cols.coin] || "").toUpperCase().slice(0, 12);
      if (!okDate(date) || !(amt > 0) || !coin) continue;
      const paid = cols.paid >= 0 && String(c[cols.paid] || "").trim() ? num(c[cols.paid]) : null;
      lots.push({ id: uid(), date, coin, stable: cols.stable >= 0 ? /yes|ano|true|1/i.test(c[cols.stable] || "") : /^(USDC|EURC|EURCV|EURI|EURQ|USDQ)$/.test(coin), amt, left: amt, paid: paid >= 0 ? paid : null, note: cols.note >= 0 ? String(c[cols.note] || "").slice(0, 80) : "" });
    }
    return lots;
  }
  $("#pl-import").addEventListener("change", async e => {
    const file = e.target.files[0]; e.target.value = ""; if (!file) return;
    const text = await file.text(); let lots = [], sales = [];
    try { let j = JSON.parse(text);
      if (j && j.locked) { const pw = prompt(L("This backup is locked. Its password:", "Tahle záloha je zamčená. Její heslo:")); if (!pw) return; try { j = (await unseal(j, pw)).obj; } catch (x) { alert(L("That's not the password for this backup.", "Tohle heslo k záloze nepatří.")); return; } }
      if (j && Array.isArray(j.lots)) { lots = j.lots.filter(l => okDate(l.date) && l.amt > 0 && l.coin).map(l => ({ id: l.id || uid(), date: l.date, coin: String(l.coin).slice(0, 12), stable: !!l.stable, amt: +l.amt, left: Math.min(+l.amt, Math.max(0, l.left == null ? +l.amt : +l.left)), paid: l.paid == null ? null : +l.paid, note: String(l.note || "").slice(0, 80) })); sales = Array.isArray(j.sales) ? j.sales.filter(s => okDate(s.date)) : []; } }
    catch (x) { lots = fromCSV(text); }
    if (!lots.length) { alert(L("Couldn't find any purchases in that file. It needs a date, a coin and an amount on every line.", "V tom souboru jsem nenašel žádné nákupy. Na každém řádku musí být datum, mince a množství.")); return; }
    const replace = S.lots.length ? confirm(L(`Found ${lots.length} purchases. OK replaces what's here now, Cancel adds them to it.`, `Našel jsem ${lots.length} nákupů. OK nahradí to, co tu je, Zrušit je přidá.`)) : true;
    if (replace) S = { lots, sales }; else { S.lots.push(...lots); S.sales.push(...sales); }
    save(); render();
  });
  $("#pl-demo").addEventListener("click", () => {
    if (S.lots.length && !confirm(L("This replaces your purchases with made-up ones. Export a backup first if you want to keep them. Go on?", "Tohle nahradí tvoje nákupy vymyšlenými. Jestli je chceš zachovat, nejdřív si exportuj zálohu. Pokračovat?"))) return;
    const [y, m] = parts(today()), back = (yy, mm, d) => { const x = new Date(Date.UTC(y - yy, m - 1 - mm, d)); return iso(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()); };
    S = { lots: [
      { id: uid(), date: back(5, 0, 14), coin: "BTC", stable: false, amt: 0.02, left: 0.02, paid: 12000, note: L("made up", "vymyšlené") },
      { id: uid(), date: back(3, 1, 3), coin: "BTC", stable: false, amt: 0.01, left: 0.01, paid: 9000, note: L("made up", "vymyšlené") },
      { id: uid(), date: back(2, 0, 20), coin: "BTC", stable: false, amt: 0.015, left: 0.015, paid: 21000, note: L("made up", "vymyšlené") },
      { id: uid(), date: back(1, 0, 8), coin: "XMR", stable: false, amt: 4, left: 4, paid: 14000, note: L("made up", "vymyšlené") },
    ], sales: [] };
    save(); render();
    sim.elements.coin.value = "BTC"; sim.elements.amt.value = "0.035"; sim.elements.got.value = "150000"; simOut();
  });
  $("#pl-wipe").addEventListener("click", () => {
    if (!S.lots.length && !S.sales.length) return;
    if (!confirm(L("Delete all purchases and sales from this browser? This can't be undone.", "Smazat z tohohle prohlížeče všechny nákupy a prodeje? Nejde to vrátit."))) return;
    S = { lots: [], sales: [] }; LOCK = null; try { localStorage.removeItem(KEY); } catch (e) {} render();
  });

  /* ---------- the lock ---------- */
  const box = $("#pl-lockbox"), screen = $("#pl-lockscreen");
  const showLocked = on => { root.classList.toggle("pl-locked", on); screen.hidden = !on; };
  function lockbox(form) {
    if (!LOCK) {
      box.innerHTML = `<p><b>${L("Password", "Heslo")}:</b> ${L("none. Anyone who opens this browser can see your purchases.", "žádné. Kdo otevře tenhle prohlížeč, uvidí tvoje nákupy.")}</p>` +
        (form ? "" : `<p class="btn-row"><button type="button" class="btn ghost" data-lk="new">${L("Lock with a password", "Zamknout heslem")}</button></p>`);
    } else {
      box.innerHTML = `<p><b>${L("Password", "Heslo")}:</b> ${L("on. Saved encrypted on this device; the planner asks for the password every time you open it.", "zapnuté. Na tomhle zařízení je to uložené zašifrovaně a plánovač si o heslo řekne pokaždé, když ho otevřeš.")}</p>` +
        (form ? "" : `<p class="btn-row"><button type="button" class="btn ghost" data-lk="now">${L("Lock now", "Zamknout teď")}</button> <button type="button" class="btn ghost" data-lk="new">${L("Change the password", "Změnit heslo")}</button> <button type="button" class="btn ghost" data-lk="off">${L("Remove the password", "Zrušit heslo")}</button></p>`);
    }
    if (form) box.insertAdjacentHTML("beforeend", `<form class="pl-form pl-pw" data-lk-form autocomplete="off">
      <label>${L("New password", "Nové heslo")}<input type="password" name="a" autocomplete="new-password" required minlength="8"></label>
      <label>${L("Once more", "Ještě jednou")}<input type="password" name="b" autocomplete="new-password" required minlength="8"></label>
      <p class="pl-act"><button class="btn" type="submit">${L("Lock it", "Zamknout")}</button> <button class="btn ghost" type="button" data-lk="cancel">${L("Cancel", "Zrušit")}</button></p>
      <p class="muted pl-act">${L("At least 8 characters; a few random words are best (the <a href=\"password.html\">password generator</a> makes them). If you forget it, nobody can open the data, not even me, so keep a backup.", "Aspoň 8 znaků, nejlíp pár náhodných slov (vyrobí je <a href=\"password.html\">generátor hesel</a>). Když ho zapomeneš, data nikdo neotevře, ani já, tak si drž zálohu.")}</p>
      <p class="pl-err pl-act" role="alert" hidden></p></form>`);
  }
  box.addEventListener("click", async e => {
    const b = e.target.closest("[data-lk]"); if (!b) return;
    const k = b.dataset.lk;
    if (k === "new") { lockbox(true); box.querySelector("input").focus(); }
    else if (k === "cancel") lockbox(false);
    else if (k === "now") { await save(); LOCK = null; sealed = JSON.parse(localStorage.getItem(KEY) || "null"); S = { lots: [], sales: [] }; render(); showLocked(true); $("#pl-unlock").elements.pw.focus(); }
    else if (k === "off") { if (!confirm(L("Remove the password? The data will be saved unencrypted on this device again.", "Zrušit heslo? Data se na tomhle zařízení zase uloží nešifrovaně."))) return; await queue; LOCK = null; save(); lockbox(false); }
  });
  box.addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target, err = f.querySelector(".pl-err"), a = f.elements.a.value, b2 = f.elements.b.value;
    if (a !== b2) { err.textContent = L("The two passwords aren't the same.", "Ta dvě hesla nejsou stejná."); err.hidden = false; return; }
    if (a.length < 8) { err.textContent = L("Use at least 8 characters.", "Použij aspoň 8 znaků."); err.hidden = false; return; }
    const btn = f.querySelector("button[type=submit]"); btn.disabled = true; btn.textContent = L("Locking…", "Zamykám…");
    const salt = crypto.getRandomValues(new Uint8Array(16));
    LOCK = { key: await derive(a, salt), salt }; await save(); lockbox(false);
  });
  $("#pl-unlock").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target, err = $("#pl-unlock-err"), btn = f.querySelector("button"); err.hidden = true; btn.disabled = true; btn.textContent = L("Opening…", "Otevírám…");
    try { const r = await unseal(sealed, f.elements.pw.value); S = { lots: r.obj.lots || [], sales: r.obj.sales || [] }; LOCK = r.lock; f.reset(); showLocked(false); render(); }
    catch (x) { err.textContent = L("That's not the password.", "Tohle heslo to není."); err.hidden = false; }
    btn.disabled = false; btn.textContent = L("Unlock", "Odemknout");
  });
  $("#pl-forget").addEventListener("click", () => {
    if (!confirm(L("Delete the locked data from this browser? Without the password it can't be opened anyway. This can't be undone.", "Smazat zamčená data z tohohle prohlížeče? Bez hesla je stejně nejde otevřít. Nejde to vrátit."))) return;
    try { localStorage.removeItem(KEY); } catch (x) {} sealed = null; S = { lots: [], sales: [] }; showLocked(false); render();
  });

  function render() { nameBox(); lotsTable(); when(); coinOptions(); simOut(); salesTable(); lockbox(false); }
  render();
  if (sealed) showLocked(true);
  addEventListener("qr:i18n", render);
})();
