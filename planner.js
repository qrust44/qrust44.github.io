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
  /* ---------- import: a backup, or a table from almost any file ----------
     sheetread.js turns CSV, Excel, ODS, PDF or a web page into rows; here we find the columns,
     show what we found, and let you fix it before anything is added. */
  const imp = $("#pl-imp");
  const IMP = { rows: [], head: -1, map: {} };
  const FIELDS = [
    ["date", () => L("Date", "Datum"), /^(date|datum|time|čas|cas|created|executed|timestamp|day|den)\b|date|datum/i],
    ["coin", () => L("Coin", "Mince"), /^(coin|asset|currency|crypto|symbol|ticker|měna|mena|mince|pair|market|trh|instrument|product)\b|coin|asset|měna|mena/i],
    ["amount", () => L("Amount", "Množství"), /^(amount|quantity|qty|volume|size|filled|executed amount|množství|mnozstvi|objem|počet|pocet)\b|amount|quantity|množ|mnoz/i],
    ["paid", () => L("Paid (CZK)", "Cena (Kč)"), /^(total|paid|cost|value|price total|celkem|cena celkem|zaplaceno|částka|castka|spent|czk)\b|total|celkem|paid|zaplac|částka|castka|cost/i],
    ["type", () => L("Buy / sell", "Nákup / prodej"), /^(type|side|operation|direction|action|transaction type|typ|směr|smer|operace|druh)\b|side|typ|operation|operace/i],
    ["note", () => L("Note", "Poznámka"), /^(note|notes|comment|description|memo|poznámka|poznamka|popis)\b|note|pozn|popis/i],
  ];
  const TICKERS = /\b(BTC|XBT|XMR|ETH|LTC|USDC|USDT|EURC|EURCV|EURI|EURQ|USDQ|SOL|ADA|DOT|DOGE|XRP|BNB|TRX|LINK|AVAX|MATIC|ATOM|XLM|BCH|ETC|DAI|SATS?)\b/i;
  const STABLE = /^(USDC|EURC|EURCV|EURI|EURQ|USDQ)$/;
  const BUY = /buy|bought|purchase|nákup|nakup|koupě|koupe|koupil|^b$/i, SELL = /sell|sold|prodej|^s$/i;
  const numIn = s => {
    s = String(s == null ? "" : s).replace(/[\s  ']/g, "");
    const m = s.match(/-?\d[\d.,]*/); if (!m) return NaN;
    let t = m[0].replace(/[.,]$/, "");
    const lc = t.lastIndexOf(","), ld = t.lastIndexOf(".");
    if (lc >= 0 && ld >= 0) t = lc > ld ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
    else if (lc >= 0) t = (t.match(/,/g).length > 1 || /,\d{3}$/.test(t) && !/^-?0,/.test(t) && t.length > 5) ? t.replace(/,/g, "") : t.replace(",", ".");
    else if ((t.match(/\./g) || []).length > 1) t = t.replace(/\./g, "");
    return Number(t);
  };
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12, led: 1, úno: 2, uno: 2, bře: 3, bre: 3, dub: 4, kvě: 5, kve: 5, čer: 6, cer: 6, srp: 8, zář: 9, zar: 9, říj: 10, rij: 10, lis: 11, pro: 12 };
  const dateIn = s => {
    s = String(s == null ? "" : s).trim(); let m;
    if (/^\d{5}(\.\d+)?$/.test(s) && +s > 20000 && +s < 80000) { const d = new Date(Date.UTC(1899, 11, 30) + Math.round(+s) * 864e5); return d.toISOString().slice(0, 10); }
    if (/^\d{10}(\d{3})?$/.test(s)) { const d = new Date(+s * (s.length === 10 ? 1000 : 1)); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); }
    let r = readDate(s); if (r && okDate(r)) return r;
    if ((m = s.match(/^(\d{4})[./](\d{1,2})[./](\d{1,2})/))) r = iso(+m[1], +m[2], +m[3]);
    else if ((m = s.match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{2})\b/))) r = iso(2000 + +m[3], +m[2], +m[1]);
    else if ((m = s.match(/^(\d{1,2})[\s.-]+([a-zA-Zčřúž]{3})[a-zA-Zěščřžýáíéůú]*[\s.,-]+(\d{4})/)) && MON[m[2].toLowerCase()]) r = iso(+m[3], MON[m[2].toLowerCase()], +m[1]);
    else if ((m = s.match(/^([a-zA-Z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/)) && MON[m[1].toLowerCase()]) r = iso(+m[3], MON[m[1].toLowerCase()], +m[2]);
    return r && okDate(r) ? r : "";
  };
  const PAIR = new RegExp("^(" + TICKERS.source.slice(3, -3) + ")[-/_]?(CZK|EUR|USD|USDT|USDC|GBP|CHF|BTC)$", "i");
  const coinIn = s => {
    s = String(s || "").trim(); let m = s.match(PAIR) || s.match(TICKERS);
    if (m) { const c = m[1].toUpperCase(); return c === "XBT" ? "BTC" : c; }
    return /^[A-Za-z]{2,6}$/.test(s) && !/^(CZK|EUR|USD|GBP|CHF|BUY|SELL)$/i.test(s) ? s.toUpperCase() : "";
  };
  const FIAT = /CZK|Kč|EUR|€|USD|\$|GBP|CHF/i, CRYPTO_AMT = new RegExp("\\d\\s*(" + TICKERS.source.slice(3, -3) + ")\\b", "i");

  function guess(rows) {
    // the header is the first of the top rows that names two of our columns
    let head = -1;
    for (let i = 0; i < Math.min(rows.length, 25); i++) if (FIELDS.filter(f => rows[i].some(c => f[2].test(c) && c.length < 40)).length >= 2) { head = i; break; }
    const body = rows.slice(head + 1), width = Math.max(...rows.map(r => r.length)), map = {};
    const share = (k, test) => { const v = body.slice(0, 200).map(r => r[k]).filter(x => x != null && String(x).trim()); return v.length ? v.filter(test).length / v.length : 0; };
    const taken = new Set(), pick = (f, k) => { if (k >= 0 && !taken.has(k)) { map[f] = k; taken.add(k); } };
    // a column whose numbers carry a coin ("0.00512BTC") is the amount, whatever its header says
    const width0 = Math.max(...rows.map(r => r.length));
    const withCoin = [...Array(width0).keys()].find(k => share(k, c => CRYPTO_AMT.test(c)) > .6);
    if (withCoin != null) pick("amount", withCoin);
    if (head >= 0) for (const [f, , re] of FIELDS) { if (map[f] != null) continue; const k = rows[head].findIndex((c, i) => !taken.has(i) && re.test(c) && c.length < 40 && !(f === "amount" && share(i, x => FIAT.test(x)) > .6)); pick(f, k); }
    const cols = [...Array(width).keys()];
    if (map.date == null) pick("date", cols.filter(k => !taken.has(k)).sort((a, b) => share(b, dateIn) - share(a, dateIn)).find(k => share(k, dateIn) > .6) ?? -1);
    if (map.coin == null) pick("coin", cols.find(k => !taken.has(k) && share(k, c => TICKERS.test(c)) > .6) ?? -1);
    if (map.type == null) pick("type", cols.find(k => !taken.has(k) && share(k, c => (BUY.test(c) || SELL.test(c)) && String(c).length < 25) > .7) ?? -1);
    const numeric = cols.filter(k => !taken.has(k) && share(k, c => !isNaN(numIn(c)) && !dateIn(c)) > .7);
    if (map.amount == null) pick("amount", numeric.shift() ?? -1);
    // the price in CZK only when the column says so: a bigger number could just as well be the price of one coin
    if (map.paid == null) pick("paid", cols.find(k => !taken.has(k) && share(k, c => /CZK|Kč/i.test(c)) > .6) ?? -1);
    return { head, map };
  }
  const avg = (k, body) => { const v = body.slice(0, 100).map(r => Math.abs(numIn(r[k]))).filter(x => x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };

  function lotsFrom() {
    const { rows, head, map } = IMP, fixed = IMP.fix || "";
    const lots = []; let skipped = 0, sells = 0;
    for (const r of rows.slice(head + 1)) {
      const get = f => (map[f] != null && map[f] >= 0 ? r[map[f]] : "");
      const date = dateIn(get("date")), amt = Math.abs(numIn(get("amount")));
      let coin = fixed || coinIn(get("coin")) || coinIn(get("amount"));
      if (map.type >= 0 && IMP.only !== false) { const t = String(get("type")); if (SELL.test(t) && !BUY.test(t)) { sells++; continue; } if (!BUY.test(t)) { skipped++; continue; } }
      if (!date || !(amt > 0) || !coin || date > today()) { skipped++; continue; }
      const p = String(get("paid")).trim() ? Math.abs(numIn(get("paid"))) : NaN;
      lots.push({ id: uid(), date, coin: coin.slice(0, 12), stable: STABLE.test(coin), amt, left: amt, paid: p >= 0 ? Math.round(p * 100) / 100 : null, note: String(get("note") || "").trim().slice(0, 80) });
    }
    return { lots, skipped, sells };
  }

  function impView() {
    const { rows, head, map } = IMP, width = Math.max(...rows.map(r => r.length));
    const label = k => { const h = head >= 0 ? rows[head][k] : ""; return `${L("column", "sloupec")} ${k + 1}${h ? ": " + esc(String(h).slice(0, 24)) : ""}`; };
    const sel = (f, name) => `<label>${name()}<select data-f="${f}"><option value="-1">${L("— none —", "— žádný —")}</option>${[...Array(width).keys()].map(k => `<option value="${k}"${map[f] === k ? " selected" : ""}>${label(k)}</option>`).join("")}</select></label>`;
    const { lots, skipped, sells } = lotsFrom();
    const prev = lots.slice(0, 8).map(l => `<tr><td>${fmtDate(l.date)}</td><td>${esc(l.coin)}</td><td class="pl-n">${fmtAmt(l.amt, l.coin)}</td><td class="pl-n">${l.paid == null ? "—" : fmtCZK(l.paid)}</td><td>${l.note ? `<small>${esc(l.note)}</small>` : ""}</td></tr>`).join("");
    const raw = rows.slice(head + 1, head + 4).map(r => `<tr>${[...Array(width).keys()].map(k => `<td>${esc(String(r[k] || "").slice(0, 30))}</td>`).join("")}</tr>`).join("");
    imp.innerHTML = `<p class="pl-imp-k">${L("Import", "Import")} · ${esc(IMP.name)}</p>
      <p>${L(`I read ${rows.length - head - 1} rows. Check that each field points at the right column; the preview below updates as you change it.`, `Načetl jsem ${rows.length - head - 1} řádků. Zkontroluj, že každé pole ukazuje na správný sloupec; náhled dole se mění s tebou.`)}</p>
      <div class="pl-form pl-imp-map">${FIELDS.map(([f, n]) => sel(f, n)).join("")}
        <label>${L("Every row is this coin", "Všechno je tahle mince")}<input type="text" name="fixcoin" placeholder="${L("only if there's no coin column", "jen když chybí sloupec s mincí")}" value="${esc(IMP.fix || "")}"></label>
        ${map.type >= 0 ? `<label class="pl-imp-chk"><input type="checkbox" name="onlybuy"${IMP.only === false ? "" : " checked"}> ${L("Only rows that are buys", "Jen řádky, které jsou nákupy")}</label>` : ""}</div>
      <details class="pl-imp-raw"><summary>${L("The first rows as they are in the file", "Prvních pár řádků, jak jsou v souboru")}</summary><div class="pl-scroll"><table class="pl-t"><thead><tr>${[...Array(width).keys()].map(k => `<th>${label(k)}</th>`).join("")}</tr></thead><tbody>${raw}</tbody></table></div></details>
      ${lots.length ? `<div class="pl-scroll"><table class="pl-t"><thead><tr><th>${L("Bought", "Nákup")}</th><th>${L("Coin", "Mince")}</th><th class="pl-n">${L("Amount", "Množství")}</th><th class="pl-n">${L("Paid", "Cena")}</th><th>${L("Note", "Poznámka")}</th></tr></thead><tbody>${prev}</tbody></table></div>` : `<p class="pl-err">${L("No purchases with this setup yet. Each one needs a date, a coin and an amount.", "S tímhle nastavením zatím žádné nákupy. Každý potřebuje datum, minci a množství.")}</p>`}
      <p class="muted">${L(`${lots.length} ${lots.length === 1 ? "purchase" : "purchases"} ready${lots.length > 8 ? ", the first 8 shown" : ""}.`, `Připravené nákupy: ${lots.length}${lots.length > 8 ? ", ukazuju prvních 8" : ""}.`)}${sells ? " " + L(`${sells} ${sells === 1 ? "sale" : "sales"} left out: record ${sells === 1 ? "it" : "those"} below under Simulate a sale.`, `Vynechané prodeje: ${sells}. Zapiš je dole v Simulaci prodeje.`) : ""}${skipped ? " " + L(`${skipped} ${skipped === 1 ? "row" : "rows"} skipped (no date, coin or amount, or a date in the future).`, `Přeskočené řádky: ${skipped} (chybí datum, mince nebo množství, nebo je datum v budoucnu).`) : ""}</p>
      <p class="btn-row"><button type="button" class="btn" data-imp="add"${lots.length ? "" : " disabled"}>${S.lots.length ? L(`Add ${lots.length} to my purchases`, `Přidat k mým nákupům (${lots.length})`) : L(`Import ${lots.length} ${lots.length === 1 ? "purchase" : "purchases"}`, `Importovat nákupy (${lots.length})`)}</button>${S.lots.length ? ` <button type="button" class="btn ghost" data-imp="replace"${lots.length ? "" : " disabled"}>${L("Replace my purchases with them", "Nahradit jimi moje nákupy")}</button>` : ""} <button type="button" class="btn ghost" data-imp="cancel">${L("Cancel", "Zrušit")}</button></p>`;
    imp.hidden = false;
  }
  imp.addEventListener("change", e => {
    if (!IMP.rows.length || e.target.tagName === "TEXTAREA") return;
    const f = e.target.dataset.f;
    if (f) { const k = +e.target.value; for (const x in IMP.map) if (IMP.map[x] === k && x !== f) IMP.map[x] = -1; IMP.map[f] = k; }
    if (e.target.name === "onlybuy") IMP.only = e.target.checked;
    if (e.target.name === "fixcoin") IMP.fix = coinIn(e.target.value) || e.target.value.trim().toUpperCase().slice(0, 12);
    impView();
  });
  imp.addEventListener("click", e => {
    const b = e.target.closest("[data-imp]"); if (!b) return;
    if (b.dataset.imp !== "cancel") {
      const { lots } = lotsFrom();
      if (b.dataset.imp === "replace") { if (!confirm(L("Replace all your purchases with these? Your recorded sales are removed too.", "Nahradit všechny tvoje nákupy těmihle? Smažou se i zapsané prodeje."))) return; S = { lots, sales: [] }; }
      else S.lots.push(...lots);
      save(); render();
    }
    imp.hidden = true; imp.innerHTML = "";
    $("#buys").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  async function importFile(file) {
    showErr("");
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (ext === "json") {
      let j; try { j = JSON.parse(await file.text()); } catch (x) { return showErr(L("That .json file isn't a planner backup.", "Ten .json soubor není záloha plánovače.")); }
      if (j && j.locked) { const pw = prompt(L("This backup is locked. Its password:", "Tahle záloha je zamčená. Její heslo:")); if (!pw) return; try { j = (await unseal(j, pw)).obj; } catch (x) { alert(L("That's not the password for this backup.", "Tohle heslo k záloze nepatří.")); return; } }
      if (!j || !Array.isArray(j.lots)) return showErr(L("That .json file isn't a planner backup.", "Ten .json soubor není záloha plánovače."));
      const lots = j.lots.filter(l => okDate(l.date) && l.amt > 0 && l.coin).map(l => ({ id: l.id || uid(), date: l.date, coin: String(l.coin).slice(0, 12), stable: !!l.stable, amt: +l.amt, left: Math.min(+l.amt, Math.max(0, l.left == null ? +l.amt : +l.left)), paid: l.paid == null ? null : +l.paid, note: String(l.note || "").slice(0, 80) }));
      const sales = Array.isArray(j.sales) ? j.sales.filter(s => okDate(s.date)) : [];
      const replace = S.lots.length ? confirm(L(`Found ${lots.length} purchases. OK replaces what's here now, Cancel adds them to it.`, `Našel jsem ${lots.length} nákupů. OK nahradí to, co tu je, Zrušit je přidá.`)) : true;
      if (replace) S = { lots, sales }; else { S.lots.push(...lots); S.sales.push(...sales); }
      save(); render(); return;
    }
    if (!window.QRSheet) return showErr(L("The file reader didn't load. Reload the page and try again.", "Čtečka souborů se nenačetla. Obnov stránku a zkus to znovu."));
    imp.hidden = false; imp.innerHTML = `<p class="muted">${L("Reading", "Čtu")} ${esc(file.name)}…</p>`;
    let rows;
    try { rows = await QRSheet.read(file); }
    catch (x) { imp.hidden = true; return showErr(L("Couldn't read that file: ", "Ten soubor nejde přečíst: ") + (x && x.message || x)); }
    if (!rows.length) { imp.hidden = true; return showErr(L("There's no table in that file.", "V tom souboru není žádná tabulka.")); }
    const g = guess(rows);
    Object.assign(IMP, { rows, head: g.head, map: g.map, name: file.name, fix: "", only: true });
    for (const [f] of FIELDS) if (IMP.map[f] == null) IMP.map[f] = -1;
    impView();
    imp.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  $("#pl-import").addEventListener("change", e => { const file = e.target.files[0]; e.target.value = ""; if (file) importFile(file); });
  // drop a file anywhere on the purchases
  const zone = $("#pl-lots");
  ["dragenter", "dragover"].forEach(t => zone.addEventListener(t, e => { if (e.dataTransfer && [...e.dataTransfer.types].includes("Files")) { e.preventDefault(); zone.classList.add("pl-drop"); } }));
  ["dragleave", "drop"].forEach(t => zone.addEventListener(t, () => zone.classList.remove("pl-drop")));
  zone.addEventListener("drop", e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) importFile(f); });
  // or paste a table copied from an exchange's web page
  $("#pl-paste").addEventListener("click", () => {
    imp.hidden = false;
    imp.innerHTML = `<p class="pl-imp-k">${L("Paste a table", "Vložit tabulku")}</p><p>${L("Copy the rows from your exchange's history page or a spreadsheet, with the header line if there is one, and paste them here.", "Zkopíruj řádky ze stránky s historií na burze nebo z tabulky, i s řádkem nadpisů, jestli tam je, a vlož je sem.")}</p>
      <textarea class="pl-imp-ta" rows="7" spellcheck="false"></textarea><p class="btn-row"><button type="button" class="btn" data-paste="go">${L("Read it", "Načíst")}</button> <button type="button" class="btn ghost" data-imp="cancel">${L("Cancel", "Zrušit")}</button></p>`;
    imp.querySelector("textarea").focus();
  });
  imp.addEventListener("click", e => {
    if (!e.target.closest("[data-paste]")) return;
    const t = imp.querySelector("textarea").value; if (!t.trim()) return;
    const rows = QRSheet.text(t); const g = guess(rows);
    Object.assign(IMP, { rows, head: g.head, map: g.map, name: L("pasted table", "vložená tabulka"), fix: "", only: true });
    for (const [f] of FIELDS) if (IMP.map[f] == null) IMP.map[f] = -1;
    impView();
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
