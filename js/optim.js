'use strict';
/* Experience: Fig. 3 as a backdrop: a swarm of optimisers (SGD, Momentum, RMSProp, Adam) pours
   down Himmelblau's function, f(x,y) = (x²+y−11)² + (x+y²−7)², leaving fading trails as they
   settle into its four minima. Moving the cursor releases new particles where it points. */
Lab.demo('optim', (root) => {
  const S = Lab.setup(root.querySelector('canvas'), { maxDpr: 1.5 });
  const { amber, teal, coral, ink } = Lab.COLORS;

  const f = (x, y) => (x * x + y - 11) ** 2 + (x + y * y - 7) ** 2;
  const grad = (x, y) => { const a = x * x + y - 11, b = x + y * y - 7; return [4 * x * a + 2 * b, 2 * a + 4 * y * b]; };

  const OPTS = [
    { color: ink, make: () => ({}), step(p, g, s) { p[0] -= 0.004 * g[0]; p[1] -= 0.004 * g[1]; } },
    { color: amber, make: () => ({ v: [0, 0] }), step(p, g, s) { for (let i = 0; i < 2; i++) { s.v[i] = 0.92 * s.v[i] + g[i]; p[i] -= 0.0012 * s.v[i]; } } },
    { color: teal, make: () => ({ r: [0, 0] }), step(p, g, s) { for (let i = 0; i < 2; i++) { s.r[i] = 0.9 * s.r[i] + 0.1 * g[i] * g[i]; p[i] -= (0.02 * g[i]) / (Math.sqrt(s.r[i]) + 1e-8); } } },
    {
      color: coral, make: () => ({ m: [0, 0], v: [0, 0], t: 0 }),
      step(p, g, s) {
        s.t++;
        for (let i = 0; i < 2; i++) {
          s.m[i] = 0.9 * s.m[i] + 0.1 * g[i]; s.v[i] = 0.999 * s.v[i] + 0.001 * g[i] * g[i];
          p[i] -= (0.04 * s.m[i] / (1 - 0.9 ** s.t)) / (Math.sqrt(s.v[i] / (1 - 0.999 ** s.t)) + 1e-8);
        }
      },
    },
  ];

  // view: the four minima sit comfortably inside the screen, the landscape continues past the edges
  const view = () => { const sc = Math.min(S.w / 11.5, S.h / 10.5); return { sc, cx: S.w / 2, cy: S.h / 2 }; };
  const toPx = (x, y) => { const { sc, cx, cy } = view(); return [cx + x * sc, cy - y * sc]; };
  const toWorld = (px, py) => { const { sc, cx, cy } = view(); return [(px - cx) / sc, (cy - py) / sc]; };

  let land = null, trails = null, tctx = null;
  function bake() {
    const W = Math.max(2, Math.round(S.w / 2)), H = Math.max(2, Math.round(S.h / 2));
    land = document.createElement('canvas'); land.width = W; land.height = H;
    const c = land.getContext('2d'), im = c.createImageData(W, H), lut = Lab.lut('viridis');
    const bg = Lab.COLORS.bg;   // the landscape fades into the page colour, dark or light
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const [x, y] = toWorld(i * 2, j * 2);
      const v = Math.log(1 + f(x, y)) / 8, vc = Lab.clamp(v, 0, 1);
      const band = Math.exp(-((((((v * 16) % 1) - 0.5) / 0.07)) ** 2));
      const fade = Math.pow(1 - vc, 1.8);
      const a = 0.05 + 0.5 * fade + band * (0.1 + 0.55 * fade);
      const ci = Math.round(vc * 255) * 3, k = (j * W + i) * 4;
      for (let ch = 0; ch < 3; ch++) im.data[k + ch] = bg[ch] + (lut[ci + ch] - bg[ch]) * a;
      im.data[k + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    trails = document.createElement('canvas');
    trails.width = Math.round(S.w * S.dpr); trails.height = Math.round(S.h * S.dpr);
    tctx = trails.getContext('2d'); tctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    tctx.lineCap = 'round';
  }

  const MAX = 110;
  const parts = [];
  function spawn(x, y) {
    const o = OPTS[Math.floor(Math.random() * OPTS.length)];
    const pt = { o, s: o.make(), p: [x, y], age: 0, still: 0 };
    if (parts.length >= MAX) parts.shift();
    parts.push(pt);
  }
  const randomStart = () => { const r = 1.5 + Math.random() * 4.5, a = Math.random() * Math.PI * 2; spawn(r * Math.cos(a), r * Math.sin(a)); };
  for (let i = 0; i < 70; i++) randomStart();

  function stepAll() {
    for (let i = parts.length - 1; i >= 0; i--) {
      const r = parts[i], before = [r.p[0], r.p[1]];
      r.o.step(r.p, grad(r.p[0], r.p[1]), r.s);
      // keep steps short so trails stay smooth (and SGD cannot fly off-screen)
      let dx = r.p[0] - before[0], dy = r.p[1] - before[1];
      const d = Math.hypot(dx, dy);
      if (!isFinite(d)) { parts.splice(i, 1); continue; }
      if (d > 0.18) { dx *= 0.18 / d; dy *= 0.18 / d; r.p[0] = before[0] + dx; r.p[1] = before[1] + dy; }
      r.age++;
      r.still = d < 2e-4 ? r.still + 1 : 0;
      if (tctx) {
        const [x1, y1] = toPx(before[0], before[1]), [x2, y2] = toPx(r.p[0], r.p[1]);
        tctx.strokeStyle = Lab.rgba(r.o.color, 0.9); tctx.lineWidth = 1.8;
        tctx.beginPath(); tctx.moveTo(x1, y1); tctx.lineTo(x2, y2); tctx.stroke();
      }
      if (r.still > 90 || r.age > 1400) { parts.splice(i, 1); randomStart(); }
    }
  }

  let spawnClock = 0;
  function draw() {
    const { ctx, w, h } = S;
    ctx.drawImage(land, 0, 0, w, h);
    ctx.drawImage(trails, 0, 0, w, h);
    for (const r of parts) {
      const [px, py] = toPx(r.p[0], r.p[1]);
      ctx.fillStyle = Lab.rgba(r.o.color, 0.95);
      ctx.beginPath(); ctx.arc(px, py, 2.8, 0, Math.PI * 2); ctx.fill();
    }
  }

  S.onresize = () => { bake(); };
  document.addEventListener('lab:theme', bake);
  bake();
  Lab.scene(root, (dt, t, skipDraw) => {
    if (!land) bake();
    // fade old trails towards transparent
    tctx.save(); tctx.setTransform(1, 0, 0, 1, 0, 0);
    tctx.globalCompositeOperation = 'destination-out';
    tctx.fillStyle = 'rgba(0,0,0,0.035)'; tctx.fillRect(0, 0, trails.width, trails.height);
    tctx.restore();
    for (let k = 0; k < 2; k++) stepAll();
    spawnClock += dt;
    if (Lab.pointer.idle() < 0.25 && spawnClock > 0.05) {
      spawnClock = 0;
      const [x, y] = toWorld(Lab.pointer.x + (Math.random() - 0.5) * 30, Lab.pointer.y + (Math.random() - 0.5) * 30);
      spawn(x, y);
    }
    if (!skipDraw) draw();
  }, { warm: 400 });
});
