'use strict';
/* Research: Fig. 5 as a backdrop: a re-entrant (auxetic) honeycomb fills the page and breathes
   under a slow cyclic stretch. Because its ribs point inwards, stretching it makes it grow in
   both directions: a negative Poisson's ratio. The cursor is a soft indenter that bulges the
   lattice locally; ribs are coloured by local strain.
     cell height ∝ h + l·sinθ,  cell width ∝ l·cosθ,  θ < 0 for re-entrant cells. */
Lab.demo('auxetic', (root) => {
  const S = Lab.setup(root.querySelector('canvas'), { maxDpr: 1.5 });
  const { teal, ink } = Lab.COLORS;
  const DEG = Math.PI / 180, h = 1, l = 0.62, TH0 = -28 * DEG;
  const CELL = 46; // px per l·cos(θ0)
  let strain = 0, mx = -1e4, my = -1e4, lens = 0;

  function draw() {
    const { ctx, w, h: H } = S;
    ctx.clearRect(0, 0, w, H);
    const th = TH0 + strain * 22 * DEG;
    const sc = CELL / (l * Math.cos(TH0));
    const dx = l * Math.cos(th) * sc, dy = l * Math.sin(th) * sc, pitch = h * sc + dy;
    const COLS = Math.ceil(w / dx) + 4, ROWS = Math.ceil(H / pitch) + 4;
    const ox = w / 2 - (COLS * dx) / 2, oy = H / 2 - (ROWS * pitch) / 2;
    const R = Math.min(w, H) * 0.22;

    // node position with the cursor "indenter" pushing nodes outwards
    const node = (k, j, up) => {
      let x = ox + k * dx, y = oy + j * pitch + (up ? dy : 0);
      const ex = x - mx, ey = y - my, d2 = ex * ex + ey * ey;
      const g = lens * Math.exp(-d2 / (R * R));
      return [x + ex * g * 0.45, y + ey * g * 0.45, g];
    };
    const lut = Lab.lut('magma');
    const col = (g, a) => { const ci = Math.round(90 + 150 * Lab.clamp(strain * 0.6 + g, 0, 1)) * 3; return `rgba(${lut[ci]},${lut[ci + 1]},${lut[ci + 2]},${a})`; };

    ctx.lineCap = 'round'; ctx.lineWidth = 1.6;
    for (let j = 0; j <= ROWS; j++) {
      let prev = null;
      for (let k = 0; k <= COLS; k++) {
        const pt = node(k, j, (k + j) % 2 === 1);
        if (prev) {
          ctx.strokeStyle = col((prev[2] + pt[2]) / 2, 0.38 + 0.5 * pt[2]);
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(pt[0], pt[1]); ctx.stroke();
        }
        prev = pt;
        if (j < ROWS && (k + j) % 2 === 1) {
          const q = node(k, j + 1, false);
          ctx.strokeStyle = Lab.rgba(teal, 0.22 + 0.6 * pt[2]);
          ctx.beginPath(); ctx.moveTo(pt[0], pt[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
        }
      }
    }
    ctx.fillStyle = Lab.rgba(ink, 0.35);
    for (let j = 0; j <= ROWS; j++) for (let k = 0; k <= COLS; k++) {
      const [x, y, g] = node(k, j, (k + j) % 2 === 1);
      if (g > 0.05) { ctx.beginPath(); ctx.arc(x, y, 1.3 + 1.5 * g, 0, Math.PI * 2); ctx.fill(); }
    }
  }

  Lab.scene(root, (dt, t, skipDraw) => {
    strain = 0.5 - 0.5 * Math.cos(t * 0.45);
    const live = Lab.pointer.idle() < 3;
    if (live) { mx = Lab.pointer.x; my = Lab.pointer.y; }
    lens += ((live ? 1 : 0) - lens) * Math.min(1, dt * 3);
    if (!skipDraw) draw();
  }, { warm: 120 });
});
