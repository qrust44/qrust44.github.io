/* Language switch. English is written into the pages; Czech comes from cs.js, loaded only when you pick it.
   Anything marked lang="cs" (like the Kvadro case study) is already Czech and stays as it is in both languages. */
(function () {
  const r = document.documentElement, CS = r.getAttribute("lang") === "cs";
  window.qrLang = CS ? "cs" : "en";
  window.qrT = s => (CS && window.QR_CS && QR_CS[s]) || s;
  // the site is in English now: a page written in Czech (lang="cs") is simply Czech, there's nothing to load
})();
