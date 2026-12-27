// Two provisional Ramnath exterior studies on mapped outlines. Proportions and orientation are unsurveyed.
// Recesses are sealed relief. All sides share one wall rhythm.
import { rgb, mix } from './geo.js';
const TEAL = rgb(0x52bcae), RED = rgb(0xa81f2c), CREAM = rgb(0xefe6cf), GREEN = rgb(0x86cc78), TAN = rgb(0xe3ae72), ORANGE = rgb(0xec9438), BLUE = rgb(0x2f7fb4), YELLOW = rgb(0xe6d336), DARK = rgb(0x2a231d), STONE = rgb(0x5e4f43), SLOT = mix(TEAL, DARK, .8);
const bead = (col, r0, r1, z0, z1) => [col, [[r0, z0], [r1, z0 + (z1 - z0) * .25], [r1, z0 + (z1 - z0) * .75], [r0, z1]]];
// Lengths of a LOOK are units of the photograph's fit, from the eaves up and inwards; half = half width of the eaves, apex = top of the crown.
// tiers: [inset, foot, colour, then inset and height of the white throat above]; crown: rings [colour, [[radius, height], ...]] from bottom to top.
const LOOK = {
  'larger shrine': { half: 3.55, apex: 6.24, folds: [.2, .36], mid: true, belt: true, last: [2.37, 3.37], teeth: { n: 44, r: 1.345, z: 4.215, tip: 1.395, low: 4.06 }, bowlMould: [[ORANGE, [[1.355, 3.99], [1.4, 4.025], [1.365, 4.06]]], [BLUE, [[1.335, 4.235], [1.38, 4.265], [1.325, 4.3]]]],
    tiers: [[0, 0, RED, 1.04, .78], [.7, .9, GREEN, 1.59, 1.6], [1.25, 1.71, TAN, 1.96, 2.26], [1.64, 2.38, GREEN, 2.14, 2.76], [1.86, 2.88, RED]],
    crown: [bead(BLUE, .86, .97, 3.36, 3.51), [CREAM, [[.84, 3.52], [.82, 3.62]]], [ORANGE, [[1.06, 3.64], [1.19, 3.69], [1.28, 3.76], [1.34, 3.85], [1.365, 3.96], [1.37, 4.07], [1.35, 4.16], [1.32, 4.2]]], [BLUE, [[1.33, 4.21], [1.34, 4.27], [1.3, 4.36], [1.15, 4.47]]],
      bead(CREAM, 1.08, 1.15, 4.48, 4.53), bead(BLUE, .95, 1.08, 4.54, 4.78), bead(RED, .8, .9, 4.79, 4.99), bead(CREAM, .7, .81, 5, 5.19), bead(RED, .54, .64, 5.2, 5.36), [BLUE, [[.52, 5.37], [.36, 5.52], [.16, 5.64]]], [RED, [[.14, 5.65], [.17, 5.71], [.29, 5.83], [.34, 5.95], [.33, 6]]], [GREEN, [[.2, 6.02], [.2, 6.1], [.15, 6.18], [.002, 6.24]]]] },
  'smaller shrine': { half: 2.68, apex: 3.97, folds: [.22, .4], mid: false, belt: false, last: [1.68, 2.16], knobs: { n: 10, r: 1.36, z: 2.69, size: .075 }, bowlMould: [[ORANGE, [[1.41, 2.49], [1.47, 2.52], [1.43, 2.55]]], [BLUE, [[1.42, 2.7], [1.47, 2.73], [1.42, 2.76]]]],
    tiers: [[0, 0, RED, .46, .53], [.12, .65, GREEN, .99, 1.18], [.65, 1.29, TAN, 1.74, 1.71], [1.4, 1.83, BLUE]],
    crown: [[CREAM, [[.84, 2.15], [.84, 2.19]]], [ORANGE, [[1, 2.2], [1.22, 2.23], [1.36, 2.31], [1.43, 2.4], [1.45, 2.5], [1.44, 2.6], [1.41, 2.67]]], [BLUE, [[1.43, 2.68], [1.44, 2.74], [1.4, 2.8]]], [CREAM, [[1.36, 2.81], [1.22, 2.9], [1.12, 2.97]]], [RED, [[1.11, 2.98], [1.11, 3.03], [1.04, 3.08]]],
      [CREAM, [[1.02, 3.09], [.8, 3.23], [.49, 3.38], [.17, 3.46]]], [RED, [[.12, 3.47], [.23, 3.55], [.29, 3.69], [.28, 3.76]]], bead(YELLOW, .27, .31, 3.77, 3.81), [RED, [[.27, 3.82], [.21, 3.89], [.15, 3.93], [.002, 3.97]]]] } };
const FOLD = .1, EAVE = .03, WALL = .26, BAND = .25, TAB = .15; // metres: depth of one fold, eaves and wall inside the outline; units: height of a band and of its tabs
/** P: outline, counter-clockwise; h0: foot of the wall below ground; fl: floor; s: a row of SHRINES. */
export function buildShrine({ P, h0, fl }, s, by, G) {
  const K = LOOK[s.part], top = s.wall, sv = (s.height - top) / K.apex, n = P.length, c = [0, 1].map(q => P.reduce((v, p) => v + p[q] / n, 0)), z = v => fl + v, up = v => z(top + v * sv);
  const g = (layer = 'plaster', grime = .12) => (by.plaster ||= new G()).on(layer, grime), dir = P.map((a, i) => { const b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; }), out = dir.map(e => [e[1], -e[0]]);
  const sh = Math.min(...P.map((p, i) => Math.abs((c[0] - p[0]) * out[i][0] + (c[1] - p[1]) * out[i][1]))) / K.half, m = v => EAVE + v * sh; // the narrow side sets the scale
  const inset = d => P.map((p, i) => { const u = out[(i + n - 1) % n], v = out[i], k = d / (1 + u[0] * v[0] + u[1] * v[1]); return [p[0] - (u[0] + v[0]) * k, p[1] - (u[1] + v[1]) * k]; });
  /** The five parts of every side of the folded plan: middle part d inside the outline, the corners two folds further in. */
  const parts = d => { const Q = inset(d + 2 * FOLD), [f, q] = K.folds; return Q.flatMap((a, i) => { const b = Q[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), e = dir[i], N = out[i], at = (u, o) => [a[0] + e[0] * u + N[0] * o, a[1] + e[1] * u + N[1] * o]; return [[0, f, 0], [f, q, 1], [q, 1 - q, 2], [1 - q, 1 - f, 1], [1 - f, 1, 0]].map(([u, v, o], k) => ({ k, L: L * (v - u), e, N, ang: Math.atan2(e[1], e[0]), at: (w, off = 0) => at(L * u + w, o * FOLD + off) })); }); };
  const plan = d => { const S = parts(d); return S.flatMap(q => q.k === 4 ? [q.at(0)] : [q.at(0), q.at(q.L)]); }; // the end of part 4 is the next corner
  /** Skin along a profile of [inset, height, colour, sky share], from the foot upwards. */
  const skin = (rows, layer, grime) => { let A = plan(rows[0][0]); for (let r = 1; r < rows.length; r++) { const [d, h, col, k = 1] = rows[r], [d0, z0, , k0 = 1] = rows[r - 1], B = d === d0 ? A : plan(d), w = g(layer, grime); for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length; w.quad([...A[i], z0], [...A[j], z0], [...B[j], h], [...B[i], h], col, 2, [k0, k0, k, k]); } A = B; } return A; };
  { const w = (by.stone ||= new G()).on('stone_khondalite', .6); for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; w.quad([...a, h0], [...b, h0], [...b, z(0)], [...a, z(0)], STONE, 2, [.6, .6, .95, .95]); } w.cap(P, z(0), STONE, 2, 1, .85); } // low dark plinth: the outline itself
  const t = v => z(top * v), W = WALL, B = W - .06, S = W - .01;
  skin(K.belt ? [[W - .04, t(0), TEAL, .7], [W - .04, t(.3), TEAL], [W, t(.32), TEAL], [W, t(.47), TEAL, .9], [B, t(.47), TEAL, .6], [B, t(.5), TEAL], [S, t(.5), TEAL, .6], [S, t(.515), SLOT, .5], [B, t(.515), TEAL, .6], [B, t(.532), TEAL], [S, t(.532), TEAL, .6], [S, t(.547), SLOT, .5], [B, t(.547), TEAL, .6], [B, t(.566), TEAL], [W, t(.566), TEAL, .9], [W, t(.744), TEAL, .8], [B, t(.75), TEAL, .7], [B, t(1), TEAL, .75]] // ledge, belt with two rows of slots, upper course
    : [[W, t(0), TEAL, .7], [W, t(.3), TEAL], [W, t(1), TEAL, .75]], 'plaster_stained', .3);
  for (const [d, a, b] of K.belt ? [[W - .04, 0, .3], [W, .32, .47], [W, .566, .744], [B, .75, 1]] : [[W, 0, 1]]) for (const q of parts(d)) for (const u of [...(q.k < 3 ? [.055, .165] : []), ...(q.k > 1 ? [q.L - .055, q.L - .165] : [])]) g('plaster_stained', .3).box(q.at(u), q.ang, .025, .03, t(a), t(b), TEAL, 2, { bottom: true }); // pairs of ribs at corners and folds
  // Slim pilaster divisions continue through the wall courses, without changing the mapped footprint.
  for (const [d, a, b] of K.belt ? [[W - .04, 0, .3], [W, .32, .47], [W, .566, .744], [B, .75, 1]] : [[W, 0, 1]]) for (const q of parts(d)) if (q.k === 2 && q.L > .7) for (const u of [q.L * .18, q.L * .82]) {
    g('plaster_stained', .26).box(q.at(u, .045), q.ang, .067, .065, t(a), t(b), TEAL, 2, { bottom: true });
    if (a < .225 && b > .19) g('plaster_stained', .24).box(q.at(u, .05), q.ang, .085, .07, t(Math.max(a, .19)), t(Math.min(b, .225)), TEAL, 2, { bottom: true });
  }
  if (K.belt) for (const q of parts(W - .04)) if (q.L > .6) g('plaster_stained', .3).box(q.at(q.L / 2), q.ang, .035, .025, t(.5), t(.547), TEAL, 2, { bottom: true });
  if (K.belt) {
    // A pair of narrow, dark ornamental slots and their raised teeth run round the photographed wall type.
    for (const q of parts(S)) for (let u = .13; u < q.L - .1; u += .15) for (const [a, b] of [[.518, .528], [.535, .545]])
      g('plaster_stained', .22).box(q.at(u, .016), q.ang, .032, .022, t(a), t(b), TEAL, 2, { bottom: true });
    // Small tiered canopies sit over dark, closed panels. They never cut through the underlying wall skin.
    for (const q of parts(W)) if (q.k === 2 && q.L > 1.1) {
      const u = q.L / 2, hw = Math.min(.31, q.L * .18), face = (a, b, half, off, col) => g('plaster_stained', .3).quad([...q.at(u - half, off), t(a)], [...q.at(u + half, off), t(a)], [...q.at(u + half, off), t(b)], [...q.at(u - half, off), t(b)], col, 2);
      face(.32, .465, hw * .7, .02, SLOT);
      for (const v of [-1, 1]) g('plaster_stained', .24).box(q.at(u + v * hw * .73, .03), q.ang, .027, .04, t(.315), t(.47), TEAL, 2, { bottom: true });
      for (const [half, a, b, off, depth] of [[hw * .98, .475, .515, .045, .055], [hw * .82, .578, .625, .02, .045], [hw * .61, .625, .675, .02, .045], [hw * .4, .675, .715, .02, .045]])
        g('plaster_stained', .25).box(q.at(u, off), q.ang, half, depth, t(a), t(b), TEAL, 2, { bottom: true });
      for (const [half, a, b] of [[hw * .83, .578, .589], [hw * .62, .625, .636], [hw * .41, .675, .686]])
        g('plaster_stained', .35).box(q.at(u, .048), q.ang, half, .026, t(a), t(b), mix(TEAL, DARK, .38), 2, { bottom: true });
    }
  }
  const rows = [[K.belt ? B : W, z(top), TEAL, .55]]; K.tiers.forEach(([d, h, col, d1, h1], i) => { // roof: soffit, painted band, white slope, throat under the next band
    if (i) rows.push([m(d) + .06, up(h), CREAM, .6]); rows.push([m(d), up(h), i ? col : TEAL, .6], [m(d), up(h + BAND), col], [m(d) + .05, up(h + BAND), col], i < K.tiers.length - 1 ? [m(d1), up(h1), CREAM, .7] : [m(K.last[0]), up(K.last[1]), CREAM]); });
  const E = skin(rows, 'plaster', .15); for (let i = 0; i < E.length; i++) g('plaster', .15).tri([...c, up(K.last[1])], [...E[i], up(K.last[1])], [...E[(i + 1) % E.length], up(K.last[1])], CREAM, 2);
  // Raised radial ribs articulate each pale sloping throat; their ends remain inset from the outline.
  for (const [d, h, , d1, h1] of K.tiers.slice(0, -1)) {
    const lower = parts(m(d) + .05), upper = parts(m(d1));
    for (let i = 0; i < lower.length; i++) {
      const a = lower[i], b = upper[i], N = Math.max(1, Math.floor(a.L / .39));
      for (let j = 1; j <= N; j++) {
        const f = j / (N + 1), span = Math.min(.052, a.L / (N + 1) * .22), lo = v => [...a.at(a.L * f + v), up(h + BAND)], hi = v => [...b.at(b.L * f + v), up(h1)], peak0 = [...a.at(a.L * f, .033), up(h + BAND)], peak1 = [...b.at(b.L * f, .033), up(h1)];
        g('plaster', .1).quad(lo(-span), peak0, peak1, hi(-span), CREAM, 2);
        g('plaster', .1).quad(peak0, lo(span), hi(span), peak1, CREAM, 2);
      }
    }
  }
  /** A rounded tab of the band, on part q at u: closed all round. */
  const tab = (q, u, hw, za, zb, col) => { const w = g(), zm = za + (zb - za) * .65, x = [[-hw, za], [hw, za], [hw, zm], [hw * .5, zb], [-hw * .5, zb], [-hw, zm]], F = x.map(([v, h]) => [...q.at(u + v, .015), h]), R = x.map(([v, h]) => [...q.at(u + v, -.055), h]); w.quad(F[0], F[1], F[2], F[5], col, 2); w.quad(F[5], F[2], F[3], F[4], col, 2); w.quad(R[1], R[0], R[5], R[2], col, 2); w.quad(R[2], R[5], R[4], R[3], col, 2); for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; w.quad(F[j], F[i], R[i], R[j], col, 2); } };
  for (const [d, h, col] of K.tiers) for (const q of parts(m(d))) {
    const hw = Math.min(.09, q.L * .2); for (const u of [hw + .004, q.L - hw - .004]) tab(q, u, hw, up(h) + .01, up(h + BAND + TAB), col);
    if (K.mid && q.L > .5) tab(q, q.L / 2, .07, up(h + BAND * .5), up(h + BAND + TAB), col);
    const count = Math.floor(q.L / .34); for (let j = 1; j < count; j++) { const u = q.L * j / count; if (u > .2 && u < q.L - .2 && (!K.mid || Math.abs(u - q.L / 2) > .15)) tab(q, u, .044, up(h + BAND * .34), up(h + BAND + TAB * .65), col); }
  }
  let end = null; for (const [col, ring] of K.crown) { const p = ring.map(([r, h]) => [r * sh, up(h)]); if (end) g().lathe(c, [end, p[0]], 36, col, 2); g().lathe(c, p, 36, col, 2); end = p[p.length - 1]; }
  for (const [col, ring] of K.bowlMould) g().lathe(c, ring.map(([r, h]) => [r * sh, up(h)]), 36, col, 2);
  const on = (r, a, h) => [c[0] + Math.cos(a) * r * sh, c[1] + Math.sin(a) * r * sh, up(h)];
  if (K.teeth) { const { n: N, r, z: h, tip, low } = K.teeth, q = Math.PI / N; for (let i = 0; i < N; i++) { const a = 2 * q * i; g().tri(on(tip, a, low), on(r, a + q, h), on(r, a - q, h), BLUE, 2); } }
  if (K.knobs) { const { n: N, r, z: h, size: v } = K.knobs; for (let i = 0; i < N; i++) { const [x, y, f] = on(r, i / N * 2 * Math.PI, h); g().lathe([x, y], [[v * sh, f], [v * sh, f + v * 1.2], [v * .7 * sh, f + v * 2], [.002, f + v * 2.3]], 8, BLUE, 2); } }
}
