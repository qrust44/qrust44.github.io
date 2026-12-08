/* The police-stop manual: print or download the whole thing, or just the golden rules for the glovebox. */
(function () {
  if (!window.QRX) return;
  const doc = document.querySelector(".content.manual");
  QRX.bar(document.getElementById("mk-x"), {
    id: "manual", name: "jak-jednat-s-policii",
    title: () => "Jak jednat s policií při silniční kontrole",
    blocks: () => QRX.fromDOM(doc),
    papers: true,
    // Word, PDF and LibreOffice: the typeset version made in advance (tools/manual), not one made on the fly from the page
    extra: Object.fromEntries([["pdf", "PDF"], ["docx", "Word (.docx)"], ["odt", "LibreOffice Writer (.odt)"]].map(([ext, label]) => [ext, {
      label: () => label,
      // black paper is the default; white paper is the same document made for printing ("-bily")
      make: async paper => { const suffix = paper === "white" ? "-bily" : "", r = await fetch(`assets/texts/jak-jednat-s-policii${suffix}.${ext}`); if (!r.ok) throw new Error(r.status); return { blob: await r.blob(), ext, suffix }; },
    }])),
  });
  const card = document.getElementById("pravidla-karta");
  QRX.bar(document.getElementById("rules-x"), {
    id: "manual-rules", name: "zlata-pravidla-do-auta", small: true,
    title: () => "Zlatá pravidla při silniční kontrole",
    blocks: () => QRX.fromDOM(card),
  });
  // printing the folded cases: open them all first, close them again after
  addEventListener("beforeprint", () => doc.querySelectorAll("details.mk-fold").forEach(d => { d.dataset.was = d.open ? "1" : ""; d.open = true; }));
  addEventListener("afterprint", () => doc.querySelectorAll("details.mk-fold").forEach(d => { d.open = d.dataset.was === "1"; }));
})();
