/* TERRAIN-RUNTIME:BEGIN */
/* AXIAL v1.5+ · Terrain runtime (+ v2 frosted glass) · source: branding/evolution-v1.5/scripts/terrain-runtime.js
   Inlined into HTML deliverables by scripts/inline-runtime.py. Do not edit the inlined copy. */
(() => {
  const root = document.documentElement;
  const cssv = (n) => getComputedStyle(root).getPropertyValue(n).trim();
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeField(seed, n = 9) {
    const r = rng(seed);
    const hills = Array.from({ length: n }, (_, i) => ({
      x: r() * 1.8 - 0.2, y: r() * 1.2 - 0.1, s: 0.12 + r() * 0.28, h: i === 0 ? 1.3 : r() * 1.6 - 0.6,
    }));
    const w = Array.from({ length: 3 }, () => ({ fx: 2 + r() * 5, fy: 2 + r() * 5, p: r() * 6.28 }));
    return (u, v, t = 0) => {
      let z = 0;
      for (const k of hills) {
        const dx = u - k.x - Math.sin(t + k.s * 9) * 0.03, dy = v - k.y - Math.cos(t * 0.8 + k.h * 5) * 0.03;
        z += k.h * Math.exp(-(dx * dx + dy * dy) / (2 * k.s * k.s));
      }
      for (const q of w) z += 0.06 * Math.sin(u * q.fx + q.p + t * 0.5) * Math.cos(v * q.fy - q.p);
      return z;
    };
  }
  // Marching squares over an arbitrary sampler (px space). Returns [{idx, lv, segs}]
  function march(sample, W, H, step, levels, min, max) {
    const cols = Math.ceil(W / step) + 1, rows = Math.ceil(H / step) + 1;
    const g = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) g[j * cols + i] = sample(i * step, j * step);
    const out = [];
    for (let L = 0; L < levels; L++) {
      const lv = min + ((L + 0.5) / levels) * (max - min);
      const s = [];
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
        const a = g[j * cols + i], b = g[j * cols + i + 1], c = g[(j + 1) * cols + i + 1], d = g[(j + 1) * cols + i];
        const k = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0);
        if (k === 0 || k === 15) continue;
        const x = i * step, y = j * step;
        const tx = x + step * (lv - a) / (b - a), ry = y + step * (lv - b) / (c - b);
        const bx = x + step * (lv - d) / (c - d), ly = y + step * (lv - a) / (d - a);
        switch (k) {
          case 1: case 14: s.push(x, ly, bx, y + step); break;
          case 2: case 13: s.push(bx, y + step, x + step, ry); break;
          case 3: case 12: s.push(x, ly, x + step, ry); break;
          case 4: case 11: s.push(tx, y, x + step, ry); break;
          case 5: s.push(x, ly, tx, y, bx, y + step, x + step, ry); break;
          case 10: s.push(tx, y, x + step, ry, x, ly, bx, y + step); break;
          case 6: case 9: s.push(tx, y, bx, y + step); break;
          case 7: case 8: s.push(x, ly, tx, y); break;
        }
      }
      out.push({ idx: L, lv, segs: s });
    }
    return out;
  }
  const elev = (lv) => String(Math.max(0, Math.round((lv + 0.6) * 200))).padStart(4, '0');

  function palette(theme, bright) {
    if (bright && theme !== 'light') return { ...palette(theme), line: cssv('--graphite-600'), index: cssv('--graphite-400') };
    return theme === 'light'
      ? { bg: cssv('--axial-bone'), line: cssv('--graphite-200'), index: cssv('--graphite-300'), label: cssv('--graphite-500'), datum: cssv('--axial-voltage-dim') }
      : { bg: cssv('--axial-black'), line: cssv('--terrain-line-strong'), index: cssv('--terrain-index'), label: cssv('--terrain-label'), datum: cssv('--terrain-datum') };
  }

  function paint(ctx, W, H, lvls, o, pal) {
    if (!o.transparent) { ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, W, H); } else ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = o.lineWidth || 1; ctx.lineCap = 'round';
    const labels = [];
    for (const l of lvls) {
      const isDatum = l.idx === o.datum, isIndex = !o.plain && l.idx % 5 === 0;
      ctx.strokeStyle = isDatum ? pal.datum : isIndex ? pal.index : pal.line;
      ctx.globalAlpha = o.alpha ?? 1;
      ctx.beginPath();
      const s = l.segs;
      for (let i = 0; i < s.length; i += 4) { ctx.moveTo(s[i], s[i + 1]); ctx.lineTo(s[i + 2], s[i + 3]); }
      ctx.stroke();
      if (o.labels && (isIndex || isDatum) && s.length) {
        const r = rng(o.seed * 31 + l.idx);
        for (let tries = 0, placed = 0; tries < 40 && placed < 2; tries++) {
          const i = Math.floor(r() * (s.length / 4)) * 4;
          const dx = s[i + 2] - s[i], dy = s[i + 3] - s[i + 1];
          const x = (s[i] + s[i + 2]) / 2, y = (s[i + 1] + s[i + 3]) / 2;
          if (Math.abs(dy) > Math.abs(dx) * 0.4 || x < 40 || x > W - 60 || y < 24 || y > H - 24) continue;
          if (labels.some((p) => Math.hypot(p.x - x, p.y - y) < 180)) continue;
          labels.push({ x, y, t: elev(l.lv), datum: isDatum }); placed++;
        }
      }
    }
    ctx.globalAlpha = 1;
    if (labels.length) {
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.textBaseline = 'middle';
      for (const p of labels) {
        const w = ctx.measureText(p.t).width + 8;
        ctx.fillStyle = pal.bg; ctx.fillRect(p.x - w / 2, p.y - 7, w, 14);
        ctx.fillStyle = p.datum ? pal.datum : pal.label; ctx.fillText(p.t, p.x - w / 2 + 4, p.y + 0.5);
      }
    }
  }

  const terrains = new Map();          // id → Terrain
  const terrainByCanvas = new Map();   // canvas → Terrain
  const glasses = [];
  class Terrain {
    constructor(cv) {
      const d = cv.dataset;
      this.cv = cv; this.ctx = cv.getContext('2d');
      this.o = {
        seed: +(d.seed || 412), scale: +(d.scale || 620), levels: +(d.levels || 24), step: +(d.step || 6),
        min: +(d.min || -0.6), max: +(d.max || 1.6), datum: d.datum === undefined ? -1 : +d.datum,
        labels: 'labels' in d, drift: 'drift' in d, theme: d.theme || 'dark', ox: +(d.ox || 0), oy: +(d.oy || 0),
        alpha: d.alpha ? +d.alpha : 1, transparent: 'transparent' in d, bright: 'bright' in d, plain: 'plain' in d,
      };
      this.F = makeField(this.o.seed);
      this.t = 0; this.visible = false;
      if (cv.id) terrains.set(cv.id, this);
      terrainByCanvas.set(cv, this);
      new ResizeObserver(() => this.resize()).observe(cv);
      new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.draw(); }).observe(cv);
    }
    sample = (x, y) => this.F((x + this.o.ox) / this.o.scale, (y + this.o.oy) / this.o.scale, this.t);
    resize() {
      const r = (this.cv || this.el).getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      this.W = r.width; this.H = r.height;
      if (this.survey) { this.draw(); return; }
      this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.draw();
    }
    draw() {
      if (!this.W || !this.visible) return;
      const o = this.o;
      paint(this.ctx, this.W, this.H, march(this.sample, this.W, this.H, o.step, o.levels, o.min, o.max), o, palette(o.theme, o.bright));
      glasses.forEach((g) => { if (g.T === this) g.draw(); });
    }
  }

  /* Glass (frosted): the terrain behind a .lens panel is redrawn thick and diffused (CSS blur on the
     canvas), so contours read as soft bands of light under the grain. */
  class Glass {
    constructor(el) {
      this.el = el;
      // v1.5 survey reticle: follows + reads out, paints nothing (no glass)
      this.survey = 'survey' in el.dataset;
      if (!this.survey) {
        this.cv = el.querySelector(':scope > canvas');
        if (!this.cv) { this.cv = document.createElement('canvas'); el.prepend(this.cv); }
        this.cv.classList.add('glass-cv'); this.cv.setAttribute('aria-hidden', 'true');
        this.ctx = this.cv.getContext('2d');
      }
      this.out = el.querySelector('[data-readout]');
      this.follow = 'follow' in el.dataset;
      this.T = this.findStatic();
      this.dynamic = !this.T; // e.g. a fixed nav: pick whichever terrain is under it
      glasses.push(this);
      new ResizeObserver(() => this.resize()).observe(this.cv || this.el);
      if (this.follow && this.T && matchMedia('(hover: hover)').matches) this.bindFollow();
    }
    findStatic() {
      if (this.el.dataset.target) return terrains.get(this.el.dataset.target);
      for (let a = this.el.parentElement; a; a = a.parentElement) {
        const c = a.querySelector(':scope > canvas[data-terrain]');
        if (c) return terrainByCanvas.get(c);
      }
      return null;
    }
    pickDynamic() {
      const r = this.el.getBoundingClientRect(), cy = r.top + r.height / 2;
      for (const T of terrainByCanvas.values()) {
        const tr = T.cv.getBoundingClientRect();
        if (cy >= tr.top && cy <= tr.bottom) return T;
      }
      return null;
    }
    bindFollow() {
      const host = this.T.cv.parentElement;
      let tx = 0, ty = 0;
      const step = () => {
        const maxX = host.clientWidth - this.el.offsetWidth - 8, maxY = host.clientHeight - this.el.offsetHeight - 8;
        const cx = this.el.offsetLeft, cy = this.el.offsetTop;
        const nx = Math.max(8, Math.min(maxX, tx)), ny = Math.max(8, Math.min(maxY, ty));
        const k = reduceMotion.matches ? 1 : 0.14;
        const x = cx + (nx - cx) * k, y = cy + (ny - cy) * k;
        Object.assign(this.el.style, { left: Math.round(x) + 'px', top: Math.round(y) + 'px', right: 'auto', bottom: 'auto' });
        this.draw();
        this.raf = Math.abs(nx - x) + Math.abs(ny - y) > 0.5 ? requestAnimationFrame(step) : 0;
      };
      host.addEventListener('pointermove', (e) => {
        const r = host.getBoundingClientRect();
        tx = e.clientX - r.left - this.el.offsetWidth / 2; ty = e.clientY - r.top - this.el.offsetHeight / 2;
        if (!this.raf) this.raf = requestAnimationFrame(step);
      });
    }
    resize() {
      const r = (this.cv || this.el).getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      this.W = r.width; this.H = r.height;
      if (this.survey) { this.draw(); return; }
      this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.draw();
    }
    draw() {
      if (this.dynamic) this.T = this.pickDynamic();
      const T = this.T;
      if (!this.W) return;
      if (!T || !T.W) { if (this.ctx) this.ctx.clearRect(0, 0, this.W, this.H); return; }
      const tr = T.cv.getBoundingClientRect(), cr = (this.cv || this.el).getBoundingClientRect();
      const ox = cr.left - tr.left, oy = cr.top - tr.top;
      if (this.survey) { this.readout(T, ox, oy); return; }
      const base = palette(T.o.theme);
      const lvls = march((x, y) => T.sample(ox + x, oy + y), this.W, this.H, 6, T.o.levels, T.o.min, T.o.max);
      const o = { ...T.o, labels: false, transparent: true, lineWidth: 3 };
      const pal = { ...base, line: 'rgba(244, 242, 236, 0.16)', index: 'rgba(244, 242, 236, 0.34)' };
      paint(this.ctx, this.W, this.H, lvls, o, pal);
      this.readout(T, ox, oy);
    }
    readout(T, ox, oy) {
      if (this.out) {
        const cx = ox + this.W / 2, cy = oy + this.H / 2;
        this.out.textContent = `X ${String(Math.round(cx)).padStart(4, '0')} · Y ${String(Math.round(cy)).padStart(4, '0')} · ELEV ${elev(T.sample(cx, cy))}`;
      }
    }
  }

  function boot() {
    document.querySelectorAll('canvas[data-terrain]').forEach((cv) => new Terrain(cv));
    document.querySelectorAll('[data-glass], [data-survey]').forEach((el) => new Glass(el));
    // dynamic glass (fixed nav) re-reads the terrain beneath it on scroll
    let ticking = false;
    addEventListener('scroll', () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => { ticking = false; glasses.forEach((g) => g.dynamic && g.draw()); });
    }, { passive: true });
    // drift loop (~30fps), only for visible drifting terrains
    let last = 0;
    const loop = (now) => {
      requestAnimationFrame(loop);
      if (reduceMotion.matches || root.classList.contains('motion-paused') || now - last < 33) return;
      const dt = (now - last) / 1000; last = now;
      const period = parseFloat(cssv('--terrain-drift')) || 48;
      terrains.forEach((T) => { if (T.o.drift && T.visible) { T.t += Math.min(dt, 0.1) * (6.283 / period); T.draw(); } });
      terrainByCanvas.forEach((T) => { if (!T.cv.id && T.o.drift && T.visible) { T.t += Math.min(dt, 0.1) * (6.283 / period); T.draw(); } });
    };
    requestAnimationFrame(loop);
  }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(boot);
})();
/* TERRAIN-RUNTIME:END */
