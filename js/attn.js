'use strict';
/* Credentials: Fig. 8 as a backdrop: scaled dot-product self-attention,
     A = softmax(QKᵀ/√d),  Q = E·W_q,  K = E·W_k.
   Tokens drift through embedding space and are laid out along a wave across the page; each
   token's strongest attention links are drawn as arcs whose opacity is the weight. The cursor is
   an extra query token whose attention fans out to the sequence. */
Lab.demo('attn', (root) => {
  const S = Lab.setup(root.querySelector('canvas'), { maxDpr: 1.5 });
  const { amber, teal, ink, violet } = Lab.COLORS;
  const N = 28, D = 8, TOP = 3;
  const rnd = (r, c) => Array.from({ length: r }, () => Float64Array.from({ length: c }, () => Lab.randn() / Math.sqrt(c)));
  const Wq = rnd(D, D), Wk = rnd(D, D);
  const base = rnd(N, D).map((r) => r.map((v) => v * 2.2));
  const freq = rnd(N, D).map((r) => r.map((v) => 0.15 + Math.abs(v)));
  const E = rnd(N, D);
  const mul = (v, W) => { const o = new Float64Array(D); for (let j = 0; j < D; j++) { let s = 0; for (let i = 0; i < D; i++) s += v[i] * W[i][j]; o[j] = s; } return o; };
  const dot = (a, b) => { let s = 0; for (let i = 0; i < D; i++) s += a[i] * b[i]; return s; };

  function softmaxRow(q, Ks) {
    const z = Ks.map((k) => dot(q, k) / Math.sqrt(D) * 3), m = Math.max(...z);
    const e = z.map((v) => Math.exp(v - m)), s = e.reduce((p, c) => p + c, 0);
    return e.map((v) => v / s);
  }

  const pos = (i, t) => {
    const { w, h } = S, u = (i + 0.5) / N;
    return [w * (0.03 + 0.94 * u), h * (0.5 + 0.28 * Math.sin(u * Math.PI * 2.2 + t * 0.2))];
  };

  function draw(t) {
    const { ctx, w, h } = S;
    ctx.clearRect(0, 0, w, h);
    const Q = E.map((e) => mul(e, Wq)), K = E.map((e) => mul(e, Wk));
    const P = Array.from({ length: N }, (_, i) => pos(i, t));
    ctx.lineCap = 'round';
    for (let i = 0; i < N; i++) {
      const A = softmaxRow(Q[i], K);
      const top = A.map((v, j) => [v, j]).filter(([, j]) => j !== i).sort((x, y) => y[0] - x[0]).slice(0, TOP);
      for (const [v, j] of top) {
        const [x1, y1] = P[i], [x2, y2] = P[j];
        const lift = Math.abs(x2 - x1) * 0.45 * (i % 2 ? 1 : -1);
        ctx.strokeStyle = Lab.rgba(i % 3 === 0 ? violet : teal, Math.min(0.6, 0.05 + v * 0.9));
        ctx.lineWidth = 0.6 + v * 3;
        ctx.beginPath(); ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + lift, x2, y2); ctx.stroke();
      }
    }
    // the cursor as a query token
    if (Lab.pointer.idle() < 3) {
      const qx = Lab.pointer.x / w, qy = Lab.pointer.y / h;
      const e = new Float64Array(D).map((_, k) => Math.sin(qx * 6 * (k + 1)) * 1.5 + Math.cos(qy * 5 * (k + 1)));
      const A = softmaxRow(mul(e, Wq), K);
      A.forEach((v, j) => {
        if (v < 0.02) return;
        const [x2, y2] = P[j];
        ctx.strokeStyle = Lab.rgba(amber, Math.min(0.8, v * 2)); ctx.lineWidth = 0.6 + v * 5;
        ctx.beginPath(); ctx.moveTo(Lab.pointer.x, Lab.pointer.y); ctx.lineTo(x2, y2); ctx.stroke();
      });
    }
    for (let i = 0; i < N; i++) {
      const [x, y] = P[i];
      ctx.fillStyle = Lab.rgba(ink, 0.85);
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  Lab.scene(root, (dt, t, skipDraw) => {
    for (let i = 0; i < N; i++) for (let k = 0; k < D; k++) E[i][k] = base[i][k] + Math.sin(t * freq[i][k] * 0.6 + i + k);
    if (!skipDraw) draw(t);
  }, { warm: 2 });
});
