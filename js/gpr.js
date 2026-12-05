'use strict';
/* Projects: Fig. 6 as a backdrop: Gaussian-process regression with an RBF kernel, re-solved
   every frame. The observations drift slowly, the posterior band and five posterior samples
   follow them across the full width of the page, and the cursor becomes one more observation.
   Samples move along ellipses in sample space, so every frame is a valid posterior draw. */
Lab.demo('gpr', (root) => {
  const S = Lab.setup(root.querySelector('canvas'), { maxDpr: 1.5 });
  const { amber, teal, ink } = Lab.COLORS;
  const M = 110, NS = 5, YR = 3;
  let XMAX = 14;
  const xs = new Float64Array(M);
  const OBS = Array.from({ length: 7 }, (_, i) => ({ x0: 1 + i * 2, w: 0.15 + Math.random() * 0.2, ph: Math.random() * 6.3, a: 0.9 + Math.random() * 0.9 }));
  const Z1 = Array.from({ length: NS }, () => Float64Array.from({ length: M }, Lab.randn));
  const Z2 = Array.from({ length: NS }, () => Float64Array.from({ length: M }, Lab.randn));
  const mean = new Float64Array(M), sd = new Float64Array(M), Kss = new Float64Array(M * M), L = new Float64Array(M * M);
  let ell = 1;
  const noise = 0.12;

  const k = (a, b) => Math.exp(-((a - b) ** 2) / (2 * ell * ell));
  function cholInto(A, n, out) {
    out.fill(0);
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
      let s = A[i * n + j];
      for (let p = 0; p < j; p++) s -= out[i * n + p] * out[j * n + p];
      out[i * n + j] = i === j ? Math.sqrt(Math.max(s, 1e-10)) : s / out[j * n + j];
    }
    return out;
  }

  function solve(obs) {
    const n = obs.length, s2 = noise * noise;
    for (let i = 0; i < M; i++) xs[i] = (XMAX * i) / (M - 1);
    for (let i = 0; i < M; i++) for (let j = 0; j <= i; j++) Kss[i * M + j] = Kss[j * M + i] = k(xs[i], xs[j]);
    const K = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) K[i * n + j] = k(obs[i][0], obs[j][0]) + (i === j ? s2 : 0);
    const Lk = cholInto(K, n, new Float64Array(n * n));
    const fwd = (b) => { const x = new Float64Array(n); for (let i = 0; i < n; i++) { let s = b[i]; for (let p = 0; p < i; p++) s -= Lk[i * n + p] * x[p]; x[i] = s / Lk[i * n + i]; } return x; };
    const z = fwd(obs.map((o) => o[1])), alpha = new Float64Array(n);
    for (let i = n - 1; i >= 0; i--) { let s = z[i]; for (let p = i + 1; p < n; p++) s -= Lk[p * n + i] * alpha[p]; alpha[i] = s / Lk[i * n + i]; }
    const V = [];
    for (let i = 0; i < M; i++) {
      const ks = obs.map((o) => k(o[0], xs[i]));
      let m = 0; for (let p = 0; p < n; p++) m += ks[p] * alpha[p];
      mean[i] = m; V.push(fwd(ks));
    }
    for (let i = 0; i < M; i++) for (let j = 0; j <= i; j++) {
      let s = 0; for (let p = 0; p < n; p++) s += V[i][p] * V[j][p];
      Kss[i * M + j] -= s; Kss[j * M + i] = Kss[i * M + j];
    }
    for (let i = 0; i < M; i++) { sd[i] = Math.sqrt(Math.max(Kss[i * M + i], 0)); Kss[i * M + i] += 1e-5; }
    cholInto(Kss, M, L);
  }

  const X = (x) => (x / XMAX) * S.w;
  const Y = (y) => S.h * 0.55 - (y / YR) * S.h * 0.36;

  function draw(obs, phase) {
    const { ctx, w, h } = S;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = Lab.rgba(ink, 0.05); ctx.lineWidth = 1;
    for (let y = -YR; y <= YR; y++) { ctx.beginPath(); ctx.moveTo(0, Y(y)); ctx.lineTo(w, Y(y)); ctx.stroke(); }

    // nested credible bands (3σ, 2σ, 1σ)
    for (const [m, a] of [[3, 0.05], [2, 0.08], [1, 0.1]]) {
      ctx.fillStyle = Lab.rgba(amber, a); ctx.beginPath();
      for (let i = 0; i < M; i++) i ? ctx.lineTo(X(xs[i]), Y(mean[i] + m * sd[i])) : ctx.moveTo(X(xs[i]), Y(mean[i] + m * sd[i]));
      for (let i = M - 1; i >= 0; i--) ctx.lineTo(X(xs[i]), Y(mean[i] - m * sd[i]));
      ctx.closePath(); ctx.fill();
    }
    for (let s = 0; s < NS; s++) {
      const c = Math.cos(phase + s * 1.3), sn = Math.sin(phase + s * 1.3);
      ctx.strokeStyle = Lab.rgba(teal, 0.38); ctx.lineWidth = 1.2; ctx.beginPath();
      for (let i = 0; i < M; i++) {
        let v = 0;
        for (let j = 0; j <= i; j++) v += L[i * M + j] * (Z1[s][j] * c + Z2[s][j] * sn);
        const y = Y(mean[i] + v);
        i ? ctx.lineTo(X(xs[i]), y) : ctx.moveTo(X(xs[i]), y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = Lab.rgba(amber, 0.9); ctx.lineWidth = 2.4;
    ctx.shadowColor = Lab.rgba(amber, 0.7); ctx.shadowBlur = 16;
    ctx.beginPath();
    for (let i = 0; i < M; i++) i ? ctx.lineTo(X(xs[i]), Y(mean[i])) : ctx.moveTo(X(xs[i]), Y(mean[i]));
    ctx.stroke(); ctx.shadowBlur = 0;
    obs.forEach(([x, y], i) => {
      const cur = obs.cursor && i === obs.length - 1;
      ctx.fillStyle = Lab.rgba(cur ? amber : ink, 0.9);
      ctx.beginPath(); ctx.arc(X(x), Y(y), cur ? 6 : 4, 0, Math.PI * 2); ctx.fill();
    });
  }

  let phase = 0;
  Lab.scene(root, (dt, t, skipDraw) => {
    XMAX = Math.max(6, 14 * Math.min(1.4, S.w / S.h / 1.6));
    ell = 1 + 0.35 * Math.sin(t * 0.11);
    const obs = OBS.map((o) => [((o.x0 + 0.6 * Math.sin(t * o.w * 0.5 + o.ph)) / 14) * XMAX, o.a * Math.sin(t * o.w + o.ph)]);
    if (Lab.pointer.idle() < 3) {
      obs.push([(Lab.pointer.x / S.w) * XMAX, Lab.clamp(((S.h * 0.55 - Lab.pointer.y) / (S.h * 0.36)) * YR, -YR, YR)]);
      obs.cursor = true;
    }
    phase += dt * 0.5;
    if (!skipDraw) { solve(obs); draw(obs, phase); }
  }, { warm: 2 });
});
