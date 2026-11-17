/* A ball of yarn somebody (a cat) pulled through the page: a faint pixel thread winds down the
   right-hand side behind the text and ends in the ball at the bottom. Each page has its own thread,
   and it is the same on every visit. Nothing here moves. */
(function () {
  if (window.QR_CATS === false) return;
  const main = document.querySelector("main"); if (!main || matchMedia("print").matches) return;
  const NS = "http://www.w3.org/2000/svg";
  const box = document.createElement("div"); box.className = "yarn"; box.setAttribute("aria-hidden", "true");
  const svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
  svg.setAttribute("shape-rendering", "crispEdges"); svg.appendChild(path); box.appendChild(svg);
  const ball = document.createElement("canvas"); ball.className = "yarn-ball"; ball.width = 15; ball.height = 15; box.appendChild(ball);
  main.prepend(box);

  /* a seed from the page's name, so every page gets its own thread */
  const name = (location.pathname.split("/").pop() || "index.html");
  let seed = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7) || 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const P = Array.from({ length: 3 }, (_, i) => ({ a: [44, 20, 8][i] * (.7 + rnd() * .6), l: [520, 230, 90][i] * (.7 + rnd() * .6), f: rnd() * 6.28 }));
  const flip = rnd() < .5;

  /* the ball: 15 × 15 pixels, wound in diagonal stripes, with a loose end */
  const g = ball.getContext("2d"), tint = (getComputedStyle(document.body).getPropertyValue("--tint-rgb") || "241, 239, 232").trim();
  for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) {
    const dx = x - 7, dy = y - 7; if (dx * dx + dy * dy > 49) continue;
    const stripe = ((flip ? x - y : x + y) + 30) % 4 === 0, rim = dx * dx + dy * dy > 36;
    g.fillStyle = stripe || rim ? `rgba(${tint}, .5)` : `rgb(${tint})`;
    g.fillRect(x, y, 1, 1);
  }

  const S = 4; /* thread pixels snap to a 4 px grid, so it reads as pixel art */
  function draw() {
    const w = main.clientWidth, h = main.scrollHeight;
    if (w < 900) { box.hidden = true; return; } box.hidden = false;
    const cx = w - 120, end = h - 40, art = main.querySelector(".hero-bg");
    /* on the home page the thread starts under the big picture at the top */
    const from = art ? Math.round((art.getBoundingClientRect().bottom - main.getBoundingClientRect().top) / S) * S : 0;
    /* the thread goes under boxes, cards and pictures: where one of them is, it isn't drawn */
    const mr = main.getBoundingClientRect(), band = [cx - 100, cx + 100], boxes = [];
    for (const el of main.querySelectorAll(".content *, .hero *")) {
      if (el === box || box.contains(el)) continue;
      const r = el.getBoundingClientRect(); if (r.width < 24 || r.height < 12) continue;
      const L = r.left - mr.left, T = r.top - mr.top;
      if (L + r.width < band[0] || L > band[1]) continue;
      const cs = getComputedStyle(el), media = /^(IMG|SVG|CANVAS|PICTURE|VIDEO|BUTTON|INPUT|TEXTAREA|SELECT)$/i.test(el.tagName);
      const bg = cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent";
      const border = parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0 || parseFloat(cs.borderRightWidth) > 0;
      if (media || bg || border || cs.backgroundImage !== "none") boxes.push([L - 6, T - 6, L + r.width + 6, T + r.height + 6]);
    }
    const under = (x, y) => boxes.some(b => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]);
    let d = "", px = null, py = null, pen = false;
    for (let y = from; y <= end; y += S) {
      let x = cx; for (const p of P) x += p.a * Math.sin(y / p.l + p.f);
      x = Math.round(x / S) * S;
      const hid = under(x, y) || (px !== null && under(px, y));
      if (!hid) { if (!pen || px === null) d += `M${x} ${y}`; else { if (x !== px) d += `H${x}`; d += `V${y}`; } }
      pen = !hid; px = x; py = y;
    }
    svg.setAttribute("width", w); svg.setAttribute("height", h); svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    path.setAttribute("d", d);
    ball.style.left = (px - 15) + "px"; ball.style.top = (py - 4) + "px";
  }
  draw();
  let t; const again = () => { clearTimeout(t); t = setTimeout(draw, 200); };
  addEventListener("resize", again);
  if (window.ResizeObserver) new ResizeObserver(again).observe(main);
})();
