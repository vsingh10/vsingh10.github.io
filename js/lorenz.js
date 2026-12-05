'use strict';
/* Achievements: Fig. 7 as a backdrop: the Lorenz system, integrated with RK4. Five trajectories
   start 10⁻⁶ apart and are pulled onto different wings within seconds: sensitive dependence on
   initial conditions. The attractor turns slowly; the cursor steers the viewing angle. */
Lab.demo('lorenz', (root) => {
  const S = Lab.setup(root.querySelector('canvas'), { maxDpr: 1.5 });
  const { amber, teal, coral, violet } = Lab.COLORS;
  const sigma = 10, beta = 8 / 3, rho = 28, DT = 0.005, TRAIL = 2200;
  let yaw = 0.6, pitch = 0.3, yawT = 0.6, pitchT = 0.3, spin = 0, age = 0;

  const deriv = ([x, y, z]) => [sigma * (y - x), x * (rho - z) - y, x * y - beta * z];
  function rk4(p) {
    const k1 = deriv(p);
    const k2 = deriv(p.map((v, i) => v + (DT / 2) * k1[i]));
    const k3 = deriv(p.map((v, i) => v + (DT / 2) * k2[i]));
    const k4 = deriv(p.map((v, i) => v + DT * k3[i]));
    return p.map((v, i) => v + (DT / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }

  const COLS = [[120, 170, 255], violet, coral, teal, amber]; // drawn in order: amber ends on top
  let runs;
  function reset() {
    const base = [-8 + Math.random() * 2, 8, 27];
    runs = COLS.map((c, i) => ({ p: [base[0] + i * 1e-6, base[1], base[2]], trail: [], color: c }));
    age = 0;
  }
  reset();

  function project([x, y, z]) {
    const zc = z - 25;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const x1 = x * cy - y * sy, y1 = x * sy + y * cy;
    const y2 = y1 * cp - zc * sp, z2 = y1 * sp + zc * cp;
    const sc = Math.min(S.w * 0.85, S.h * 1.25) / 52, persp = 1 / (1 + y2 / 160);
    return [S.w / 2 + x1 * sc * persp, S.h * 0.52 - z2 * sc * persp];
  }

  function draw() {
    const { ctx, w, h } = S;
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const r of runs) {
      const n = r.trail.length, CH = 50;
      for (let s = 0; s < n - 1; s += CH) {
        ctx.strokeStyle = Lab.rgba(r.color, 0.04 + 0.75 * ((s + CH) / n) ** 2);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = s; i <= Math.min(n - 1, s + CH); i++) { const [px, py] = project(r.trail[i]); i === s ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }
        ctx.stroke();
      }
      const [hx, hy] = project(r.p);
      ctx.fillStyle = Lab.rgba(r.color);
      ctx.shadowColor = Lab.rgba(r.color); ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(hx, hy, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  Lab.scene(root, (dt, t, skipDraw) => {
    spin += dt * 0.06;
    if (Lab.pointer.idle() < 4) {
      yawT = spin + ((Lab.pointer.x / S.w) - 0.5) * 2.4;
      pitchT = 0.3 + ((Lab.pointer.y / S.h) - 0.5) * 1.2;
    } else { yawT = spin + 0.6; pitchT = 0.3; }
    yaw += (yawT - yaw) * Math.min(1, dt * 2); pitch += (pitchT - pitch) * Math.min(1, dt * 2);
    for (let k = 0; k < 4; k++) for (const r of runs) {
      r.p = rk4(r.p); r.trail.push(r.p);
      if (r.trail.length > TRAIL) r.trail.shift();
    }
    age += dt;
    if (age > 90) reset();
    if (!skipDraw) draw();
  }, { warm: 500 });
});
