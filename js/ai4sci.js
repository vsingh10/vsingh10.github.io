'use strict';
/* Home hero: an animated AI-for-Science illustration (line art, no simulation).
   Layers, back to front: a few faint stars · a layered neural network whose connections feed
   a turning "science globe" · noisy measurements with a smooth learned curve through them · an auxetic
   (re-entrant) lattice that stretches when the cursor comes near and, being auxetic, gets wider
   as it is pulled. Every layer drifts with the cursor at its own depth, for parallax. */
Lab.demo('ai4sci', (root) => {
  const canvas = root.querySelector('canvas');
  const S = Lab.setup(canvas, { maxDpr: 2 });
  const { amber, teal, ink } = Lab.COLORS;
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ── layout (recomputed on resize) ── */
  let L = {};
  function layout() {
    const { w, h } = S, narrow = w < 760;
    const R = narrow ? Math.min(w * 0.2, h * 0.13) : Math.min(h * 0.2, w * 0.12);
    L = {
      narrow, R,
      cx: narrow ? w * 0.62 : w * 0.7,
      cy: narrow ? h * 0.25 : h * 0.37,
    };
  }

  /* ── a sparse star field ── */
  let stars = [];
  function makeStars() {
    stars = Array.from({ length: Math.round((S.w * S.h) / 30000) }, () => ({ x: rnd(0, S.w), y: rnd(0, S.h), r: rnd(0.4, 1.1), tw: rnd(0, TAU) }));
  }

  /* ── neural network feeding the globe ── */
  const NET = [3, 5, 5, 3];
  const pulses = [];

  /* ── noisy measurements and a smooth fit ── */
  let samples = [];
  function makeSamples() { samples = Array.from({ length: 16 }, (_, i) => ({ u: (i + 0.5) / 16, n: rnd(-1, 1) })); }
  const signal = (u, t) => Math.sin(u * 9 + t * 0.6) * 0.6 + Math.sin(u * 3.3 - t * 0.35) * 0.4;

  /* ── auxetic lattice: kinematics of a re-entrant honeycomb ──
       cell height ∝ h + l·sinθ, cell width ∝ l·cosθ, θ < 0; stretching opens θ, so both grow */
  const AUX = { s: 0, lens: 0, mx: -1e4, my: -1e4, COLS: 6, ROWS: 4 };
  const auxCentre = () => (L.narrow ? [S.w * 0.8, S.h * 0.4] : [S.w * 0.87, S.h * 0.15]);
  const auxScale = () => L.R * (L.narrow ? 0.2 : 0.2);
  function auxGeom(st) {
    const DEG = Math.PI / 180, th = -36 * DEG + st * 32 * DEG, l = 1, hh = 1.45;
    const dx = l * Math.cos(th), dy = l * Math.sin(th), pitch = hh + dy;
    return { dx, dy, pitch, w: AUX.COLS * dx, h: AUX.ROWS * pitch };
  }
  function updateAux(dt, t) {
    const [cx, cy] = auxCentre(), r = canvas.getBoundingClientRect();
    const mx = Lab.pointer.x - r.left, my = Lab.pointer.y - r.top;
    const live = Lab.pointer.idle() < 4 && mx > 0 && my > 0 && mx < S.w && my < S.h;
    const reach = auxScale() * 7;
    const near = live ? Lab.clamp(1 - Math.hypot(mx - cx, my - cy) / reach, 0, 1) : 0;
    const target = Math.max(0.12 + 0.12 * Math.sin(t * 0.7), Math.pow(near, 0.7));
    AUX.s += (target - AUX.s) * Math.min(1, dt * 3);
    AUX.lens += ((near > 0 ? 1 : 0) - AUX.lens) * Math.min(1, dt * 4);
    if (live) { AUX.mx = mx; AUX.my = my; }
  }
  function drawAux(ctx) {
    const [ox, oy] = off(0.6), [cx0, cy0] = auxCentre(), sc = auxScale();
    const cx = cx0 + ox, cy = cy0 + oy;
    const g = auxGeom(AUX.s), g0 = auxGeom(0);
    const R2 = (sc * 3) ** 2, mx = AUX.mx + ox, my = AUX.my + oy;
    const node = (k, j) => {
      let x = cx + (k - AUX.COLS / 2) * g.dx * sc;
      let y = cy + (j - AUX.ROWS / 2) * g.pitch * sc + ((k + j) % 2) * g.dy * sc;
      const ex = x - mx, ey = y - my, f = AUX.lens * 0.35 * Math.exp(-(ex * ex + ey * ey) / R2);
      return [x + ex * f, y + ey * f, f];
    };
    // rest-shape outline, so the sideways growth is visible
    ctx.setLineDash([4, 5]); ctx.strokeStyle = Lab.rgba(ink, 0.32); ctx.lineWidth = 1;
    ctx.strokeRect(cx - (g0.w * sc) / 2, cy - (g0.h * sc) / 2 + (g0.dy * sc) / 2, g0.w * sc, g0.h * sc);
    ctx.setLineDash([]);
    const magma = Lab.lut('magma'), ci = Math.round(110 + 130 * AUX.s) * 3;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(${magma[ci]},${magma[ci + 1]},${magma[ci + 2]},0.85)`; ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let j = 0; j <= AUX.ROWS; j++) for (let k = 0; k <= AUX.COLS; k++) {
      const [x, y] = node(k, j);
      k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = Lab.rgba(teal, 0.75);
    ctx.beginPath();
    for (let j = 0; j < AUX.ROWS; j++) for (let k = 0; k <= AUX.COLS; k++) if ((k + j) % 2 === 1) {
      const a = node(k, j), b = node(k, j + 1); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    }
    ctx.stroke();
    for (let j = 0; j <= AUX.ROWS; j++) for (let k = 0; k <= AUX.COLS; k++) {
      const [x, y, f] = node(k, j);
      ctx.fillStyle = Lab.rgba(ink, 0.6 + f); ctx.beginPath(); ctx.arc(x, y, 2.3 + f * 3, 0, TAU); ctx.fill();
    }
    // pull arrows top and bottom, scaled with the stretch
    if (AUX.s > 0.05) {
      const top = cy - (g.h * sc) / 2 - 6, bot = cy + (g.h * sc) / 2 + (g.dy * sc) + 6, len = 6 + 16 * AUX.s;
      ctx.strokeStyle = Lab.rgba(amber, 0.25 + 0.6 * AUX.s); ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 1.3;
      for (const fx of [-0.3, 0, 0.3]) for (const [y0, dir] of [[top, -1], [bot, 1]]) {
        const x = cx + fx * g.w * sc;
        ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + dir * len); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y0 + dir * (len + 5)); ctx.lineTo(x - 3.5, y0 + dir * len); ctx.lineTo(x + 3.5, y0 + dir * len); ctx.fill();
      }
    }
  }

  /* ── parallax ── */
  let px = 0, py = 0;
  const off = (d) => [px * d * 26, py * d * 18];

  function glowDot(ctx, x, y, r, col, a = 1) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 5);
    g.addColorStop(0, Lab.rgba(col, 0.5 * a)); g.addColorStop(1, Lab.rgba(col, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 5, 0, TAU); ctx.fill();
    ctx.fillStyle = Lab.rgba(col, a); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }

  function drawStars(ctx, t) {
    const [ox, oy] = off(0.25);
    for (const s of stars) {
      ctx.fillStyle = Lab.rgba(ink, 0.1 + 0.15 * (0.5 + 0.5 * Math.sin(t * 0.8 + s.tw)));
      ctx.beginPath(); ctx.arc(s.x + ox, s.y + oy, s.r, 0, TAU); ctx.fill();
    }
  }

  function drawGlobe(ctx, t) {
    const [ox, oy] = off(0.45), R = L.R, cx = L.cx + ox, cy = L.cy + oy;
    const tilt = 0.38, spin = t * 0.18;
    // body
    const g = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R * 1.05);
    g.addColorStop(0, 'rgba(40,36,48,1)'); g.addColorStop(1, 'rgba(14,15,20,1)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
    const halo = ctx.createRadialGradient(cx, cy, R * 0.95, cx, cy, R * 1.5);
    halo.addColorStop(0, Lab.rgba(amber, 0.18)); halo.addColorStop(1, Lab.rgba(amber, 0));
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, R * 1.5, 0, TAU); ctx.fill();

    // graticule on a tilted, spinning sphere (front half only)
    const P = (lat, lon) => {
      const x = Math.cos(lat) * Math.cos(lon + spin), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon + spin);
      const y2 = y * Math.cos(tilt) - z * Math.sin(tilt), z2 = y * Math.sin(tilt) + z * Math.cos(tilt);
      return [cx + x * R, cy - y2 * R, z2];
    };
    ctx.lineWidth = 1;
    const line = (fn, n, col) => {
      let prev = null;
      for (let k = 0; k <= n; k++) {
        const q = fn(k / n);
        if (prev && q[2] > 0 && prev[2] > 0) {
          ctx.strokeStyle = Lab.rgba(col, 0.08 + 0.3 * q[2]);
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
        }
        prev = q;
      }
    };
    for (let k = -2; k <= 2; k++) line((u) => P((k * Math.PI) / 6, u * TAU), 80, teal);
    for (let k = 0; k < 8; k++) line((u) => P(-Math.PI / 2 + u * Math.PI, (k * TAU) / 8), 50, teal);
    // a few "measurement sites" on the surface
    for (let k = 0; k < 7; k++) {
      const q = P(Math.sin(k * 2.3) * 1.1, k * 0.9);
      if (q[2] > 0.1) glowDot(ctx, q[0], q[1], 1.6, amber, 0.4 + 0.6 * q[2]);
    }
    ctx.strokeStyle = Lab.rgba(amber, 0.45); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
    return [cx, cy];
  }

  function netNodes() {
    const [ox, oy] = off(0.35), R = L.R;
    const x0 = L.cx - R * (L.narrow ? 2.6 : 3.6) + ox, x1 = L.cx - R * 1.3 + ox;
    return NET.map((n, l) => Array.from({ length: n }, (_, i) => {
      const x = x0 + ((x1 - x0) * l) / (NET.length - 1);
      const spread = R * (0.55 + (L.narrow ? 0.32 : 0.24) * n);
      return [x, L.cy + oy + (n === 1 ? 0 : (i / (n - 1) - 0.5) * spread)];
    }));
  }

  function drawNet(ctx, t, globe) {
    const nodes = netNodes(), R = L.R;
    const curve = (a, b) => { const mx = (a[0] + b[0]) / 2; ctx.moveTo(a[0], a[1]); ctx.bezierCurveTo(mx, a[1], mx, b[1], b[0], b[1]); };
    ctx.lineWidth = 1;
    ctx.strokeStyle = Lab.rgba(ink, 0.09);
    ctx.beginPath();
    for (let l = 0; l < nodes.length - 1; l++) for (const a of nodes[l]) for (const b of nodes[l + 1]) curve(a, b);
    ctx.stroke();
    // output layer → the globe's left limb
    const last = nodes[nodes.length - 1];
    const targets = last.map((_, i) => { const a = Math.PI + (i - (last.length - 1) / 2) * 0.42; return [globe[0] + Math.cos(a) * R, globe[1] + Math.sin(a) * R]; });
    ctx.strokeStyle = Lab.rgba(amber, 0.28);
    ctx.beginPath(); last.forEach((a, i) => curve(a, targets[i])); ctx.stroke();

    // a few slow pulses running left → right
    if (pulses.length < 9 && Math.random() < 0.04) {
      const l = Math.floor(Math.random() * (nodes.length));
      pulses.push({ l, i: Math.floor(Math.random() * nodes[l].length), j: Math.floor(Math.random() * (l + 1 < nodes.length ? nodes[l + 1].length : last.length)), u: 0 });
    }
    for (let k = pulses.length - 1; k >= 0; k--) {
      const p = pulses[k];
      p.u += 0.006;
      if (p.u >= 1) { pulses.splice(k, 1); continue; }
      const a = nodes[p.l][p.i], b = p.l + 1 < nodes.length ? nodes[p.l + 1][p.j] : targets[p.i];
      if (!a || !b) { pulses.splice(k, 1); continue; }
      const u = p.u, v = 1 - u, mx = (a[0] + b[0]) / 2;
      const x = v * v * v * a[0] + 3 * v * v * u * mx + 3 * v * u * u * mx + u * u * u * b[0];
      const y = v * v * v * a[1] + 3 * v * v * u * a[1] + 3 * v * u * u * b[1] + u * u * u * b[1];
      glowDot(ctx, x, y, 1.5, amber, Math.sin(Math.PI * u) * 0.9);
    }
    // neurons
    nodes.forEach((col, l) => col.forEach(([x, y], i) => {
      const a = 0.5 + 0.5 * Math.sin(t * 0.9 + l * 1.3 + i * 0.7);
      ctx.fillStyle = Lab.rgba(Lab.COLORS.bg); ctx.strokeStyle = Lab.rgba(l === 0 ? teal : amber, 0.35 + 0.45 * a); ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(x, y, 4.5, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = Lab.rgba(l === 0 ? teal : amber, 0.25 + 0.6 * a);
      ctx.beginPath(); ctx.arc(x, y, 2, 0, TAU); ctx.fill();
    }));
  }

  function drawFit(ctx, t) {
    const [ox, oy] = off(0.8), { w, h } = S;
    const x0 = L.narrow ? w * 0.08 : Math.max(w * 0.58, L.cx - L.R * 1.6), x1 = L.narrow ? w * 0.6 : Math.min(w * 0.97, L.cx + L.R * 2.6);
    const yc = L.narrow ? h * 0.43 : L.cy + L.R * 2.25, amp = L.R * 0.38;
    const X = (u) => x0 + ox + u * (x1 - x0), Y = (v) => yc + oy - v * amp;
    // learned curve with a soft uncertainty band
    ctx.fillStyle = Lab.rgba(teal, 0.06);
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) { const u = i / 120; ctx.lineTo(X(u), Y(signal(u, t) + 0.25)); }
    for (let i = 120; i >= 0; i--) { const u = i / 120; ctx.lineTo(X(u), Y(signal(u, t) - 0.25)); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = Lab.rgba(teal, 0.6); ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) { const u = i / 120; i ? ctx.lineTo(X(u), Y(signal(u, t))) : ctx.moveTo(X(u), Y(signal(u, t))); }
    ctx.stroke();
    for (const s of samples) glowDot(ctx, X(s.u), Y(signal(s.u, t) + s.n * 0.22), 1.8, amber, 0.75);
  }

  function draw(t) {
    const { ctx, w, h } = S;
    ctx.clearRect(0, 0, w, h);
    drawStars(ctx, t);
    const globe = drawGlobe(ctx, t);
    drawNet(ctx, t, globe);
    drawFit(ctx, t);
    drawAux(ctx);
  }

  function rebuild() { layout(); makeStars(); makeSamples(); }
  S.onresize = () => { rebuild(); draw(T); };
  rebuild();

  let T = 8;
  draw(T);
  if (Lab.reduce) return;
  Lab.animate(root, (dt) => {
    T += dt;
    updateAux(dt, T);
    const tx = Lab.pointer.idle() < 4 ? (Lab.pointer.x / innerWidth - 0.5) * 2 : 0;
    const ty = Lab.pointer.idle() < 4 ? (Lab.pointer.y / innerHeight - 0.5) * 2 : 0;
    px += (tx - px) * Math.min(1, dt * 2.5); py += (ty - py) * Math.min(1, dt * 2.5);
    draw(T);
  });
});
