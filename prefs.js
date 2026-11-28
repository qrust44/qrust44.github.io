/* The site is in English only (the Kvadro case study is Czech, written straight into its page).
   Forget any old language choice, and open closed fold-outs for printing, so nothing is missing on paper. */
(function () {
  try { localStorage.removeItem("qr:lang"); } catch (e) {}
  let opened = [];
  addEventListener("beforeprint", () => { opened = [...document.querySelectorAll("main details:not([open])")]; opened.forEach(d => d.open = true); });
  addEventListener("afterprint", () => { opened.forEach(d => d.open = false); opened = []; });
})();
