/* comments.js: comments under my texts, through Nostr.
   There are no accounts on this site and nothing is stored here. Each text has a note on Nostr; comments are
   replies to it, signed by whoever wrote them. Nothing loads until you click "Load comments": only then does
   your browser connect to a few public relays. Every comment's signature is checked here before it's shown.
   To post you need a Nostr key: a browser extension (Alby, nos2x…) or a key made right here, kept in this browser.

   On a text page:
     <section class="nc" data-root="note1… or nevent1…"> … </section>   (see text-template.html)
   To hide a comment or someone, add their event id or npub to MUTE below. */
(function () {
  const box = document.querySelector(".nc");
  if (!box) return;
  const N = window.NostrLite;
  const T = s => (window.qrT ? qrT(s) : s);
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const ME = "npub1f6ztfnp5f8c6qgrk39r4l4uh6dd0wnntpgklt3t2nmx0r9pd2tfsft9wxq";
  const MUTE = [];   // event ids or npubs I don't want shown here
  const RELAYS = (box.dataset.relays || "wss://relay.damus.io wss://nos.lol wss://relay.primal.net").split(/\s+/).filter(Boolean);
  const hex = v => { if (!v) return ""; if (/^[0-9a-f]{64}$/.test(v)) return v; try { const d = N.nip19.decode(v); return d.type === "npub" || d.type === "note" ? d.data : d.data.id || d.data.pubkey || ""; } catch (e) { return ""; } };
  const meHex = N ? hex(ME) : "";
  const muted = new Set(MUTE.map(hex));
  const rootId = N ? hex(box.dataset.root) : "";
  const $ = s => box.querySelector(s);
  const list = $(".nc-list"), status = $(".nc-status"), loadBtn = $("[data-nc-load]"), form = $(".nc-form");
  const say = (m, bad) => { status.textContent = m; status.classList.toggle("bad", !!bad); };

  if (!N) { say(T("Comments need JavaScript and the Nostr library, which didn't load."), true); loadBtn.hidden = true; return; }
  if (!rootId) { say(T("Comments open once this text is published on Nostr.")); loadBtn.hidden = true; return; }

  const events = new Map(), names = new Map(), sockets = [];
  let rootPub = "", replyTo = null;

  function connect(onEvent) {
    let open = 0, done = 0;
    return new Promise(res => {
      const finish = () => res(open);
      const timer = setTimeout(finish, 7000);
      RELAYS.forEach(url => {
        let ws; try { ws = new WebSocket(url); } catch (e) { if (++done === RELAYS.length) { clearTimeout(timer); finish(); } return; }
        sockets.push(ws);
        ws.onopen = () => {
          open++;
          ws.send(JSON.stringify(["REQ", "root", { ids: [rootId] }]));
          ws.send(JSON.stringify(["REQ", "c", { kinds: [1, 1111], "#e": [rootId], limit: 500 }]));
          ws.send(JSON.stringify(["REQ", "c2", { kinds: [1111], "#E": [rootId], limit: 500 }]));
        };
        ws.onmessage = m => {
          let d; try { d = JSON.parse(m.data); } catch (e) { return; }
          if (d[0] === "EVENT") onEvent(d[2]);
          else if (d[0] === "EOSE" && d[1] === "c") { if (++done === RELAYS.length) { clearTimeout(timer); finish(); } }
          else if (d[0] === "OK") ws.dispatchEvent(new CustomEvent("ok", { detail: d }));
        };
        ws.onerror = ws.onclose = () => { if (ws._counted) return; ws._counted = true; if (ws.readyState !== 1 && ++done === RELAYS.length) { clearTimeout(timer); finish(); } };
      });
    });
  }

  function take(ev) {
    if (!ev || events.has(ev.id) || !N.verifyEvent(ev)) return;           // a bad signature is never shown
    if (ev.id === rootId) { rootPub = ev.pubkey; return; }
    if (ev.kind === 0) { try { const p = JSON.parse(ev.content); const old = names.get(ev.pubkey); if (!old || old.at < ev.created_at) names.set(ev.pubkey, { n: p.display_name || p.name || "", at: ev.created_at }); } catch (e) {} render(); return; }
    if (muted.has(ev.id) || muted.has(ev.pubkey) || ev.content.length > 5000) return;
    events.set(ev.id, ev); render();
  }

  const who = pk => { const n = names.get(pk); const short = N.nip19.npubEncode(pk).slice(0, 12) + "…"; return n && n.n ? esc(n.n.slice(0, 40)) : short; };
  const link = s => esc(s).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)\]]/g, u => `<a href="${u}" rel="noopener nofollow ugc">${u}</a>`).replace(/\n/g, "<br>");
  const when = t => new Date(t * 1000).toLocaleString(document.documentElement.lang === "cs" ? "cs-CZ" : "en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const parentOf = ev => { const r = ev.tags.find(t => t[0] === "e" && t[3] === "reply"); return r ? r[1] : (ev.tags.filter(t => t[0] === "e").map(t => t[1]).find(id => id !== rootId) || null); };

  function render() {
    const all = [...events.values()].sort((a, b) => a.created_at - b.created_at);
    if (!all.length) { list.innerHTML = `<p class="muted nc-empty">${esc(T("No comments yet. Be the first."))}</p>`; return; }
    list.innerHTML = all.map(ev => {
      const p = parentOf(ev), pe = p && events.get(p), mine = ev.pubkey === meHex;
      return `<article class="nc-c${mine ? " me" : ""}" id="c-${ev.id.slice(0, 12)}">
        <header><b>${who(ev.pubkey)}</b>${mine ? ` <span class="nc-me">${esc(T("author"))}</span>` : ""}<span class="nc-t">${esc(when(ev.created_at))}</span></header>
        ${pe ? `<p class="nc-re">↳ ${esc(T("reply to"))} <a href="#c-${pe.id.slice(0, 12)}">${who(pe.pubkey)}</a></p>` : ""}
        <div class="nc-body">${link(ev.content)}</div>
        <footer><button type="button" class="nc-reply" data-id="${ev.id}" data-pk="${ev.pubkey}">${esc(T("Reply"))}</button><a href="https://primal.net/e/${N.nip19.neventEncode({ id: ev.id })}" rel="noopener">${esc(T("on Nostr"))}</a></footer>
      </article>`;
    }).join("");
  }

  async function load() {
    loadBtn.disabled = true; say(T("Connecting to the relays…"));
    const ok = await connect(take);
    if (!ok) { say(T("Couldn't reach any relay. Try again later."), true); loadBtn.disabled = false; return; }
    say(`${T("Connected to")} ${ok} ${T("of")} ${RELAYS.length} ${T("relays. Every comment here is signed and checked.")}`);
    loadBtn.hidden = true; form.hidden = false; render();
    const authors = [...new Set([...events.values()].map(e => e.pubkey))];
    if (authors.length) sockets.forEach(ws => { if (ws.readyState === 1) ws.send(JSON.stringify(["REQ", "p", { kinds: [0], authors }])); });
    keyUi();
  }
  loadBtn.addEventListener("click", load);
  addEventListener("pagehide", () => sockets.forEach(ws => { try { ws.close(); } catch (e) {} }));

  /* ---------- writing ---------- */
  const ta = $(".nc-text"), keyBox = $(".nc-key"), send = $(".nc-send"), reBox = $(".nc-replying");
  const LS = "qr:nostr-key";
  const local = () => { try { return localStorage.getItem(LS) || ""; } catch (e) { return ""; } };
  function keyUi() {
    const ext = !!window.nostr, k = local();
    if (ext) { keyBox.innerHTML = `<p class="muted">${esc(T("You'll sign with your Nostr browser extension."))}</p>`; return; }
    if (k) {
      const pk = N.getPublicKey(hexToBytes(k)), npub = N.nip19.npubEncode(pk);
      keyBox.innerHTML = `<p class="muted">${esc(T("Posting as"))} <code>${npub.slice(0, 16)}…</code>, ${esc(T("a key kept in this browser."))} <button type="button" class="nc-mini" data-a="show">${esc(T("Show my key"))}</button> <button type="button" class="nc-mini" data-a="forget">${esc(T("Forget it"))}</button></p>`;
    } else {
      keyBox.innerHTML = `<p class="muted">${esc(T("No Nostr extension found. You can make a key right here: it stays in this browser and nobody else has it."))}</p>
        <p class="nc-new"><input type="text" class="nc-name" maxlength="40" placeholder="${esc(T("a name to show (optional)"))}"> <button type="button" class="btn small" data-a="make">${esc(T("Make a key"))}</button></p>`;
    }
  }
  const hexToBytes = h => Uint8Array.from(h.match(/.{2}/g).map(b => parseInt(b, 16)));
  const bytesToHex = b => [...b].map(x => x.toString(16).padStart(2, "0")).join("");
  keyBox.addEventListener("click", async e => {
    const a = e.target.dataset.a; if (!a) return;
    if (a === "make") {
      const sk = N.generateSecretKey(); try { localStorage.setItem(LS, bytesToHex(sk)); } catch (err) {}
      const name = (keyBox.querySelector(".nc-name") || {}).value || "";
      if (name.trim()) { const prof = N.finalizeEvent({ kind: 0, created_at: Math.floor(Date.now() / 1000), tags: [], content: JSON.stringify({ name: name.trim() }) }, sk); take(prof); publish(prof); }
      keyUi();
    } else if (a === "show") {
      const k = local(); if (k) prompt(T("Your secret key. Keep it somewhere safe; whoever has it can post as you."), N.nip19.nsecEncode(hexToBytes(k)));
    } else if (a === "forget") {
      if (confirm(T("Forget the key in this browser? Without a copy of it, you won't be able to post under this name again."))) { try { localStorage.removeItem(LS); } catch (err) {} keyUi(); }
    }
  });
  list.addEventListener("click", e => {
    const b = e.target.closest(".nc-reply"); if (!b) return;
    replyTo = { id: b.dataset.id, pk: b.dataset.pk };
    reBox.hidden = false; reBox.querySelector("span").innerHTML = `${esc(T("Replying to"))} <b>${who(b.dataset.pk)}</b>`;
    ta.focus();
  });
  reBox.querySelector("button").addEventListener("click", () => { replyTo = null; reBox.hidden = true; });

  function publish(ev) {
    return Promise.all(sockets.filter(ws => ws.readyState === 1).map(ws => new Promise(res => {
      const t = setTimeout(() => res(false), 6000);
      ws.addEventListener("ok", function h(m) { if (m.detail[1] === ev.id) { clearTimeout(t); ws.removeEventListener("ok", h); res(!!m.detail[2]); } });
      ws.send(JSON.stringify(["EVENT", ev]));
    }))).then(r => r.filter(Boolean).length);
  }
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const text = ta.value.trim(); if (!text) return;
    const tags = [["e", rootId, RELAYS[0], "root"]];
    if (rootPub) tags.push(["p", rootPub]);
    if (replyTo) { tags.push(["e", replyTo.id, RELAYS[0], "reply"]); if (replyTo.pk !== rootPub) tags.push(["p", replyTo.pk]); }
    const draft = { kind: 1, created_at: Math.floor(Date.now() / 1000), tags, content: text };
    let ev;
    try {
      if (window.nostr) ev = await window.nostr.signEvent(draft);
      else { const k = local(); if (!k) { say(T("Make a key first, or use a Nostr extension."), true); return; } ev = N.finalizeEvent(draft, hexToBytes(k)); }
    } catch (err) { say(T("Signing was cancelled."), true); return; }
    send.disabled = true; say(T("Sending…"));
    const n = await publish(ev);
    send.disabled = false;
    if (n) { take(ev); ta.value = ""; replyTo = null; reBox.hidden = true; say(`${T("Posted to")} ${n} ${T("relays.")}`); }
    else say(T("No relay accepted it. Try again in a while."), true);
  });
})();
