/* The achievements page: shows what you have, hides the secret ones until you find them. */
(function () {
  const grid = document.getElementById("ac-grid"); if (!grid || !window.QR_ACH) return;
  const T = window.qrT || (s => s), esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const lang = document.documentElement.lang === "cs" ? "cs-CZ" : "en-GB";
  function render() {
    const got = qrAch.got(), n = QR_ACH.filter(a => got[a.id]).length;
    const TI = window.QR_TIERS_ACH || [], rank = a => TI.findIndex(t => t[0] === a.tier);
    const badge = a => `<em class="ac-t tier-${a.tier}">${(TI.find(t => t[0] === a.tier) || [, ""])[1]}</em>`;
    // from the commonest to the rarest
    grid.innerHTML = [...QR_ACH].sort((x, y) => rank(x) - rank(y)).map(a => got[a.id]
      ? `<li class="ac got t-${a.tier}"><span class="ac-i">${a.icon}</span><b>${esc(T(a.name))}</b>${badge(a)}<span>${esc(T(a.d))}</span><small>${new Date(got[a.id]).toLocaleDateString(lang)}</small></li>`
      : `<li class="ac t-${a.tier}"><span class="ac-i">${a.secret ? "?" : a.icon}</span><b>${a.secret ? "???" : esc(T(a.name))}</b>${badge(a)}<span>${a.secret ? esc(T("A secret. Keep exploring.")) : esc(T(a.d))}</span></li>`).join("");
    document.getElementById("ac-count").textContent = `${n} / ${QR_ACH.length}`;
    document.getElementById("ac-bar").style.setProperty("--p", Math.round(n / QR_ACH.length * 100) + "%");
    let pets = 0, pages = []; try { pets = JSON.parse(localStorage.getItem("qr:pets") || "0"); pages = JSON.parse(localStorage.getItem("qr:pages") || "[]"); } catch (e) {}
    document.getElementById("ac-stats").textContent = (window.QR_CATS === false ? "" : `${T("Cats petted")}: ${pets} · `) + `${T("pages seen")}: ${pages.filter(p => qrAch.PAGES.includes(p)).length} / ${qrAch.PAGES.length}`;
  }
  addEventListener("qr:ach", render);
  document.getElementById("ac-reset").addEventListener("click", () => {
    const s = document.getElementById("ac-sure"); if (!s.checked) { const l = s.closest("label"); l.classList.add("shake"); setTimeout(() => l.classList.remove("shake"), 500); return; }
    try { ["qr:ach", "qr:pets", "qr:pages"].forEach(k => localStorage.removeItem(k)); } catch (e) {} location.reload();
  });
  render();
})();
