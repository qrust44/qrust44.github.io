/* The colours of the house style (hrot_formatovani.md), for both papers.
   Black paper is the default, the look of the site. White paper (PAPER=white) is for printing:
   the same layout, dark text, and every section colour taken down to a deeper shade, so it still reads on white. */
const fs = require("fs"), path = require("path");
const white = process.env.PAPER === "white";
// the site's section colours, and the deeper shade of each one for white paper
const DEEPER = { F0C848: "9A6F00", "7FE0A8": "1E8550", "7CC4E8": "1D6FA5", EC685A: "C0392B", E67AA9: "B3386F", B49CF0: "6A4CC4", A9BBA0: "55704C" };
const C = hex => (white ? DEEPER[hex] || hex : hex);
const S = white
  ? { PAGE: "FFFFFF", DARK: "EFEFEF", SOFT: "F7F7F7", INK: "141414", GREY: "4D4D4D", MUTED: "666666", EDGE: "BDBDBD", DOT: "BDBDBD", RULE: "D6D6D6", LINK: "1D5FA8", LIGHT: "1F1F1F" }
  : { PAGE: "000000", DARK: "121212", SOFT: "0D0D0D", INK: "F2F2F2", GREY: "A6A6A6", MUTED: "8C8C8C", EDGE: "3D3D3D", DOT: "3D3D3D", RULE: "262626", LINK: "7CC4E8", LIGHT: "E6E6E6" };
Object.assign(S, {
  white, C,
  YEL: C("F0C848"), GREEN: C("7FE0A8"), RED: C("EC685A"), VIOLET: C("B49CF0"),
  CHIP: "F0C848",   // the yellow "OVĚŘ" chip keeps its bright fill and black letters on both papers
  SUFFIX: white ? "-bily" : "",
  ICONS: white ? "icons-white" : "icons",
  // the star: near-white on black paper, near-black on white paper
  STAR: path.join(__dirname, "manual/art", white ? "star-dark.png" : "star.png"),
});
module.exports = S;
