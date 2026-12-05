// Run: node branding/evolution-v1.5/scripts/generate-assets.mjs
// Writes deterministic SVG assets for the v2 "Terrain & lens" proposal.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { makeField, contours, chain, toPath } from './terrain.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');
const C = { g800: '#1A1B1E', g700: '#26282D', g600: '#3A3D44', g500: '#5A5E68', bone: '#F4F2EC', black: '#0A0A0B', voltage: '#C6F24E' };

function terrainPaths(seed, W, H, opts = {}) {
  const f = makeField(seed);
  const lv = contours(f, W, H, { step: 4, scale: opts.scale ?? 520, levels: opts.levels ?? 20, ...opts });
  return lv.map((l) => ({ idx: l.idx, d: toPath(chain(l.segs)) })).filter((l) => l.d);
}

// 1 · Pattern: contours
{
  const W = 800, H = 800, seed = 412;
  const ls = terrainPaths(seed, W, H);
  const datum = 13;
  const body = ls.map((l) => {
    const cls = l.idx === datum ? 'datum' : l.idx % 5 === 0 ? 'index' : 'contour';
    return `<path class="${cls}" d="${l.d}"/>`;
  }).join('\n');
  writeFileSync(join(OUT, 'pattern-terrain-contours.svg'),
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" fill="none" stroke-linecap="square" stroke-linejoin="round">
<!-- AXIAL v2 · TERRAIN · SEED ${String(seed).padStart(4, '0')} -->
<style>.contour{stroke:${C.g700};stroke-width:1}.index{stroke:${C.g600};stroke-width:1}.datum{stroke:${C.voltage};stroke-width:1}</style>
<rect width="${W}" height="${H}" fill="${C.black}"/>
${body}
</svg>
`);
}

// 2 · Pattern: survey (contours + orthogonal grid + ticks + labels)
{
  const W = 800, H = 800, seed = 412;
  const ls = terrainPaths(seed, W, H);
  const grid = [];
  for (let x = 0; x <= W; x += 80) grid.push(`<line x1="${x}" y1="0" x2="${x}" y2="${H}"/>`);
  for (let y = 0; y <= H; y += 80) grid.push(`<line x1="0" y1="${y}" x2="${W}" y2="${y}"/>`);
  const ticks = [];
  for (let x = 0; x <= W; x += 16) ticks.push(`<line x1="${x}" y1="0" x2="${x}" y2="${x % 80 ? 4 : 8}"/>`);
  for (let y = 0; y <= H; y += 16) ticks.push(`<line x1="0" y1="${y}" x2="${y % 80 ? 4 : 8}" y2="${y}"/>`);
  const labels = [];
  for (let x = 80; x < W; x += 160) labels.push(`<text x="${x + 4}" y="20">${String(x).padStart(4, '0')}</text>`);
  writeFileSync(join(OUT, 'pattern-terrain-survey.svg'),
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" fill="none" stroke-linecap="square">
<!-- AXIAL v2 · SURVEY GRID OVER TERRAIN · SEED 0412 -->
<style>.contour{stroke:${C.g800};stroke-width:1}.index{stroke:${C.g700};stroke-width:1}.grid line{stroke:${C.g600};stroke-width:1;stroke-opacity:.5}.tick line{stroke:${C.g500};stroke-width:1}.label{font:500 10px 'JetBrains Mono',monospace;fill:${C.g500};letter-spacing:.06em}</style>
<rect width="${W}" height="${H}" fill="${C.black}"/>
${ls.map((l) => `<path class="${l.idx % 5 === 0 ? 'index' : 'contour'}" d="${l.d}"/>`).join('\n')}
<g class="grid">${grid.join('')}</g>
<g class="tick">${ticks.join('')}</g>
<g class="label">${labels.join('')}</g>
</svg>
`);
}

// 3 · Icon + avatars (v1.5.1): the terrain is a full-bleed texture behind the cross.
// Built for the common social containers: square source, cropped to a circle by Instagram, X and
// LinkedIn (people), shown square by LinkedIn (company). Everything that matters sits inside the
// inscribed circle; the texture runs to the edges so any crop still reads as terrain.
const pad4 = (n) => String(Math.round(n)).padStart(4, '0');
function crossParts(S, k, gap) {
  const o = S / 2 - 12 * k;
  const r = (x, y, w, h, g = 0) => `<rect x="${+(o + x * k - g).toFixed(1)}" y="${+(o + y * k - g).toFixed(1)}" width="${+(w * k + 2 * g).toFixed(1)}" height="${+(h * k + 2 * g).toFixed(1)}"/>`;
  return { solid: r(10, 1, 4, 22) + r(2, 10, 20, 4), keepout: r(10, 1, 4, 22, gap) + r(2, 10, 20, 4, gap),
    rects: [[10, 1, 4, 22], [2, 10, 20, 4]].map(([x, y, w, h]) => [o + x * k - gap, o + y * k - gap, w * k + 2 * gap, h * k + 2 * gap]) };
}
// terrain behind the cross: main summit in the upper-right quadrant (between the arms), a saddle
// and a lower hill opposite, plus seeded noise. Contours pass behind the cross like a map under a pin.
const SUMMIT = [0.71, 0.29];
function textureField(seed, amp) {
  const base = makeField(seed, 8);
  const hill = (u, v, x, y, sx, sy, h) => h * Math.exp(-(((u - x) / sx) ** 2 + ((v - y) / sy) ** 2) / 2);
  return (u, v) => hill(u, v, SUMMIT[0], SUMMIT[1], 0.2, 0.17, 1.1) + hill(u, v, 0.22, 0.78, 0.22, 0.2, 0.7)
    - hill(u, v, 0.15, 0.2, 0.18, 0.18, 0.35) + amp * base(u * 1.4 + 0.15, v * 1.4 + 0.1);
}
const inside = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
  const [xi, yi] = pts[i], [xj, yj] = pts[j];
  if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const hitsRects = (pts, rects) => pts.some(([x, y]) => rects.some(([rx, ry, w, h]) => x >= rx && x <= rx + w && y >= ry && y <= ry + h));
function textureTile(S, { seed = 7, amp = 0.3, k, gap, n, step = 3 }) {
  const f = textureField(seed, amp), c = crossParts(S, k, gap);
  let lo = Infinity, hi = -Infinity;
  for (let y = 0; y <= S; y += 4) for (let x = 0; x <= S; x += 4) { const z = f(x / S, y / S); lo = Math.min(lo, z); hi = Math.max(hi, z); }
  const sx = SUMMIT[0] * S, sy = SUMMIT[1] * S, R = S * 0.46;
  const ls = Array.from({ length: n }, (_, i) => {
    const lv = lo + ((i + 0.5) / n) * (hi - lo);
    const [l] = contours(f, S, S, { step, scale: S, levels: 1, min: lv, max: lv });
    return { i, lines: chain(l.segs) };
  });
  // datum: the largest closed ring around the summit that stays clear of the cross and inside the circle crop
  let datum = -1;
  for (let i = 0; i < n; i++) {
    const ring = ls[i].lines.filter((p) => p.length > 12 && inside(p, sx, sy));
    if (ring.length === 1 && !hitsRects(ring[0], c.rects) && ring[0].every(([x, y]) => Math.hypot(x - S / 2, y - S / 2) < R)) {
      datum = i; ls[i].ring = ring; break;
    }
  }
  if (datum < 0) throw new Error('no datum ring fits between the cross and the circle crop');
  return { c, ls: ls.map((l) => ({ i: l.i, datum: l.i === datum, d: toPath(l.i === datum ? l.ring : l.lines),
    // the datum level's other islands stay neutral
    rest: l.i === datum ? toPath(l.lines.filter((p) => !l.ring.includes(p))) : '' })) };
}
// Monochrome, like the benchmark mark (approved 2026-12-05): Bone on Black and Black on Bone.
// No Voltage: the datum ring is drawn at full ink, index curves at 50%, the rest at 30%.
function avatar(file, { theme = 'dark', n, k, gap, stroke, amp, note }) {
  const S = 512, { c, ls } = textureTile(S, { k, gap, n, amp });
  const T = theme === 'dark' ? { bg: C.black, ink: C.bone } : { bg: C.bone, ink: C.black };
  const op = (l) => (l.datum ? 1 : l.i % 4 === 0 ? 0.5 : 0.3);
  const paths = ls.map((l) => `<path d="${l.d}" stroke-opacity="${op(l)}"/>` + (l.rest ? `<path d="${l.rest}" stroke-opacity="0.3"/>` : '')).join('\n');
  writeFileSync(join(OUT, file),
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" fill="none">
<!-- AXIAL v1.5 · TOPO AVATAR · ${note} · circle-safe (IG / X / LinkedIn) · SEED 0007 -->
<mask id="av-keep"><rect width="${S}" height="${S}" fill="#fff"/><g fill="#000">${c.keepout}</g></mask>
<rect width="${S}" height="${S}" fill="${T.bg}"/>
<g mask="url(#av-keep)" stroke="${T.ink}" stroke-width="${stroke}" stroke-linecap="square" stroke-linejoin="round">
${paths}
</g>
<g fill="${T.ink}">${c.solid}</g>
</svg>
`);
}
// L matches the benchmark mark tile scaled to 512 (k 3.5 → 7.5, 14 curves, 1.5px → 3.2)
const AV_L = { n: 14, k: 7.5, gap: 15, stroke: 3.2, amp: 0.25 }, AV_S = { n: 8, k: 8.5, gap: 22, stroke: 6, amp: 0.2 };
avatar('axial-avatar-topo.svg', { ...AV_L, note: 'Bone on Black · 96px+' });
avatar('axial-avatar-topo-light.svg', { ...AV_L, theme: 'light', note: 'Black on Bone · 96px+' });
avatar('axial-avatar-topo-sm.svg', { ...AV_S, note: 'Bone on Black · 32-64px' });
avatar('axial-avatar-topo-sm-light.svg', { ...AV_S, theme: 'light', note: 'Black on Bone · 32-64px' });
// icon: same tile in currentColor, transparent, for inline use (benchmark mark)
{
  const S = 240, { c, ls } = textureTile(S, { k: 3.5, gap: 7, n: 14, amp: 0.25, step: 2 });
  writeFileSync(join(OUT, 'axial-benchmark-mark.svg'),
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" fill="none">
<!-- AXIAL v1.5 · BENCHMARK MARK · cross over a terrain tile · datum at full ink · SEED 0007 -->
<mask id="bm-keep"><rect width="${S}" height="${S}" fill="#fff"/><g fill="#000">${c.keepout}</g></mask>
<g mask="url(#bm-keep)" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="round">
${ls.map((l) => `<path d="${l.d}" stroke-opacity="${l.datum ? 1 : l.i % 4 === 0 ? 0.5 : 0.3}"/>` + (l.rest ? `<path d="${l.rest}" stroke-opacity="0.3"/>` : '')).join('\n')}
</g>
<g fill="currentColor">${c.solid}</g>
</svg>
`);
}

// 4 · Wordmarks with terrain (two directions)
const WM = `font-family="'Inter Display', 'Inter', system-ui, sans-serif" font-weight="600" font-size="96" letter-spacing="-0.02em"`;
const MONO = `font-family="'JetBrains Mono', monospace" font-size="10" font-weight="500" letter-spacing="0.06em"`;
function ruler(x0, x1, y) {
  const t = [`<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}"/>`];
  for (let x = x0; x <= x1; x += 20) { const big = (x - x0) % 140 === 0; t.push(`<line x1="${x}" y1="${y - (big ? 4 : 2)}" x2="${x}" y2="${y + (big ? 4 : 2)}"/>`); }
  return t.join('');
}
// A · contour field: the letters sit on a survey sheet; the terrain flows around them (knockout),
// monochrome: no Voltage datum and no crosshair (approved 2026-12-05).
{
  const W = 800, H = 240, seed = 240;
  const base = makeField(seed, 7), sx = 560, sy = 70;
  const f = (u, v) => 0.9 * Math.exp(-(((u * W - sx) / 90) ** 2 + ((v * H - sy) / 60) ** 2) / 2) + 0.5 * base(u * 2.4, v * 0.9);
  const n = 22;
  let lo = Infinity, hi = -Infinity;
  for (let y = 0; y <= H; y += 4) for (let x = 0; x <= W; x += 4) { const z = f(x / W, y / H); lo = Math.min(lo, z); hi = Math.max(hi, z); }
  const ls = Array.from({ length: n }, (_, i) => {
    const lv = lo + ((i + 0.5) / n) * (hi - lo);
    const [l] = contours((u, v) => f(u * H / W, v), W, H, { step: 3, scale: H, levels: 1, min: lv, max: lv });
    return { i, lines: chain(l.segs) };
  });
  const body = ls.map((l) => `<path d="${toPath(l.lines)}" stroke-opacity="${l.i % 5 === 0 ? 0.42 : 0.2}"/>`).join('\n');
  const corner = (x, y, dx, dy) => `<path d="M${x} ${y + dy * 12}V${y}H${x + dx * 12}"/>`;
  writeFileSync(join(OUT, 'axial-wordmark-terrain.svg'),
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" fill="none">
<!-- AXIAL v1.5 · WORDMARK · A · contour sheet · letters knock out the terrain · currentColor (Bone on Black, Black on Bone) · SEED 0240 -->
<mask id="wmA-keep"><rect width="${W}" height="${H}" fill="#fff"/>
<text ${WM} x="400" y="148" text-anchor="middle" fill="#000" stroke="#000" stroke-width="18" stroke-linejoin="round">AXIAL LABS</text></mask>
<g mask="url(#wmA-keep)" stroke="currentColor" stroke-width="1" stroke-linecap="square" stroke-linejoin="round">
${body}
</g>
<g stroke="currentColor" stroke-width="1" stroke-linecap="square" stroke-opacity="0.6">
${corner(8, 8, 1, 1)}${corner(W - 8, 8, -1, 1)}${corner(8, H - 8, 1, -1)}${corner(W - 8, H - 8, -1, -1)}
<g stroke-opacity="0.5">${ruler(120, 680, 196)}</g>
</g>
<text ${WM} x="400" y="148" text-anchor="middle" fill="currentColor">AXIAL LABS</text>
<g ${MONO} fill="currentColor" fill-opacity="0.6">
<text x="120" y="216">0000</text><text x="400" y="216" text-anchor="middle">TERRAIN · SEED 0240</text><text x="680" y="216" text-anchor="end">0560</text>
</g>
</svg>
`);
}
console.log('assets written to', OUT);
