'use strict';
/* Research: a physics-informed neural network trained live on the 1-D bar problem
       -EA u''(x) = q(x),  u(0) = u(1) = 0      (EA = 1)
   u_θ(x) = Σ v_i tanh(w_i ξ + b_i) + c,  ξ = 2x − 1.
   The PDE residual and its parameter gradients are derived analytically. */
const PINN = (() => {
  const H = 24;
  const LOADS = {
    sine: { q: (x) => Math.PI ** 2 * Math.sin(Math.PI * x), u: (x) => Math.sin(Math.PI * x) },
    uniform: { q: () => 8, u: (x) => 4 * x * (1 - x) },
    multi: {
      q: (x) => Math.PI ** 2 * Math.sin(Math.PI * x) + 0.3 * 16 * Math.PI ** 2 * Math.sin(4 * Math.PI * x),
      u: (x) => Math.sin(Math.PI * x) + 0.3 * Math.sin(4 * Math.PI * x),
    },
  };
  // parameter layout: v[0..H), w[H..2H), b[2H..3H), c
  const P = 3 * H + 1;

  function create(loadName, nColloc = 64) {
    const load = LOADS[loadName];
    let Q = 0;
    for (let i = 0; i <= 200; i++) Q = Math.max(Q, Math.abs(load.q(i / 200)));
    const p = new Float64Array(P), g = new Float64Array(P);
    for (let i = 0; i < H; i++) { p[i] = Lab.randn() * 0.1; p[H + i] = Lab.randn() * 2; p[2 * H + i] = Lab.randn() * 1.2; }
    p[3 * H] = 0;
    const lambda = 4;

    function u(x) {
      const xi = 2 * x - 1;
      let s = p[3 * H];
      for (let i = 0; i < H; i++) s += p[i] * Math.tanh(p[H + i] * xi + p[2 * H + i]);
      return s;
    }
    function uxx(x) {
      const xi = 2 * x - 1;
      let s = 0;
      for (let i = 0; i < H; i++) {
        const w = p[H + i], t = Math.tanh(w * xi + p[2 * H + i]), t1 = 1 - t * t;
        s += p[i] * w * w * (-2 * t * t1);
      }
      return 4 * s;
    }
    const residual = (x) => (uxx(x) + load.q(x)) / Q;

    /* Loss and analytic gradient. Collocation points are jittered every step. */
    function lossGrad(withGrad = true) {
      g.fill(0);
      let L = 0;
      for (let k = 0; k < nColloc; k++) {
        const x = (k + (withGrad ? Math.random() : 0.5)) / nColloc, xi = 2 * x - 1;
        let s = 0;
        const T = new Array(H);
        for (let i = 0; i < H; i++) {
          const w = p[H + i], t = Math.tanh(w * xi + p[2 * H + i]), t1 = 1 - t * t;
          const t2 = -2 * t * t1, t3 = -2 * t1 * (1 - 3 * t * t);
          T[i] = [t2, t3];
          s += p[i] * w * w * t2;
        }
        const r = (4 * s + load.q(x)) / Q;
        L += (r * r) / nColloc;
        if (!withGrad) continue;
        const c = (2 * r) / nColloc * (4 / Q);
        for (let i = 0; i < H; i++) {
          const v = p[i], w = p[H + i], [t2, t3] = T[i];
          g[i] += c * w * w * t2;
          g[H + i] += c * v * (2 * w * t2 + w * w * t3 * xi);
          g[2 * H + i] += c * v * w * w * t3;
        }
      }
      for (const xb of [0, 1]) {
        const xi = 2 * xb - 1, ub = u(xb);
        L += lambda * ub * ub;
        if (!withGrad) continue;
        const c = 2 * lambda * ub;
        for (let i = 0; i < H; i++) {
          const v = p[i], w = p[H + i], t = Math.tanh(w * xi + p[2 * H + i]), t1 = 1 - t * t;
          g[i] += c * t; g[H + i] += c * v * t1 * xi; g[2 * H + i] += c * v * t1;
        }
        g[3 * H] += c;
      }
      return L;
    }

    function relL2() {
      let num = 0, den = 0;
      for (let i = 0; i <= 200; i++) { const x = i / 200, e = load.u(x); num += (u(x) - e) ** 2; den += e * e; }
      return Math.sqrt(num / den);
    }

    return { p, g, P, u, uxx, residual, lossGrad, relL2, load, Q };
  }
  return { create, LOADS };
})();

/* Research: Fig. 4 as a backdrop. The network above trains live; every few hundred epochs a
   snapshot of u_θ(x) is kept, and the snapshots are drawn as stacked ribbons across the page, so
   you watch the solution condense out of noise. The cursor tilts the stack. When a run has
   converged the next load case starts. */
Lab.demo('pinn', (root) => {
  const S = Lab.setup(root.querySelector('canvas'), { maxDpr: 1.5 });
  const { amber, teal, ink } = Lab.COLORS;
  const LOADS = ['multi', 'sine', 'uniform'];
  const NX = 160, KEEP = 34, MAX_EPOCH = 6000;
  let li = 0, net, opt, epoch, hist, hold;
  let tiltX = 0, tiltY = 0;

  function reset() {
    net = PINN.create(LOADS[li]);
    opt = Lab.adam(net.P, 0.01);
    epoch = 0; hist = []; hold = 0;
  }
  reset();
  const snapshot = () => Float64Array.from({ length: NX }, (_, i) => net.u(i / (NX - 1)));

  function draw() {
    const { ctx, w, h } = S;
    ctx.clearRect(0, 0, w, h);
    const X = (x) => -0.04 * w + x * 1.08 * w;
    const amp = h * 0.26, base = h * 0.62;
    const mag = LABELS_MAX();
    const lut = Lab.lut('magma');

    // ghosts: oldest at the back (highest, faintest)
    const n = hist.length;
    for (let k = 0; k < n; k++) {
      const age = (n - 1 - k) / Math.max(1, KEEP - 1); // 0 = newest
      const off = age * (h * 0.42), dx = age * tiltX;
      const ci = Math.round(60 + 150 * (1 - age)) * 3;
      ctx.strokeStyle = `rgba(${lut[ci]},${lut[ci + 1]},${lut[ci + 2]},${0.07 + 0.38 * (1 - age) ** 2})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < NX; i++) {
        const x = X(i / (NX - 1)) + dx, y = base - off - (hist[k][i] / mag) * amp + age * tiltY;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }

    // exact solution and the live prediction
    ctx.setLineDash([6, 7]); ctx.strokeStyle = Lab.rgba(ink, 0.28); ctx.lineWidth = 1.4; ctx.beginPath();
    for (let i = 0; i < NX; i++) { const x = i / (NX - 1), y = base - (net.load.u(x) / mag) * amp; i ? ctx.lineTo(X(x), y) : ctx.moveTo(X(x), y); }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = Lab.rgba(amber, 0.95); ctx.lineWidth = 2.6;
    ctx.shadowColor = Lab.rgba(amber, 0.8); ctx.shadowBlur = 18;
    ctx.beginPath();
    for (let i = 0; i < NX; i++) { const x = i / (NX - 1), y = base - (net.u(x) / mag) * amp; i ? ctx.lineTo(X(x), y) : ctx.moveTo(X(x), y); }
    ctx.stroke(); ctx.shadowBlur = 0;
    for (const xb of [0, 1]) { ctx.fillStyle = Lab.rgba(teal); ctx.beginPath(); ctx.arc(X(xb), base, 5, 0, Math.PI * 2); ctx.fill(); }
  }
  function LABELS_MAX() { let m = 0.6; for (let i = 0; i <= 50; i++) m = Math.max(m, Math.abs(net.load.u(i / 50))); return m; }

  Lab.scene(root, (dt, t, skipDraw) => {
    const live = Lab.pointer.idle() < 4;
    const tx = live ? ((Lab.pointer.x / S.w) - 0.5) * S.w * 0.25 : Math.sin(t * 0.15) * S.w * 0.05;
    const ty = live ? ((Lab.pointer.y / S.h) - 0.5) * S.h * 0.3 : 0;
    tiltX += (tx - tiltX) * Math.min(1, dt * 2); tiltY += (ty - tiltY) * Math.min(1, dt * 2);
    if (epoch < MAX_EPOCH) {
      for (let k = 0; k < 20; k++) {
        opt.lr = epoch < 2500 ? 0.01 : epoch < 4500 ? 0.004 : 0.0015;
        net.lossGrad(true); opt.step(net.p, net.g); epoch++;
      }
      if (epoch % 160 === 0) { hist.push(snapshot()); if (hist.length > KEEP) hist.shift(); }
    } else if ((hold += dt) > 3) { li = (li + 1) % LOADS.length; reset(); }
    if (!skipDraw) draw();
  }, { warm: 300 });
});
