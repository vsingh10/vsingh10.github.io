'use strict';
/* About: Fig. 1 as a backdrop: a deep feed-forward network (6 → 10 → 14 → 14 → 10 → 4, tanh)
   spread across the page. Every frame it runs a real forward pass:
     a⁽ˡ⁾ = tanh(W⁽ˡ⁾ a⁽ˡ⁻¹⁾ + b⁽ˡ⁾)
   Neurons glow with |a| (amber positive, teal negative), each connection is drawn with the
   strength of its contribution w·a, and pulses ride the strongest edges forward (signal) and,
   now and then, backward (gradient). The input vector is built from the cursor position, so
   moving the mouse re-routes the activity through the whole network. */
Lab.demo('nn', (root) => {
  const S = Lab.setup(root.querySelector('canvas'), { maxDpr: 1.5 });
  const { amber, teal, ink } = Lab.COLORS;
  const SIZES = [6, 10, 14, 14, 10, 4];
  const L = SIZES.length;

  // weights W[l][i][j]: from neuron j in layer l to neuron i in layer l+1
  const W = [], B = [];
  for (let l = 0; l < L - 1; l++) {
    W.push(Array.from({ length: SIZES[l + 1] }, () => Float64Array.from({ length: SIZES[l] }, () => Lab.randn() * 1.6 / Math.sqrt(SIZES[l]))));
    B.push(Float64Array.from({ length: SIZES[l + 1] }, () => Lab.randn() * 0.2));
  }
  const A = SIZES.map((n) => new Float64Array(n)); // activations (smoothed for display)

  let inX = 0.5, inY = 0.5;
  function forward(t) {
    const x = inX * 2 - 1, y = inY * 2 - 1;
    const input = [x, y, Math.sin(3 * x + t * 0.7), Math.cos(3 * y - t * 0.5), x * y * 2, Math.sin(t * 0.9 + x - y)];
    for (let j = 0; j < SIZES[0]; j++) A[0][j] += (input[j] - A[0][j]) * 0.05;
    for (let l = 0; l < L - 1; l++) {
      for (let i = 0; i < SIZES[l + 1]; i++) {
        let s = B[l][i];
        for (let j = 0; j < SIZES[l]; j++) s += W[l][i][j] * A[l][j];
        A[l + 1][i] += (Math.tanh(s) - A[l + 1][i]) * 0.05;
      }
    }
  }

  // neuron positions: columns across the full width, a slow breathing wave down each column
  function pos(l, i, t) {
    const { w, h } = S, n = SIZES[l];
    const x = w * (0.07 + (0.86 * l) / (L - 1));
    const span = h * Math.min(0.82, 0.07 * n + 0.12);
    const y = h / 2 + (n === 1 ? 0 : (i / (n - 1) - 0.5) * span) + Math.sin(t * 0.25 + l * 0.9 + i * 0.35) * 4;
    return [x, y];
  }

  const pulses = [];
  function spawnPulses() {
    for (let l = 0; l < L - 1; l++) for (let i = 0; i < SIZES[l + 1]; i++) for (let j = 0; j < SIZES[l]; j++) {
      const c = Math.abs(W[l][i][j] * A[l][j]);
      if (Math.random() < c * 0.0025 && pulses.length < 40) {
        const back = false;
        pulses.push({ l, i, j, u: 0, back, speed: 0.25 + Math.random() * 0.2, sign: Math.sign(W[l][i][j] * A[l][j]) });
      }
    }
  }

  function draw(t) {
    const { ctx, w, h } = S;
    ctx.clearRect(0, 0, w, h);
    const P = SIZES.map((n, l) => Array.from({ length: n }, (_, i) => pos(l, i, t)));

    // connections
    ctx.lineWidth = 1;
    for (let l = 0; l < L - 1; l++) for (let i = 0; i < SIZES[l + 1]; i++) for (let j = 0; j < SIZES[l]; j++) {
      const c = W[l][i][j] * A[l][j], m = Math.min(1, Math.abs(c));
      ctx.strokeStyle = Lab.rgba(c >= 0 ? amber : teal, 0.03 + 0.22 * m * m);
      ctx.lineWidth = 0.6 + 1 * m;
      const [x1, y1] = P[l][j], [x2, y2] = P[l + 1][i];
      ctx.beginPath(); ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(x1 + (x2 - x1) * 0.5, y1, x1 + (x2 - x1) * 0.5, y2, x2, y2);
      ctx.stroke();
    }

    // a few faint pulses travelling along the edges (same bezier as above)
    for (const p of pulses) {
      const [x1, y1] = P[p.l][p.j], [x2, y2] = P[p.l + 1][p.i];
      const u = p.back ? 1 - p.u : p.u, v = 1 - u, mx = x1 + (x2 - x1) * 0.5;
      const x = v * v * v * x1 + 3 * v * v * u * mx + 3 * v * u * u * mx + u * u * u * x2;
      const y = v * v * v * y1 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y2;
      const col = p.back ? ink : p.sign >= 0 ? amber : teal;
      // fade in and out along the edge so pulses never pop
      ctx.fillStyle = Lab.rgba(col, 0.45 * Math.sin(Math.PI * p.u));
      ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;

    // neurons
    for (let l = 0; l < L; l++) for (let i = 0; i < SIZES[l]; i++) {
      const [x, y] = P[l][i], a = A[l][i], m = Math.min(1, Math.abs(a));
      const col = a >= 0 ? amber : teal;
      const r = 3 + 3 * m;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
      g.addColorStop(0, Lab.rgba(col, 0.18 * m)); g.addColorStop(1, Lab.rgba(col, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = Lab.rgba(Lab.COLORS.bg); ctx.strokeStyle = Lab.rgba(col, 0.3 + 0.4 * m); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = Lab.rgba(col, 0.2 + 0.5 * m);
      ctx.beginPath(); ctx.arc(x, y, r * 0.5 * m, 0, Math.PI * 2); ctx.fill();
    }
  }

  Lab.scene(root, (dt, t, skipDraw) => {
    // input: the cursor when it is moving, otherwise a slow Lissajous wander
    const live = Lab.pointer.idle() < 3;
    const tx = live ? Lab.pointer.x / S.w : 0.5 + 0.4 * Math.sin(t * 0.13);
    const ty = live ? Lab.pointer.y / S.h : 0.5 + 0.4 * Math.sin(t * 0.17 + 1);
    inX += (tx - inX) * Math.min(1, dt * 1.2); inY += (ty - inY) * Math.min(1, dt * 1.2);
    forward(t);
    // weights drift very slowly so the network never settles into one pattern
    for (let l = 0; l < L - 1; l++) for (const row of W[l]) for (let j = 0; j < row.length; j++) row[j] += Math.sin(t * 0.05 + l * 7 + j * 3.1) * 0.0004;
    spawnPulses();
    for (let k = pulses.length - 1; k >= 0; k--) { pulses[k].u += dt * pulses[k].speed; if (pulses[k].u >= 1) pulses.splice(k, 1); }
    if (!skipDraw) draw(t);
  }, { warm: 120 });
});
