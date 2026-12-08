/* Fialova vláda: the whole text to print or download, the Word, PDF and LibreOffice files as I made them. */
(function () {
  if (!window.QRX) return;
  const doc = document.querySelector(".content.fv");
  QRX.bar(document.getElementById("mk-x"), {
    id: "fialova", name: "fialova-vlada",
    title: () => "Fialova vláda 2021–2025: kritika z pohledu svobody",
    blocks: () => QRX.fromDOM(doc),
    papers: true,
    extra: Object.fromEntries([["pdf", "PDF"], ["docx", "Word (.docx)"], ["odt", "LibreOffice Writer (.odt)"]].map(([ext, label]) => [ext, {
      label: () => label,
      // black paper is the default; white paper is the same document made for printing ("-bily")
      make: async paper => { const suffix = paper === "white" ? "-bily" : "", r = await fetch(`assets/texts/fialova-vlada${suffix}.${ext}`); if (!r.ok) throw new Error(r.status); return { blob: await r.blob(), ext, suffix }; },
    }])),
  });
})();
