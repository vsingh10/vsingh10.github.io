'use strict';
/* Contact: Fig. 9 as a backdrop: an oscilloscope in X–Y mode drawing Lissajous figures with
   phosphor persistence. The horizontal cursor position picks the frequency ratio a : b; the
   vertical position sets how fast the phase δ drifts. */
Lab.demo('scope', (root) => {
  const S = Lab.setup(root.querySelector('canvas'), { maxDpr: 1.5 });
  const { amber, ink } = Lab.COLORS;
  const RATIOS = [[1, 1], [1, 2], [2, 3], [3, 4], [3, 5], [4, 5], [5, 6], [3, 2], [5, 4]];
  let idx = 2, delta = 0, auto = 0, a = 2, b = 3, speed = 0.5;
  const ghosts = [];

  function curve(A, B, d) {
    // spread across the whole page: each axis fills its own dimension
    const { w, h } = S, RX = w * 0.47, RY = h * 0.44, pts = [];
    for (let i = 0; i <= 900; i++) {
      const t = (i / 900) * Math.PI * 2;
      pts.push([w / 2 + RX * Math.sin(A * t + d), h / 2 - RY * Math.sin(B * t)]);
    }
    return pts;
  }

  function draw() {
    const { ctx, w, h } = S;
    ctx.clearRect(0, 0, w, h);
    const step = Math.min(w, h) / 8;
    ctx.strokeStyle = Lab.rgba(ink, 0.04); ctx.lineWidth = 1;
    for (let x = w / 2 % step; x < w; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = h / 2 % step; y < h; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.strokeStyle = Lab.rgba(ink, 0.09);
    ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();

    ghosts.forEach((g, i) => {
      ctx.strokeStyle = Lab.rgba(amber, 0.03 + 0.12 * (i / ghosts.length));
      ctx.lineWidth = 1.2; ctx.beginPath();
      g.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    });
    const pts = curve(a, b, delta);
    ctx.strokeStyle = Lab.rgba(amber, 0.85); ctx.lineWidth = 2;
    ctx.shadowColor = Lab.rgba(amber, 0.8); ctx.shadowBlur = 18;
    ctx.beginPath();
    pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke(); ctx.shadowBlur = 0;
    return pts;
  }

  let ghostClock = 0;
  Lab.scene(root, (dt, t, skipDraw) => {
    if (Lab.pointer.idle() < 4) {
      idx = Math.min(RATIOS.length - 1, Math.floor((Lab.pointer.x / S.w) * RATIOS.length));
      speed = 0.15 + 1.6 * (1 - Lab.pointer.y / S.h);
      auto = 0;
    } else {
      speed += (0.5 - speed) * dt;
      auto += dt;
      if (auto > 7) { auto = 0; idx = (idx + 1) % RATIOS.length; }
    }
    // glide between ratios so the figure morphs instead of jumping
    a += (RATIOS[idx][0] - a) * Math.min(1, dt * 1.2);
    b += (RATIOS[idx][1] - b) * Math.min(1, dt * 1.2);
    delta += dt * speed;
    if (!skipDraw) {
      const pts = draw();
      if ((ghostClock += dt) > 0.12) { ghostClock = 0; ghosts.push(pts); if (ghosts.length > 14) ghosts.shift(); }
    }
  }, { warm: 2 });
});
