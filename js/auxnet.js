'use strict';
/* Home hero, full-bleed: mechanics and learning in one picture.
   · A re-entrant (auxetic) lattice fills the page. Every few seconds a wave of stretch spreads
     out through it; where the wave passes, the bow-tie cells open up: an auxetic material
     grows in both directions when stretched.
   · The lattice joints are neurons: the passing wave makes them fire, and signals hop along
     the bars from joint to joint like activity spreading through a network.
   Cursor: the cells under it open up and nearby neurons fire. Click or tap: a wave from there. */
Lab.demo('auxnet', (root) => {
  const canvas = root.querySelector('canvas');
  const S = Lab.setup(canvas, { maxDpr: 1.5 });
  const { teal, ink } = Lab.COLORS;
  const TAU = Math.PI * 2, DEG = Math.PI / 180;
  const Hc = 1, Lr = 0.62, TH0 = -30 * DEG, DTH = 36 * DEG; // rib height, inclined-wall length, rest angle, opening
  const EVERY = 3.4; // seconds between waves

  /* ── lattice ── */
  let narrow = false, sc = 1, N = 0, bx, by, alt, px, py, sv, act, edges = [], nbr = [];
  function layout() {
    const { w, h } = S;
    narrow = w < 760;
    const CELL = narrow ? 30 : 40;
    sc = CELL / (Lr * Math.cos(TH0));
    const dx = CELL, pitch = Hc * sc + Lr * Math.sin(TH0) * sc;
    const COLS = Math.ceil(w / dx) + 3, ROWS = Math.ceil(h / pitch) + 3;
    const ox = (w - (COLS - 1) * dx) / 2, oy = (h - (ROWS - 1) * pitch) / 2;
    N = COLS * ROWS;
    bx = new Float32Array(N); by = new Float32Array(N); alt = new Uint8Array(N);
    px = new Float32Array(N); py = new Float32Array(N); sv = new Float32Array(N); act = new Float32Array(N);
    edges = []; nbr = Array.from({ length: N }, () => []);
    const id = (k, j) => j * COLS + k;
    for (let j = 0; j < ROWS; j++) for (let k = 0; k < COLS; k++) {
      const i = id(k, j);
      bx[i] = ox + k * dx; by[i] = oy + j * pitch; alt[i] = (k + j) & 1;
      if (k + 1 < COLS) edges.push([i, id(k + 1, j), 0]);
      if (alt[i] && j + 1 < ROWS) edges.push([i, id(k, j + 1), 1]);
    }
    for (const [a, b] of edges) { nbr[a].push(b); nbr[b].push(a); }
    pulses.length = 0;
  }

  /* ── beats: rings of strain travelling out through the lattice ── */
  const beats = [];
  let lastBeat = -1;
  const C = () => (narrow ? 150 : 230), W = () => (narrow ? 70 : 110);
  function beatAt(x, y, t, amp = 1) { beats.push({ x, y, t0: t, amp }); if (beats.length > 6) beats.shift(); }

  /* ── neural signals hopping along the bars ── */
  const pulses = [];
  function fire(i, hops = 5) {
    if (pulses.length > 140 || !nbr[i] || !nbr[i].length) return;
    const b = nbr[i][Math.floor(Math.random() * nbr[i].length)];
    pulses.push({ a: i, b, u: 0, hops });
    act[i] = 1;
  }

  /* ── pointer ── */
  let lens = 0, mx = -1e4, my = -1e4;
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    beatAt(e.clientX - r.left, e.clientY - r.top, T, 1.1);
  });

  /* ── update ── */
  function update(t, dt) {
    // a new wave every few seconds, from a spot in the open space beside the text
    const idx = Math.floor(t / EVERY);
    if (idx > lastBeat) {
      lastBeat = idx;
      const x = S.w * (narrow ? 0.15 + Math.random() * 0.7 : 0.55 + Math.random() * 0.4);
      const y = S.h * (narrow ? 0.08 + Math.random() * 0.3 : 0.1 + Math.random() * 0.5);
      beatAt(x, y, t, 0.75 + Math.random() * 0.4);
    }
    for (let k = beats.length - 1; k >= 0; k--) if (Math.exp(-(t - beats[k].t0) * 0.26) < 0.03) beats.splice(k, 1);

    const r = canvas.getBoundingClientRect(), live = Lab.pointer.idle() < 3;
    if (live) { mx = Lab.pointer.x - r.left; my = Lab.pointer.y - r.top; }
    lens += ((live ? 1 : 0) - lens) * Math.min(1, dt * 3);
    const Rl = narrow ? 90 : 140, c = C(), w = W(), push = narrow ? 5 : 7;

    for (let i = 0; i < N; i++) {
      let s = 0, ux = 0, uy = 0;
      for (const B of beats) {
        const dx = bx[i] - B.x, dy = by[i] - B.y, d = Math.hypot(dx, dy) || 1;
        const age = t - B.t0, f = B.amp * Math.exp(-age * 0.26) * Math.exp(-(((d - c * age) / w) ** 2));
        s += f; ux += (dx / d) * f * push; uy += (dy / d) * f * push;
      }
      if (lens > 0.01) {
        const dx = bx[i] - mx, dy = by[i] - my, q = Math.exp(-(dx * dx + dy * dy) / (Rl * Rl)) * lens;
        s += q * 0.9; ux += dx * q * 0.12; uy += dy * q * 0.12;
      }
      s = Math.min(1, s);
      sv[i] += (s - sv[i]) * Math.min(1, dt * 10);
      const th = TH0 + sv[i] * DTH;
      px[i] = bx[i] + ux;
      py[i] = by[i] + uy + (alt[i] ? Lr * Math.sin(th) * sc : 0);
      act[i] *= Math.exp(-dt * 3);
    }

    // the passing wavefront and the cursor make neurons fire
    if (Math.random() < dt * 2.5) fire(Math.floor(Math.random() * N), 6); // background activity
    for (const B of beats) {
      const age = t - B.t0, a = Math.exp(-age * 0.26);
      if (a < 0.15) continue;
      for (let n = 0; n < 6; n++) {
        const i = Math.floor(Math.random() * N), d = Math.hypot(bx[i] - B.x, by[i] - B.y);
        if (Math.abs(d - C() * age) < W() * 0.5 && Math.random() < a) fire(i, 4 + Math.floor(Math.random() * 4));
      }
    }
    if (live && Math.random() < dt * 8) {
      let best = -1, bd = 1e9;
      for (let n = 0; n < 30; n++) { const i = Math.floor(Math.random() * N), d = Math.hypot(bx[i] - mx, by[i] - my); if (d < bd) { bd = d; best = i; } }
      if (best >= 0 && bd < (narrow ? 90 : 140)) fire(best, 6);
    }
    const sp = narrow ? 3.2 : 3.6;
    for (let k = pulses.length - 1; k >= 0; k--) {
      const p = pulses[k];
      p.u += dt * sp;
      if (p.u >= 1) {
        act[p.b] = 1;
        pulses.splice(k, 1);
        if (p.hops > 0) {
          const opts = nbr[p.b].filter((n) => n !== p.a);
          const b = opts[Math.floor(Math.random() * opts.length)];
          if (b !== undefined) pulses.push({ a: p.b, b, u: 0, hops: p.hops - 1 });
        }
      }
    }
  }

  /* ── draw ── */
  const NB = 6;
  function draw(t) {
    const { ctx, w, h } = S;
    ctx.clearRect(0, 0, w, h);
    const lut = Lab.lut('magma');

    // lattice: edges binned by strain so each bin is one path
    const paths = Array.from({ length: NB }, () => new Path2D());
    for (const [a, b] of edges) {
      const bin = Math.min(NB - 1, Math.floor(((sv[a] + sv[b]) / 2) * NB * 1.2));
      paths[bin].moveTo(px[a], py[a]); paths[bin].lineTo(px[b], py[b]);
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let k = 0; k < NB; k++) {
      if (k === 0) { ctx.strokeStyle = Lab.rgba(ink, 0.11); ctx.lineWidth = 1; }
      else {
        const ci = Math.round(95 + (150 * k) / (NB - 1)) * 3;
        ctx.strokeStyle = `rgba(${lut[ci]},${lut[ci + 1]},${lut[ci + 2]},${0.2 + 0.13 * k})`;
        ctx.lineWidth = 1 + 0.18 * k;
      }
      ctx.stroke(paths[k]);
    }

    // neurons that just fired
    for (let i = 0; i < N; i++) {
      const a = act[i];
      if (a < 0.06) continue;
      ctx.fillStyle = Lab.rgba(teal, 0.1 * a);
      ctx.beginPath(); ctx.arc(px[i], py[i], 9 * a + 2, 0, TAU); ctx.fill();
      ctx.fillStyle = Lab.rgba(teal, 0.85 * a);
      ctx.beginPath(); ctx.arc(px[i], py[i], 1.8, 0, TAU); ctx.fill();
    }
    // signals in flight, with a short tail
    ctx.lineWidth = 1.6; ctx.strokeStyle = Lab.rgba(teal, 0.75); ctx.fillStyle = Lab.rgba(ink, 0.95);
    ctx.beginPath();
    for (const p of pulses) {
      const u0 = Math.max(0, p.u - 0.45), ax = px[p.a], ay = py[p.a], dx = px[p.b] - ax, dy = py[p.b] - ay;
      ctx.moveTo(ax + dx * u0, ay + dy * u0); ctx.lineTo(ax + dx * p.u, ay + dy * p.u);
    }
    ctx.stroke();
    for (const p of pulses) {
      const x = px[p.a] + (px[p.b] - px[p.a]) * p.u, y = py[p.a] + (py[p.b] - py[p.a]) * p.u;
      ctx.beginPath(); ctx.arc(x, y, 1.5, 0, TAU); ctx.fill();
    }

    // wave origins: a soft ring where each wave leaves the monitor
    for (const B of beats) {
      const age = t - B.t0, a = Math.exp(-age * 2.5);
      if (a < 0.02) continue;
      const R = 10 + age * C();
      ctx.strokeStyle = Lab.rgba(teal, 0.4 * a); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(B.x, B.y, R, 0, TAU); ctx.stroke();
    }

    canvas.style.cursor = 'pointer';
  }

  let T = EVERY - 0.2;
  S.onresize = () => { layout(); update(T, 0.016); draw(T); };
  layout();
  for (let k = 0; k < 40; k++) { T += 1 / 30; update(T, 1 / 30); } // start with a wave already out
  draw(T);
  if (Lab.reduce) return;
  Lab.animate(root, (dt) => { T += dt; update(T, dt); draw(T); });
});
