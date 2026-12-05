// AXIAL LABS · v2 · Terrain field + marching squares (dependency-free)
// Same code is inlined in the HTML deliverables (keep in sync).

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Field in normalized space (u,v) roughly 0..aspect, 0..1. Returns ~0..1.
export function makeField(seed, hillsN = 9) {
  const r = rng(seed);
  const hills = Array.from({ length: hillsN }, (_, i) => ({
    x: r() * 1.8 - 0.2, y: r() * 1.2 - 0.1,
    s: 0.12 + r() * 0.28,
    h: (i === 0 ? 1.3 : (r() * 1.6 - 0.6)),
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

// Marching squares. Returns array of levels: { level, idx, segs: [x1,y1,x2,y2,...] }
export function contours(field, W, H, { step = 6, scale = 900, levels = 22, min = -0.6, max = 1.5, t = 0, ox = 0, oy = 0 } = {}) {
  const cols = Math.ceil(W / step) + 1, rows = Math.ceil(H / step) + 1;
  const g = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++)
    g[j * cols + i] = field((i * step + ox) / scale, (j * step + oy) / scale, t);
  const out = [];
  for (let L = 0; L < levels; L++) {
    const lv = min + ((L + 0.5) / levels) * (max - min);
    const segs = [];
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
      const a = g[j * cols + i], b = g[j * cols + i + 1], c = g[(j + 1) * cols + i + 1], d = g[(j + 1) * cols + i];
      const k = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0);
      if (k === 0 || k === 15) continue;
      const x = i * step, y = j * step;
      const T = () => [x + step * (lv - a) / (b - a), y];
      const R = () => [x + step, y + step * (lv - b) / (c - b)];
      const B = () => [x + step * (lv - d) / (c - d), y + step];
      const Lf = () => [x, y + step * (lv - a) / (d - a)];
      const add = (p, q) => segs.push(p[0], p[1], q[0], q[1]);
      switch (k) {
        case 1: case 14: add(Lf(), B()); break;
        case 2: case 13: add(B(), R()); break;
        case 3: case 12: add(Lf(), R()); break;
        case 4: case 11: add(T(), R()); break;
        case 5: add(Lf(), T()); add(B(), R()); break;
        case 10: add(T(), R()); add(Lf(), B()); break;
        case 6: case 9: add(T(), B()); break;
        case 7: case 8: add(Lf(), T()); break;
      }
    }
    out.push({ level: lv, idx: L, segs });
  }
  return out;
}

// Chain segments into polylines (for compact SVG output).
export function chain(segs, prec = 1) {
  const key = (x, y) => x.toFixed(prec) + ',' + y.toFixed(prec);
  const map = new Map(), used = new Uint8Array(segs.length / 4);
  for (let s = 0; s < segs.length / 4; s++) for (const e of [0, 1]) {
    const k = key(segs[s * 4 + e * 2], segs[s * 4 + e * 2 + 1]);
    (map.get(k) || map.set(k, []).get(k)).push(s);
  }
  const lines = [];
  const next = (x, y) => { for (const s of map.get(key(x, y)) || []) if (!used[s]) return s; return -1; };
  for (let s0 = 0; s0 < used.length; s0++) {
    if (used[s0]) continue;
    used[s0] = 1;
    let pts = [[segs[s0 * 4], segs[s0 * 4 + 1]], [segs[s0 * 4 + 2], segs[s0 * 4 + 3]]];
    for (const dir of [1, 0]) {
      for (;;) {
        const end = dir ? pts[pts.length - 1] : pts[0];
        const s = next(end[0], end[1]);
        if (s < 0) break;
        used[s] = 1;
        const p1 = [segs[s * 4], segs[s * 4 + 1]], p2 = [segs[s * 4 + 2], segs[s * 4 + 3]];
        const nxt = key(...p1) === key(...end) ? p2 : p1;
        dir ? pts.push(nxt) : pts.unshift(nxt);
      }
    }
    lines.push(pts);
  }
  return lines;
}

export const toPath = (lines) =>
  lines.map((p) => 'M' + p.map(([x, y]) => `${+x.toFixed(1)} ${+y.toFixed(1)}`).join('L')).join('');
