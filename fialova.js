/* Fialova vláda: the whole text to print or download, the Word, PDF and LibreOffice files as I made them. */
(function () {
  if (!window.QRX) return;
  const doc = document.querySelector(".content.fv");
  QRX.bar(document.getElementById("mk-x"), {
    id: "fialova", name: "fialova-vlada",
    title: () => "Fialova vláda 2021–2025: kritika z pohledu svobody",
    blocks: () => QRX.fromDOM(doc),
    extra: Object.fromEntries([["pdf", "PDF"], ["docx", "Word (.docx)"], ["odt", "LibreOffice Writer (.odt)"]].map(([ext, label]) => [ext, {
      label: () => label,
      // the plain white file made in advance (tools/doc), the same for everyone
      make: async () => { const r = await fetch(`assets/texts/fialova-vlada.${ext}`); if (!r.ok) throw new Error(r.status); return { blob: await r.blob(), ext }; },
    }])),
  });
})();
