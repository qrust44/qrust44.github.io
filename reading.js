/* Reading mode for essays: a calmer page with a serif font and wider spacing, plus reading-time estimates.
   The choice is remembered in this browser only. */
(function () {
  const content = document.querySelector("main .content");
  if (!content || !content.hasAttribute("data-reading")) return;
  const WPM = 220;
  const words = el => (el.innerText || el.textContent || "").trim().split(/\s+/).filter(Boolean).length;
  const KEY = "qr:reading";

  /* toggle button, right under the lead paragraph */
  const bar = document.createElement("div");
  bar.className = "read-bar";
  bar.innerHTML = `<button type="button" class="btn small ghost read-btn" aria-pressed="false"><span class="aa">Aa</span> Reading mode</button><span class="read-total muted"></span>`;
  const lead = content.querySelector(".lead");
  (lead || content.firstElementChild).insertAdjacentElement("afterend", bar);
  const btn = bar.querySelector("button");
  function set(on) {
    document.body.classList.toggle("reading", on);
    btn.setAttribute("aria-pressed", String(on));
    try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {}
  }
  btn.addEventListener("click", () => set(!document.body.classList.contains("reading")));
  window.qrReading = () => set(!document.body.classList.contains("reading"));
  try { if (localStorage.getItem(KEY) === "1") set(true); } catch (e) {}

  /* reading time per chapter (only where there is enough text to be worth it) */
  function stamp() {
    let total = 0;
    content.querySelectorAll("section.chap").forEach(sec => {
      const n = words(sec); const h = sec.querySelector("h2");
      const old = sec.querySelector(".read-min"); if (old) old.remove();
      if (n < 180 || !h) return;
      total += n;
      const m = Math.max(1, Math.round(n / WPM));
      h.insertAdjacentHTML("afterend", `<p class="read-min muted">≈ ${m} min read</p>`);
    });
    bar.querySelector(".read-total").textContent = total >= 180 ? `≈ ${Math.max(1, Math.round(total / WPM))} min of reading on this page` : "";
  }
  /* sections are built by nav.js; it runs first */
  (document.readyState === "loading" ? addEventListener.bind(null, "DOMContentLoaded") : f => f())(stamp);
})();
