'use strict';
/* ═══════════════════════════════════════════════════════════
   Lab core: shared helpers for every interactive figure.
   Each demo lives in js/<name>.js and registers itself with
   Lab.demo('<name>', rootElement => { ... }).
   ═══════════════════════════════════════════════════════════ */
const Lab = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const demos = {};

  /* ── Colormaps: polynomial fits of matplotlib's maps (Matt Zucker, CC0) ── */
  const COEF = {
    viridis: [[0.2777273272234177, 0.005407344544966578, 0.3340998053353061], [0.1050930431085774, 1.404613529898575, 1.384590162594685], [-0.3308618287255563, 0.214847559468213, 0.09509516302823659], [-4.634230498983486, -5.799100973351585, -19.33244095627987], [6.228269936347081, 14.17993336680509, 56.69055260068105], [4.776384997670288, -13.74514537774601, -65.35303263337234], [-5.435455855934631, 4.645852612178535, 26.3124352495832]],
    magma: [[-0.002136485053939582, -0.000749655052795221, -0.005386127855323933], [0.2516605407371642, 0.6775232436837668, 2.494026599312351], [8.353717279216625, -3.577719514958484, 0.3144679030132573], [-27.66873308576866, 14.26473078096533, -13.64921318813922], [52.17613981234068, -27.94360607168351, 12.94416944238394], [-50.76852536473588, 29.04658282127291, 4.23415299384598], [18.65570506591883, -11.48977351997711, -5.601961508734096]],
    inferno: [[0.0002189403691192265, 0.001651004631001012, -0.01948089843709184], [0.1065134194856116, 0.5639564367884091, 3.932712388889277], [11.60249308247187, -3.972853965665698, -15.9423941062914], [-41.70399613139459, 17.43639888205313, 44.35414519872813], [77.162935699427, -33.40235894210092, -81.80730925738993], [-71.31942824499214, 32.62606426397723, 73.20951985803202], [25.13112622477341, -12.24266895238567, -23.07032500287172]],
  };
  const luts = {};
  function lut(name) {
    if (luts[name]) return luts[name];
    const c = COEF[name], out = new Uint8ClampedArray(256 * 3);
    for (let i = 0; i < 256; i++) {
      const t = i / 255;
      for (let ch = 0; ch < 3; ch++) {
        let v = c[6][ch];
        for (let k = 5; k >= 0; k--) v = c[k][ch] + t * v;
        out[i * 3 + ch] = Math.round(Math.max(0, Math.min(1, v)) * 255);
      }
    }
    return (luts[name] = out);
  }

  const COLORS = {
    bg: [11, 12, 16],
    amber: [252, 176, 69],
    teal: [64, 196, 170],
    coral: [240, 96, 84],
    ink: [236, 232, 225],
    violet: [150, 128, 255],
  };
  const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  /* ── Theme: dark by default. Figures hold references to the COLORS arrays,
        so the palette is swapped in place and every canvas picks it up next frame. ── */
  const PALETTES = {
    dark: { bg: [11, 12, 16], amber: [252, 176, 69], teal: [64, 196, 170], coral: [240, 96, 84], ink: [236, 232, 225], violet: [150, 128, 255] },
    light: { bg: [248, 234, 240], amber: [196, 118, 8], teal: [15, 125, 110], coral: [196, 61, 49], ink: [20, 23, 28], violet: [104, 78, 220] },
  };
  const theme = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  function applyPalette() {
    const p = PALETTES[theme()];
    for (const k in p) COLORS[k].splice(0, 3, ...p[k]);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme() === 'light' ? '#f8eaf0' : '#0b0c10';
  }
  function setTheme(t) {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    if (t === 'light') root.dataset.theme = 'light'; else delete root.dataset.theme;
    try { localStorage.setItem('theme', t); } catch (e) { /* private mode: theme lasts for this page only */ }
    applyPalette();
    syncToggle();
    document.dispatchEvent(new CustomEvent('lab:theme', { detail: t }));
    setTimeout(() => root.classList.remove('theme-switching'), 400);
  }
  function syncToggle() {
    const b = document.querySelector('.theme-toggle');
    if (b) b.setAttribute('aria-label', theme() === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
  }
  function initTheme() {
    applyPalette();
    syncToggle();
    const b = document.querySelector('.theme-toggle');
    if (b) b.addEventListener('click', () => setTheme(theme() === 'light' ? 'dark' : 'light'));
  }
  applyPalette();

  /* ── Canvas that tracks its CSS size and device pixel ratio ── */
  function setup(canvas, opts = {}) {
    const ctx = canvas.getContext('2d');
    const s = { canvas, ctx, w: 1, h: 1, dpr: 1, onresize: null };
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, opts.maxDpr || 2);
      if (r.width === s.w && r.height === s.h && dpr === s.dpr) return;
      s.w = r.width; s.h = r.height; s.dpr = dpr;
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (s.onresize) s.onresize();
    };
    new ResizeObserver(resize).observe(canvas);
    resize();
    return s;
  }

  /* ── rAF loop that only runs while the element is on screen ── */
  function animate(el, step) {
    let visible = false, raf = 0, last = 0;
    const tick = (t) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
      last = t;
      step(dt, t / 1000);
      raf = requestAnimationFrame(tick);
    };
    const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: '80px' }).observe(el);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) start(); });
    return { start };
  }

  /* ── Pointer position in CSS pixels relative to an element ── */
  function local(el, e) {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  /* ── Small numeric helpers ── */
  let spare = null;
  function randn() {
    if (spare !== null) { const v = spare; spare = null; return v; }
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    v = Math.random();
    const m = Math.sqrt(-2 * Math.log(u));
    spare = m * Math.sin(2 * Math.PI * v);
    return m * Math.cos(2 * Math.PI * v);
  }
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ── Adam optimiser over a flat Float64Array of parameters ── */
  function adam(n, lr = 0.01, b1 = 0.9, b2 = 0.999, eps = 1e-8) {
    const m = new Float64Array(n), v = new Float64Array(n);
    let t = 0;
    return {
      get lr() { return lr; }, set lr(x) { lr = x; },
      step(p, g) {
        t++;
        const c1 = 1 - Math.pow(b1, t), c2 = 1 - Math.pow(b2, t);
        for (let i = 0; i < n; i++) {
          m[i] = b1 * m[i] + (1 - b1) * g[i];
          v[i] = b2 * v[i] + (1 - b2) * g[i] * g[i];
          p[i] -= lr * (m[i] / c1) / (Math.sqrt(v[i] / c2) + eps);
        }
      },
      reset() { m.fill(0); v.fill(0); t = 0; },
    };
  }

  /* ── Toggle groups: <div data-group="x"><button data-value="a"> ── */
  function group(root, name, onChange) {
    const g = root.querySelector(`[data-group="${name}"]`);
    if (!g) return;
    const btns = [...g.querySelectorAll('button[data-value]')];
    const set = (val, fire = true) => {
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === val)));
      if (fire) onChange(val);
    };
    btns.forEach((b) => b.addEventListener('click', () => set(b.dataset.value)));
    return set;
  }

  /* ── Play / pause button wired to a state object ── */
  function playButton(root, state) {
    const btn = root.querySelector('[data-action="play"]');
    const sync = () => {
      if (!btn) return;
      btn.textContent = state.playing ? 'Pause' : 'Play';
      btn.setAttribute('aria-pressed', String(state.playing));
    };
    if (btn) btn.addEventListener('click', () => { state.playing = !state.playing; sync(); });
    sync();
    return sync;
  }

  function tex(el, src, display = false) {
    if (window.katex) {
      try { window.katex.render(src, el, { displayMode: display, throwOnError: false }); return; } catch (_) { /* fall through */ }
    }
    el.textContent = src;
  }

  function demo(name, fn) { demos[name] = fn; }

  /* ── Ambient backdrops: full-screen scenes behind the content ── */
  const pointer = { x: innerWidth / 2, y: innerHeight / 2, last: -1e9 };
  addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.last = performance.now(); }, { passive: true });
  addEventListener('pointerdown', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.last = performance.now(); }, { passive: true });
  document.addEventListener('mouseleave', () => { pointer.last = -1e9; });
  /* seconds since the pointer last moved (Infinity when it has left the window) */
  pointer.idle = () => (performance.now() - pointer.last) / 1000;
  const motion = { playing: !reduce };

  /* scene(root, step, {warm}): runs step(dt, t) every frame while motion is on and the
     backdrop is the active one. With reduced motion it renders `warm` frames once, then stops. */
  function scene(root, step, opts = {}) {
    const warm = opts.warm ?? 240;
    if (reduce) {
      let t = 0;
      for (let i = 0; i < warm; i++) { t += 1 / 60; step(1 / 60, t, i < warm - 1); }
      return;
    }
    let t = 0;
    animate(root, (dt) => {
      if (!motion.playing || root.classList.contains('off')) return;
      t += dt;
      step(dt, t, false);
    });
  }

  function init() {
    initTheme();
    document.querySelectorAll('[data-tex]').forEach((el) => tex(el, el.dataset.tex, el.dataset.display === '1'));
    document.querySelectorAll('[data-demo]').forEach((el) => {
      const fn = demos[el.dataset.demo];
      if (!fn) return;
      try { fn(el); } catch (err) { console.error('demo ' + el.dataset.demo + ' failed', err); el.classList.add('demo-failed'); }
    });
  }

  return { reduce, lut, COLORS, rgba, theme, initTheme, setup, animate, local, randn, clamp, adam, group, playButton, tex, demo, init, pointer, motion, scene };
})();

/* ── Mobile navigation ── */
(function () {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');
  if (!toggle || !nav) return;
  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('open', open);
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); }); // e.g. jumping to #about
  document.addEventListener('click', (e) => { if (!nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false); });
})();

/* ── Backdrop switching: a page may carry several scenes, chosen by scroll position ── */
(function () {
  const bds = [...document.querySelectorAll('.backdrop')];
  if (!bds.length) return;
  let current = null;
  const show = (bd) => {
    if (bd === current) return;
    current = bd;
    bds.forEach((b) => b.classList.toggle('off', b !== bd));
  };
  const update = () => {
    // a backdrop with data-after waits until its section scrolls in (none shows before that)
    let active = bds[0].dataset.after ? null : bds[0];
    for (const b of bds) {
      const el = b.dataset.after && document.querySelector(b.dataset.after);
      if (el && el.getBoundingClientRect().top < innerHeight * 0.55) active = b;
    }
    show(active);
  };
  addEventListener('scroll', update, { passive: true });
  update();

})();

/* ── Reveal on scroll ── */
(function () {
  if (!('IntersectionObserver' in window) || Lab.reduce) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.section, .card, .next-page, .exp-card').forEach((el) => {
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add('reveal');
    io.observe(el);
  });
})();

/* ── Floating news card (home): one item at a time, rotates on its own, can be minimised ── */
(function () {
  const box = document.querySelector('.news-float');
  if (!box) return;
  const items = [...box.querySelectorAll('.nf-item')], dots = [...box.querySelectorAll('.nf-dot')];
  const pill = box.querySelector('.nf-pill');
  let i = 0, timer = 0, paused = false;
  const show = (k) => {
    i = (k + items.length) % items.length;
    items.forEach((el, n) => { el.hidden = n !== i; });
    dots.forEach((d, n) => { if (n === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
  };
  const tick = () => { clearTimeout(timer); if (!Lab.reduce) timer = setTimeout(() => { if (!paused && !box.classList.contains('min')) show(i + 1); tick(); }, 6500); };
  let opened = false; // the visitor opened it themselves: never tuck it away again
  const setMin = (m) => {
    box.classList.toggle('min', m);
    if (!m) box.classList.remove('tuck');
    pill.setAttribute('aria-expanded', String(!m));
    try { sessionStorage.setItem('news-min', m ? '1' : '0'); } catch (_) { /* storage blocked */ }
  };
  box.querySelector('.nf-prev').addEventListener('click', () => { show(i - 1); tick(); });
  box.querySelector('.nf-next').addEventListener('click', () => { show(i + 1); tick(); });
  dots.forEach((d, n) => d.addEventListener('click', () => { show(n); tick(); }));
  box.querySelector('.nf-min').addEventListener('click', () => { setMin(true); pill.focus(); fit(); });
  pill.addEventListener('click', () => { opened = true; setMin(false); fit(); });
  box.addEventListener('pointerenter', () => { paused = true; });
  box.addEventListener('pointerleave', () => { paused = false; });
  box.addEventListener('focusin', () => { paused = true; });
  box.addEventListener('focusout', () => { paused = false; });
  let saved = null;
  try { saved = sessionStorage.getItem('news-min'); } catch (_) { /* storage blocked */ }
  setMin(saved ? saved === '1' : matchMedia('(max-width: 700px)').matches);
  show(0); tick();

  // never cover the hero's photo, buttons or chips: fold the card into the pill, and if even
  // the pill would cover them, step aside until the page scrolls on
  const card = box.querySelector('.nf-card'), keep = [...document.querySelectorAll('.hero-portrait, .hero .actions, .hero-now')];
  let cardH = 0, pillW = 0, pillH = 0;
  const hits = (top, left, right, bottom) => keep.some((el) => {
    const q = el.getBoundingClientRect();
    return q.width && left < q.right && right > q.left && top < q.bottom && bottom > q.top;
  });
  function fit() {
    if (card.offsetHeight) cardH = card.offsetHeight;
    if (pill.offsetWidth) { pillW = pill.offsetWidth; pillH = pill.offsetHeight; }
    const r = box.getBoundingClientRect(), R = r.right, B = r.bottom;
    // past the hero the page is all reading, so the card folds to the pill there as well
    const hero = document.querySelector('.hero'), past = hero && hero.getBoundingClientRect().bottom < innerHeight * 0.5;
    const tuck = !opened && !box.classList.contains('min') && (past || hits(B - (cardH || 170), R - r.width, R, B));
    box.classList.toggle('tuck', tuck);
    const pillShown = box.classList.contains('min') || tuck;
    box.classList.toggle('hide', pillShown && hits(B - (pillH || 40), R - (pillW || 110), R, B));
  }
  let raf = 0;
  const later = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; fit(); }); };
  addEventListener('scroll', later, { passive: true });
  addEventListener('resize', later);
  addEventListener('load', fit);
  // the hero photo slides into place on load; measure again once it has settled
  keep.forEach((el) => el.addEventListener('animationend', later));
  setTimeout(fit, 1500);
  fit();
  // step aside when the next-page link or the footer comes into view, so it never covers them
  const ends = [...document.querySelectorAll('.next-page, .site-footer')];
  if (ends.length && 'IntersectionObserver' in window) {
    const seen = new Set();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
      box.classList.toggle('away', seen.size > 0);
    });
    ends.forEach((el) => io.observe(el));
  }
})();

window.addEventListener('DOMContentLoaded', Lab.init);

// scroll cue: the home hero carries its own; every other page whose content runs past the
// screen gets a fixed one at the bottom. Either fades once the visitor has started scrolling.
(() => {
  let cue = document.querySelector('.scroll-cue');
  const own = !cue;
  if (own) {
    cue = document.createElement('button');
    cue.type = 'button';
    cue.className = 'scroll-cue scroll-cue-page';
    cue.setAttribute('aria-label', 'Scroll down for more');
    cue.innerHTML = '<span class="sc-label mono">Scroll</span>'
      + '<svg class="sc-arrow" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 4v15M5.5 12.5 12 19l6.5-6.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    cue.addEventListener('click', () => scrollBy({ top: innerHeight * 0.8, behavior: 'smooth' }));
    document.body.appendChild(cue);
  }
  const set = () => {
    document.body.classList.toggle('scrolled', scrollY > 40);
    // a page that fits on one screen (or nearly) needs no hint
    if (own) cue.classList.toggle('none', document.documentElement.scrollHeight - innerHeight < 120);
  };
  set();
  addEventListener('scroll', set, { passive: true });
  addEventListener('resize', set);
  addEventListener('load', set);
})();

// scroll progress line in the header
(() => {
  const bar = document.querySelector('.scroll-progress');
  if (!bar) return;
  const set = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty('--progress', max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0);
  };
  set();
  addEventListener('scroll', set, { passive: true });
  addEventListener('resize', set);
})();
