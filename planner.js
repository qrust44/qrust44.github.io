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
  let S = { lots: [], sales: [] };
  try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v && Array.isArray(v.lots)) S = { lots: v.lots, sales: Array.isArray(v.sales) ? v.sales : [] }; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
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
    if (l.stable) return { free: false, txt: L("never: stablecoin", "nikdy: stablecoin"), cls: "pl-no" };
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
        <td>${l.stable ? "—" : fmtDate(freeFrom(l.date))}</td>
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

  /* ---------- when they're tax-free ---------- */
  function when() {
    const box = $("#pl-when"), t = today(), live = S.lots.filter(l => l.left > EPS);
    if (!live.length) { box.innerHTML = `<p class="muted">${L("Add a purchase and you'll see it here.", "Přidej nákup a uvidíš to tady.")}</p>`; return; }
    const coins = [...new Set(live.map(l => l.coin))];
    const cards = coins.map(c => {
      const ls = live.filter(l => l.coin === c), free = ls.filter(l => status(l, t).free), wait = ls.filter(l => !status(l, t).free && !l.stable);
      const sum = a => a.reduce((s, l) => s + l.left, 0);
      const next = wait.sort((a, b) => a.date.localeCompare(b.date))[0];
      const stab = ls.some(l => l.stable);
      const total = sum(ls), pct = total > 0 ? Math.round(sum(free) / total * 100) : 0;
      return `<div class="pl-card"><b class="pl-coin">${esc(coinName(c))}</b>
        <div class="pl-bar" role="img" aria-label="${L(`${pct} % tax-free`, `${pct} % bez daně`)}"><span style="width:${pct}%"></span></div>
        <p><span class="pl-ok">${L("Tax-free now", "Teď bez daně")}:</span> ${fmtAmt(sum(free), c)}</p>
        <p><span class="pl-wait">${stab ? L("Never tax-free", "Nikdy bez daně") : L("Still waiting", "Ještě čeká")}:</span> ${fmtAmt(sum(ls) - sum(free), c)}</p>
        ${next ? `<p class="muted">${L(`Next: ${fmtAmt(next.left, c)} on ${fmtDate(freeFrom(next.date))}, ${fmtWait(between(t, freeFrom(next.date)))}.`, `Další: ${fmtAmt(next.left, c)} od ${fmtDate(freeFrom(next.date))}, ${fmtWait(between(t, freeFrom(next.date)))}.`)}</p>` : ""}</div>`;
    }).join("");
    const up = live.filter(l => !l.stable && freeFrom(l.date) > t).sort((a, b) => freeFrom(a.date).localeCompare(freeFrom(b.date))).slice(0, 8);
    const list = up.length ? `<h3>${L("Coming up", "Co přijde")}</h3><ol class="pl-up">${up.map(l => `<li><b>${fmtDate(freeFrom(l.date))}</b> ${fmtAmt(l.left, l.coin)} ${esc(coinName(l.coin))} <span class="muted">(${L("bought", "koupeno")} ${fmtDate(l.date)}, ${fmtWait(between(t, freeFrom(l.date)))})</span></li>`).join("")}</ol>`
      : `<p class="pl-ok">${L("Everything you have is past the time test.", "Všechno, co máš, už prošlo časovým testem.")}</p>`;
    box.innerHTML = `<div class="pl-cards">${cards}</div>${list}`;
  }

  /* ---------- simulating a sale ---------- */
  const sim = $("#pl-sim");
  sim.elements.date.value = today();
  function coinOptions() {
    const sel = sim.elements.coin, was = sel.value, coins = [...new Set(S.lots.filter(l => l.left > EPS).map(l => l.coin))];
    sel.innerHTML = coins.map(c => `<option value="${esc(c)}">${esc(coinName(c))}</option>`).join("") || `<option value="">${L("add a purchase first", "nejdřív přidej nákup")}</option>`;
    if (coins.includes(was)) sel.value = was;
  }
  const yearSales = (y, skip) => S.sales.filter(s => s.date.slice(0, 4) === y && s !== skip && !s.stable);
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
    const stable = used.some(u => u.lot.stable);
    const timeFree = used.filter(u => u.free).reduce((s, u) => s + share(u), 0);
    const y = date.slice(0, 4), before = yearSales(y);
    const yearIncome = (stable ? 0 : got) + other + before.reduce((s, x) => s + x.got, 0);
    const valueOK = !stable && yearIncome <= VALUE_LIMIT;
    const timeYear = before.reduce((s, x) => s + (x.timeFree || 0), 0);
    const over = Math.max(0, timeYear + timeFree - TIME_LIMIT), timeOK = Math.max(0, timeFree - over);
    const taxedParts = used.filter(u => !u.free);
    const taxedIncome = valueOK ? 0 : got - timeOK;
    // the cost of what is taxed: the purchases still inside their three years, plus a share of the free ones above the 40 million limit
    const costOf = u => (u.lot.paid == null ? 0 : u.lot.paid * u.take / u.lot.amt);
    const costKnown = taxedParts.every(u => u.lot.paid != null) && (over <= 0 || used.every(u => u.lot.paid != null));
    const cost = taxedParts.reduce((s, u) => s + costOf(u), 0) + (over > 0 ? used.filter(u => u.free).reduce((s, u) => s + costOf(u), 0) * over / timeFree : 0);
    const gain = valueOK ? 0 : taxedIncome - cost;
    const waitTill = taxedParts.filter(u => !u.lot.stable).map(u => freeFrom(u.lot.date)).sort().pop();
    return { coin, amt, got, date, used, stable, timeFree: timeOK, over, valueOK, yearIncome, taxedIncome, costKnown, gain, tax: Math.max(0, gain) * RATE, waitTill, y };
  }
  function simOut() {
    const box = $("#pl-out"), r = plan();
    $("#pl-out").dataset.ok = r.msg ? "" : "1";
    if (r.msg) { box.innerHTML = `<p class="muted">${r.msg}</p>`; return; }
    const head = r.valueOK ? [L("Tax-free", "Bez daně"), "pl-ok", L(`All your crypto sales in ${r.y} stay within CZK 100,000, so the value test covers all of it.`, `Všechny tvoje prodeje krypta v roce ${r.y} se vejdou do 100 000 Kč, takže všechno pokryje hodnotový test.`)]
      : r.taxedIncome <= 0.5 ? [L("Tax-free", "Bez daně"), "pl-ok", L("Every purchase in this sale is past its three years.", "Každý nákup v tomhle prodeji už má své tři roky za sebou.")]
      : r.timeFree > 0.5 ? [L("Partly taxed", "Částečně se daní"), "pl-wait", L("Some of the purchases are past their three years, some aren't yet.", "Část nákupů už má tři roky za sebou, část ještě ne.")]
      : [L("Taxed", "Daní se"), "pl-no", r.stable ? L("Stablecoins don't count for either test.", "Stablecoiny se do žádného testu nepočítají.") : L("None of these purchases is past its three years yet.", "Žádný z těchhle nákupů ještě nemá tři roky za sebou.")];
    const rows = r.used.map(u => `<tr><td>${fmtDate(u.lot.date)}</td><td class="pl-n">${fmtAmt(u.take, r.coin)}</td><td class="pl-n">${fmtCZK(r.got * u.take / r.amt)}</td><td><span class="pl-tag ${u.free ? "pl-ok" : u.lot.stable ? "pl-no" : "pl-wait"}">${u.free ? L("tax-free", "bez daně") : u.lot.stable ? L("stablecoin", "stablecoin") : L(`from ${fmtDate(freeFrom(u.lot.date))}`, `od ${fmtDate(freeFrom(u.lot.date))}`)}</span></td></tr>`).join("");
    const dl = [
      [L("Tax-free by the time test", "Bez daně díky časovému testu"), fmtCZK(r.timeFree)],
      [L(`All crypto sales in ${r.y}, with this one`, `Všechny prodeje krypta v roce ${r.y} i s tímhle`), fmtCZK(r.yearIncome) + (r.valueOK ? L(" (within 100,000)", " (do 100 000)") : "")],
      [L("Taxed income", "Zdaněný příjem"), fmtCZK(r.taxedIncome)],
    ];
    if (r.taxedIncome > 0.5) dl.push(r.costKnown ? [L("Gain on the taxed part", "Zisk ze zdaněné části"), fmtCZK(r.gain)] : [L("Gain on the taxed part", "Zisk ze zdaněné části"), L("add the price you paid to see it", "doplň u nákupů cenu a uvidíš ho")]);
    if (r.taxedIncome > 0.5 && r.costKnown) dl.push([L("Tax, roughly (15 %)", "Daň, zhruba (15 %)"), fmtCZK(r.tax)]);
    const tips = [];
    if (r.over > 0) tips.push(L(`Above the CZK 40 million time-test limit for ${r.y}: ${fmtCZK(r.over)} of it is taxed.`, `Nad limitem časového testu 40 mil. Kč za rok ${r.y}: ${fmtCZK(r.over)} z toho se daní.`));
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
    S.sales.push({ id: uid(), date: r.date, coin: r.coin, amt: r.amt, got: r.got, stable: r.stable, timeFree: r.timeFree, taxed: r.taxedIncome, parts: r.used.map(u => ({ id: u.lot.id, take: u.take })) });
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
    extra: { json: { label: () => L("Backup for this planner (.json)", "Záloha pro tenhle plánovač (.json)"), make: async () => ({ blob: new Blob([JSON.stringify({ app: "qrust44-planner", v: 1, ...S }, null, 1)], { type: "application/json" }), ext: "json" }) } },
    blocks: () => {
      const t = today();
      return [{ k: "h", lvl: 1, runs: [{ t: L("Time-test planner", "Plánovač časového testu") }] },
        { k: "p", small: true, runs: [{ t: L(`As of ${fmtDate(t)}. Not tax advice.`, `Stav k ${fmtDate(t)}. Není to daňové poradenství.`) }] },
        { k: "table", title: L("Purchases", "Nákupy"), head: [L("Bought", "Nákup"), L("Coin", "Mince"), L("Amount", "Množství"), L("Left", "Zbývá"), L("Paid (CZK)", "Cena (Kč)"), L("Tax-free from", "Bez daně od"), L("Status", "Stav"), L("Note", "Poznámka")],
          rows: [...S.lots].sort((a, b) => a.date.localeCompare(b.date)).map(l => [l.date, l.coin, l.amt, l.left, l.paid == null ? "" : l.paid, l.stable ? "" : freeFrom(l.date), l.left <= EPS ? L("sold", "prodáno") : status(l, t).txt, l.note || ""]) },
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
      lots.push({ id: uid(), date, coin, stable: cols.stable >= 0 ? /yes|ano|true|1/i.test(c[cols.stable] || "") : /^(USDT|USDC|DAI|EURC|EURT|PYUSD|FDUSD|TUSD|USDE)$/.test(coin), amt, left: amt, paid: paid >= 0 ? paid : null, note: cols.note >= 0 ? String(c[cols.note] || "").slice(0, 80) : "" });
    }
    return lots;
  }
  $("#pl-import").addEventListener("change", async e => {
    const file = e.target.files[0]; e.target.value = ""; if (!file) return;
    const text = await file.text(); let lots = [], sales = [];
    try { const j = JSON.parse(text); if (j && Array.isArray(j.lots)) { lots = j.lots.filter(l => okDate(l.date) && l.amt > 0 && l.coin).map(l => ({ id: l.id || uid(), date: l.date, coin: String(l.coin).slice(0, 12), stable: !!l.stable, amt: +l.amt, left: Math.min(+l.amt, Math.max(0, l.left == null ? +l.amt : +l.left)), paid: l.paid == null ? null : +l.paid, note: String(l.note || "").slice(0, 80) })); sales = Array.isArray(j.sales) ? j.sales.filter(s => okDate(s.date)) : []; } }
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
    S = { lots: [], sales: [] }; try { localStorage.removeItem(KEY); } catch (e) {} render();
  });

  function render() { nameBox(); lotsTable(); when(); coinOptions(); simOut(); salesTable(); }
  render();
  addEventListener("qr:i18n", render);
})();
