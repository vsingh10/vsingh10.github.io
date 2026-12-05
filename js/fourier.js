'use strict';
/* Education: Fig. 2 as a backdrop: a chain of Fourier epicycles draws a curve across the page.
   Every few seconds the spectrum morphs into the next shape (gear → rose → heart → trefoil),
   so the pen keeps tracing new figures. The whole drawing drifts towards the cursor;
   scrolling winds the phase forward. */
Lab.demo('fourier', (root) => {
  const S = Lab.setup(root.querySelector('canvas'), { maxDpr: 1.5 });
  const { amber, teal, ink } = Lab.COLORS;
  const N = 256, K = 140;
  const TAU = Math.PI * 2;

  const SHAPES = [
    (t) => { const r = 0.8 + 0.12 * Math.tanh(5 * Math.sin(14 * t)); return [r * Math.cos(t), r * Math.sin(t)]; }, // gear
    (t) => { const r = 0.55 + 0.4 * Math.cos(5 * t); return [r * Math.cos(t), r * Math.sin(t)]; }, // rose
    (t) => [0.055 * 16 * Math.sin(t) ** 3, 0.055 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + 0.1], // heart
    (t) => [0.45 * (Math.sin(t) + 2 * Math.sin(2 * t)), 0.45 * (Math.cos(t) - 2 * Math.cos(2 * t))], // trefoil
    (t) => { const r = 0.62 + 0.26 * Math.sign(Math.sin(3 * t)) * Math.abs(Math.sin(3 * t)) ** 0.3; return [r * Math.cos(t), r * Math.sin(t)]; }, // three-lobed cam
  ];

  // full spectrum c_n for n = -N/2 .. N/2-1, stored as [re, im] at index n + N/2
  function spectrum(f) {
    const z = Array.from({ length: N }, (_, k) => f((k / N) * TAU));
    const c = new Float64Array(2 * N);
    for (let n = -N / 2; n < N / 2; n++) {
      let re = 0, im = 0;
      for (let k = 0; k < N; k++) {
        const a = (-TAU * n * k) / N, ca = Math.cos(a), sa = Math.sin(a);
        re += z[k][0] * ca - z[k][1] * sa; im += z[k][0] * sa + z[k][1] * ca;
      }
      c[2 * (n + N / 2)] = re / N; c[2 * (n + N / 2) + 1] = im / N;
    }
    return c;
  }
  const SPECS = SHAPES.map(spectrum);

  let from = 0, to = 1, mix = 0, hold = 11, phase = 0, trail = [];
  const coeffs = new Float64Array(2 * N);
  let order = [];
  function blend() {
    const u = mix * mix * (3 - 2 * mix);
    for (let i = 0; i < 2 * N; i++) coeffs[i] = (1 - u) * SPECS[from][i] + u * SPECS[to][i];
    order = Array.from({ length: N }, (_, i) => i)
      .sort((a, b) => Math.hypot(coeffs[2 * b], coeffs[2 * b + 1]) - Math.hypot(coeffs[2 * a], coeffs[2 * a + 1]))
      .slice(0, K);
  }
  blend();

  function pen() {
    let x = 0, y = 0;
    for (const idx of order) {
      const n = idx - N / 2, re = coeffs[2 * idx], im = coeffs[2 * idx + 1], ang = n * phase + Math.atan2(im, re), amp = Math.hypot(re, im);
      x += amp * Math.cos(ang); y += amp * Math.sin(ang);
    }
    return [x, y];
  }

  let cx = 0, cy = 0, lastScroll = scrollY;
  function draw() {
    const { ctx, w, h } = S;
    ctx.clearRect(0, 0, w, h);
    const sc = Math.min(w, h) * 0.4;
    const ox = w / 2 + cx, oy = h / 2 + cy;

    let x = 0, y = 0;
    ctx.lineWidth = 1;
    for (let j = 0; j < order.length; j++) {
      const idx = order[j], n = idx - N / 2, re = coeffs[2 * idx], im = coeffs[2 * idx + 1];
      const amp = Math.hypot(re, im), ang = n * phase + Math.atan2(im, re);
      const px = x, py = y;
      x += amp * Math.cos(ang); y += amp * Math.sin(ang);
      if (amp * sc > 1.5 && j < 40) {
        ctx.strokeStyle = Lab.rgba(ink, j < 4 ? 0.22 : 0.1);
        ctx.beginPath(); ctx.arc(ox + px * sc, oy - py * sc, amp * sc, 0, TAU); ctx.stroke();
      }
      ctx.strokeStyle = Lab.rgba(teal, 0.7);
      ctx.beginPath(); ctx.moveTo(ox + px * sc, oy - py * sc); ctx.lineTo(ox + x * sc, oy - y * sc); ctx.stroke();
    }
    trail.push([x, y]);
    if (trail.length > 900) trail.shift();

    ctx.lineCap = 'round'; ctx.lineWidth = 3;
    ctx.shadowColor = Lab.rgba(amber, 0.6); ctx.shadowBlur = 10;
    const n = trail.length, CH = 30;
    for (let s = 0; s < n - 1; s += CH) {
      ctx.strokeStyle = Lab.rgba(amber, 0.08 + 0.92 * ((s + CH) / n) ** 1.3);
      ctx.beginPath();
      for (let i = s; i <= Math.min(n - 1, s + CH); i++) {
        const X = ox + trail[i][0] * sc, Y = oy - trail[i][1] * sc;
        i === s ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y);
      }
      ctx.stroke();
    }
    ctx.fillStyle = Lab.rgba(amber);
    ctx.shadowColor = Lab.rgba(amber); ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(ox + x * sc, oy - y * sc, 3.5, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
  }

  Lab.scene(root, (dt, t, skipDraw) => {
    // drift towards the pointer (a gentle parallax, not a chase)
    const tx = Lab.pointer.idle() < 4 ? (Lab.pointer.x - S.w / 2) * 0.18 : 0;
    const ty = Lab.pointer.idle() < 4 ? (Lab.pointer.y - S.h / 2) * 0.18 : 0;
    cx += (tx - cx) * Math.min(1, dt * 1.5); cy += (ty - cy) * Math.min(1, dt * 1.5);
    const ds = scrollY - lastScroll; lastScroll = scrollY;
    phase = (phase + dt * (TAU / 14) + ds * 0.0015) % TAU;
    if (hold > 0) hold -= dt;
    else {
      mix += dt / 3.5;
      if (mix >= 1) { mix = 0; from = to; to = (to + 1) % SPECS.length; hold = 11; }
      blend();
    }
    if (!skipDraw) draw();
    else trail.push(pen());
  }, { warm: 900 });
});
