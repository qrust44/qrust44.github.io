/* Link cleaner: removes tracking parameters from links, unwraps redirect links,
   and trims shop links to their essential part. Works on one link or a whole pasted message. */
(function () {
  const inp = document.getElementById("lc-in");
  if (!inp) return;
  const out = document.getElementById("lc-out"), log = document.getElementById("lc-log"), box = document.getElementById("lc-result");

  // parameters that only exist to track you, on any site
  const ALWAYS = [/^utm_/i, /^fbclid$/i, /^gclid$/i, /^gclsrc$/i, /^dclid$/i, /^gbraid$/i, /^wbraid$/i, /^msclkid$/i, /^yclid$/i,
    /^mc_cid$/i, /^mc_eid$/i, /^_hsenc$/i, /^_hsmi$/i, /^mkt_tok$/i, /^igsh(id)?$/i, /^_ga$/i, /^_gl$/i, /^srsltid$/i,
    /^oly_(anon|enc)_id$/i, /^vero_(conv|id)$/i, /^__s$/i, /^ttclid$/i, /^twclid$/i, /^li_fat_id$/i, /^trk$/i, /^trkCampaign$/i,
    /^rcm$/i, /^share_id$/i, /^ref_src$/i, /^ref_url$/i, /^wt_mc$/i, /^cmpid$/i, /^icid$/i, /^s_kwcid$/i, /^ef_id$/i, /^spm$/i, /^scm$/i];
  // extra rules per site: [host test, parameters to drop]
  const SITE = [
    [/(^|\.)(youtube\.com|youtu\.be)$/, [/^si$/, /^feature$/, /^pp$/, /^ab_channel$/]],
    [/(^|\.)spotify\.com$/, [/^si$/, /^context$/, /^nd$/, /^dlsi$/]],
    [/(^|\.)(x\.com|twitter\.com)$/, [/^s$/, /^t$/, /^ref_src$/]],
    [/(^|\.)instagram\.com$/, [/^igsh$/, /^img_index$/]],
    [/(^|\.)tiktok\.com$/, [/^is_from_webapp$/, /^sender_device$/, /^_r$/, /^_t$/, /^share_.*$/, /^u_code$/, /^preview_pb$/, /^language$/, /^timestamp$/, /^user_id$/, /^sec_user_id$/, /^utm_.*/]],
    [/(^|\.)reddit\.com$/, [/^share_id$/, /^rdt$/, /^ref$/, /^ref_source$/, /^context$/]],
    [/(^|\.)linkedin\.com$/, [/^trackingId$/, /^lipi$/, /^midToken$/, /^midSig$/, /^trk.*$/, /^originalSubdomain$/]],
    [/(^|\.)facebook\.com$/, [/^mibextid$/, /^rdid$/, /^__tn__$/, /^__cft__.*$/, /^sfnsn$/]],
    [/(^|\.)(aliexpress\.[a-z.]+)$/, [/.*/]],
  ];
  // redirect wrappers: [host test, path test, parameter holding the real link]
  const WRAP = [
    [/(^|\.)google\.[a-z.]+$/, /^\/url$/, ["q", "url"]],
    [/^l\.facebook\.com$|^lm\.facebook\.com$/, /^\/l\.php$/, ["u"]],
    [/^l\.instagram\.com$/, /.*/, ["u"]],
    [/(^|\.)youtube\.com$/, /^\/redirect$/, ["q"]],
    [/^out\.reddit\.com$/, /.*/, ["url"]],
    [/(^|\.)safelinks\.protection\.outlook\.com$/, /.*/, ["url"]],
  ];

  function clean(raw) {
    let u; try { u = new URL(raw); } catch (e) { return null; }
    const removed = [];
    // unwrap redirects (possibly nested)
    for (let i = 0; i < 4; i++) {
      const w = WRAP.find(([h, p]) => h.test(u.hostname) && p.test(u.pathname));
      const target = w && w[2].map(k => u.searchParams.get(k)).find(Boolean);
      if (!target) break;
      try { const n = new URL(target); removed.push(`redirect via ${u.hostname}`); u = n; } catch (e) { break; }
    }
    const host = u.hostname.toLowerCase();
    // Amazon: everything except /dp/PRODUCT is tracking
    const az = /(^|\.)amazon\.[a-z.]+$/.test(host) && u.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
    if (az) {
      const n = `${u.protocol}//${u.host}/dp/${az[1]}`;
      if (n !== u.href) removed.push("Amazon tracking and referral parts");
      return { url: n, removed };
    }
    const extra = (SITE.find(([h]) => h.test(host)) || [, []])[1];
    [...u.searchParams.keys()].forEach(k => {
      if (ALWAYS.some(r => r.test(k)) || extra.some(r => r.test(k))) {
        removed.push(`${k}=${(u.searchParams.get(k) || "").slice(0, 24)}${(u.searchParams.get(k) || "").length > 24 ? "…" : ""}`);
        u.searchParams.delete(k);
      }
    });
    if (/^#?(utm_|xtor=)/i.test(u.hash)) { removed.push(u.hash.slice(0, 30)); u.hash = ""; }
    let s = u.href;
    if (!u.search && s.endsWith("?")) s = s.slice(0, -1);
    return { url: s, removed };
  }

  const LINK = /\bhttps?:\/\/[^\s<>"'`]+[^\s<>"'`.,;:!?)\]]/gi;
  function run() {
    const text = inp.value;
    if (!text.trim()) { box.hidden = true; return; }
    const all = [];
    const result = text.replace(LINK, m => {
      const r = clean(m);
      if (!r) return m;
      all.push(...r.removed);
      return r.url;
    });
    box.hidden = false;
    out.textContent = result;
    log.innerHTML = all.length
      ? `<b>${all.length} tracking part${all.length > 1 ? "s" : ""} removed:</b> ` + all.map(x => `<code>${x.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</code>`).join(" ")
      : (LINK.test(text) ? "Nothing to remove. This link is already clean." : "No link found. Paste something starting with https://");
    LINK.lastIndex = 0;
    log.className = "lc-log " + (all.length ? "hit" : "ok");
  }
  inp.addEventListener("input", run);
  document.getElementById("lc-copy").addEventListener("click", async e => {
    const b = e.currentTarget, v = out.textContent;
    try { await navigator.clipboard.writeText(v); } catch (er) { const t = document.createElement("textarea"); t.value = v; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch (e2) {} t.remove(); }
    b.textContent = "Copied ✓"; setTimeout(() => (b.textContent = "Copy clean text"), 1400);
  });
  document.querySelectorAll("[data-lc-example]").forEach(b => b.addEventListener("click", () => { inp.value = b.dataset.lcExample; run(); inp.focus(); }));
  window.qrCleanLink = clean;   // handy for testing
})();
