/* The thesis draft: print it, or download it as Word, PDF or LibreOffice, made in advance in the plain white house style (tools/doc). */
(function () {
  if (!window.QRX) return;
  const doc = document.querySelector(".content.tz");
  QRX.bar(document.getElementById("mk-x"), {
    id: "bakalarka", name: "prava-zvirat-bez-statu-navrh",
    title: () => "Práva zvířat bez státu (hrubý návrh bakalářské práce)",
    blocks: () => QRX.fromDOM(doc),
    extra: Object.fromEntries([["pdf", "PDF"], ["docx", "Word (.docx)"], ["odt", "LibreOffice Writer (.odt)"]].map(([ext, label]) => [ext, {
      label: () => label,
      make: async () => { const r = await fetch(`assets/texts/prava-zvirat-bez-statu-navrh.${ext}`); if (!r.ok) throw new Error(r.status); return { blob: await r.blob(), ext }; },
    }])),
  });
})();
