/* Language switch. English is written into the pages; Czech comes from cs.js, loaded only when you pick it.
   Anything marked lang="cs" (like the Kvadro case study) is already Czech and stays as it is in both languages. */
(function () {
  const r = document.documentElement, CS = r.getAttribute("lang") === "cs";
  window.qrLang = CS ? "cs" : "en";
  window.qrT = s => (CS && window.QR_CS && QR_CS[s]) || s;
  if (!CS) return;
  if (!window.QR_CS) document.write('<script src="cs.js"><\/script>');
})();
