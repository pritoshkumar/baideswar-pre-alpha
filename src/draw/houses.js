// Houses stand on the mapped footprints exactly, inner rings included. Everything above the outline is invented: see src/house_plan.js.
import { T, Geo, rgb, mix } from './geo.js'; import { hash } from '../world.js'; import { housePlan } from '../house_plan.js'; import { shrineOf } from '../landmarks.js'; import { buildShrine } from './shrine.js'; import { islandOf, buildIsland } from './island_shrine.js';
import { timberPorchPost } from './porch_craft.js';
const PASTEL = [0xd6d1c3, 0xd2c8ae, 0xdacfb6, 0xc9bfa9, 0xd0be9a, 0xcfc4b2, 0xdcd8cd, 0xb9c4b4, 0xb3c1c9, 0xdcc3b4, 0xb1c5cc, 0xe0cf9c, 0xb4cfb8, 0xd3a68c] /* limewash, cream, pale ochre; muted tints */.map(h => rgb(h)), MUD = [0xa28769, 0xad9273, 0x8f775d, 0xb8a183].map(h => rgb(h)), LIME = rgb(0xdcd6c8), LAT = rgb(0xa27058);
const TILE = rgb(0x9a6a53), THATCH = rgb(0x94825f), TIN = rgb(0x9a9c9b), RUST = rgb(0x86695a), CON = rgb(0xa9a59b), WOOD = rgb(0x6a4d36), DARK = rgb(0x241f1b), BLUE = rgb(0x4b7088), GRN = rgb(0x4c6d58), OXIDE = rgb(0x84604f), GREY = rgb(0x8d8880), TANK = rgb(0x26272a), FOOT = rgb(0x8d857a), BANDS = [OXIDE, GREY, rgb(0x68838f), rgb(0x67806d), rgb(0x92594a), rgb(0xa58d63)], ROOFS = [0xb9b5ab, 0xc6c2b8, 0xa9a59b, 0xcfcbc2, 0x9d9a93, 0xb4aea0, 0xa58a78].map(h => rgb(h)) /* pale, off-white, grey, now and then brownish */;
const KEY = { plaster: 'plaster', stone: 'brick', concrete: 'concrete', wood: 'wood', thatch: 'roof_thatch', tile: 'roof_tile', sheet: 'metal_sheet', terrace: 'roof_terrace', verge: 'earth' };
// Weathering and roof tone are modelled, not observed on any house: multipliers on the vertex colour only, no vertex, layer or shade is touched.
const soil = (d, a = 1, b = 1.08, c = 1.2) => [1 - d * a, 1 - d * b, 1 - d * c];
const tone = (G, from, f) => { for (let i = from; i < G.count; i++) { const k = f(G.p[3 * i], -G.p[3 * i + 2], G.p[3 * i + 1], i - from); for (let q = 0; q < 3; q++) G.c[3 * i + q] *= k[q]; } };
const spot = (x, y, s) => hash(Math.round(x * 20), Math.round(y * 20), s); // by position, so that walls meeting at a corner agree
/** Age of a lime coat by height: damp at the foot, faint patching, rain streaks under the eaves, nothing at the head (gables and parapets join there). */
const limeAge = (n, z0, zm, ze, top) => { const age = .35 + .65 * hash(n, 71); return (x, y, z) => { const K = [[z0, age * (.07 + .07 * spot(x, y, 8 * n + 1))], [zm, age * .045 * spot(x, y, 8 * n + 2)], [ze, age * (.01 + .06 * spot(x, y, 8 * n + 3))], [top, 0]]; let j = 0; while (j < 2 && z > K[j + 1][0]) j++; const [a, u] = K[j], [b, v] = K[j + 1], t = Math.max(0, Math.min(1, (z - a) / (b - a || 1))); return soil(u + (v - u) * t); }; };
const ROOF_WEAR = { tile: [1, 1.05, 1.12], thatch: [1, 1, .9], sheet: [.5, 1, 1.3] }; // damp tile, greying straw, a little rust
/** plain: without the tenth version's painted lines, door panels, ventilators and shutters; only for the comparison with the third version (tools/pin_placement.mjs). */
export function buildHouse(W, n, by, plain = false) {
  const b = W.buildings[n], { P: OUT, shell: P, holes, porch, front: face, sun, hood, closed, A, o, t, storeys, small, h0, fl, H, top } = housePlan(W, n), G = (k, layer = KEY[k], grime = 0) => (by[k] ||= new Geo()).on(layer, grime), r = k => hash(n, k);
  const mud = t === 'thatch' ? r(3) < .75 : t === 'tile' ? r(3) < .45 : t === 'tin' && r(3) < .3, col = t === 'plain' ? CON : mud ? MUD[Math.floor(r(4) * 4)] : r(5) < .16 ? LIME : r(5) < .27 ? LAT : PASTEL[Math.floor(r(4) * PASTEL.length)], brick = !mud && r(5) >= .16 && r(5) < .27;
  const coat = brick ? 'brick' : t === 'plain' ? 'concrete' : mud ? 'mud' : r(14) < .34 ? 'plaster_stained' : 'plaster', soft = mud ? 'mud' : 'plaster', wall = (g = 0) => G(brick ? 'stone' : 'plaster', coat, g), shift = 7 * r(15), band = mud ? mix(col, OXIDE, .35) : brick ? GREY : BANDS[Math.floor(r(6) ** 1.35 * 6)], seam = !small && !mud && r(19) < .5, shutters = !plain && !mud && !small && t !== 'plain' && r(20) < .3, LEAF = [WOOD, BLUE, GRN, WOOD, rgb(0x8a4a38), rgb(0x5c7f8c), rgb(0x7a8a58)], bh = small || t === 'plain' ? .12 : [.4, .4, .62, .85][Math.floor(r(16) * 4)], trim = t === 'rcc' && !brick && r(17) < .55 ? mix(band, LIME, .15) : null;
  apron(W, G('verge'), OUT);
  const m = P.length, edges = [P, ...holes].flatMap((R, q) => R.map((a, i) => [a, R[(i + 1) % R.length], q ? -1 : i]));
  for (const [a, c, i] of edges) {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < .05) continue;
    const e = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], N = [e[1], -e[0]], at = (u, off = 0) => [a[0] + e[0] * u + N[0] * off, a[1] + e[1] * u + N[1] * off];
    G('plaster', mud ? 'mud' : 'concrete', .75).quad([...a, h0], [...c, h0], [...c, fl], [...a, fl], mud ? mix(MUD[2], GREY, .3) : FOOT, 2, [.45, .45, .85, .85]); G('plaster', soft, .5).quad([...a, fl], [...c, fl], [...c, fl + bh], [...a, fl + bh], band, 2, [.72, .72, .9, .9]);
    { const zm = fl + bh + (top - fl - bh) * .36, flat = t === 'rcc' || t === 'plain' || t === 'tinflat', ze = top - (flat ? .5 : .75), dirt = mix(col, MUD[0], mud ? 0 : .22); // splashed base, clean middle, shade under the eaves
      const aged = !plain && (coat === 'plaster' || coat === 'plaster_stained') ? limeAge(n, fl + bh, zm, ze, top) : null;
      /* painted line over the coloured base; at a second storey the edge of the floor slab: cut into the wall itself, so that no outline grows */ const lines = L > .6 && !plain ? [...(seam ? [[fl + bh, fl + bh + .05, LIME]] : []), ...Array.from({ length: storeys - 1 }, (_, q) => [fl + (q + 1) * H - .14, fl + (q + 1) * H + .06, trim || mix(col, CON, .55)])] : [];
      for (const [z0, z1, c0, c1, k0, k1, g0, g1] of cut([[fl + bh, zm, dirt, col, .8, 1, .85, .12], [zm, ze, col, col, 1, 1, .12, .1], [ze, top, col, col, 1, flat ? .92 : .5, .1, flat ? .55 : .3]], lines)) { const w = wall(g0), o = w.count; w.v(...a, z0, ...N, 0, shift, z0 - fl, c0, k0); w.v(...c, z0, ...N, 0, shift + L, z0 - fl, c0, k0); wall(g1); w.v(...c, z1, ...N, 0, shift + L, z1 - fl, c1, k1); w.v(...a, z1, ...N, 0, shift, z1 - fl, c1, k1); w.i.push(o, o + 1, o + 2, o, o + 2, o + 3); if (aged) tone(w, o, aged); } }
    const pane = (u, w, z0, z1, c1, k, off = .025, f = [1, 1, 1, 1]) => G(k, k === 'plaster' ? 'plaster' : c1 === BLUE || c1 === GRN ? 'wood_painted' : c1 === LIME ? 'plaster' : 'wood', .25).quad([...at(u - w / 2, off), z0], [...at(u + w / 2, off), z0], [...at(u + w / 2, off), z1], [...at(u - w / 2, off), z1], c1, 1, f);
    const front = i === face, open9 = r(9) < .3 && !small && !closed, paint = LEAF[Math.floor(r(8) * 7)];
    if (t !== 'plain' && i >= 0) for (let s = 0; s < storeys; s++) {
      const z = fl + s * H, open = [];
      if (front && s === 0 && L > 1.3) { const w = small ? .8 : 1, zd = porch ? z : Math.min(z, W.ground(...at(L / 2, .15)) + .16); /* the sill follows the ground in front */ pane(L / 2, w + .22, zd, zd + (small ? 1.75 : 2.05), mud ? WOOD : LIME, 'wood', .02); pane(L / 2, w, zd, zd + (small ? 1.65 : 1.95), open9 ? DARK : paint, 'wood', open9 || plain ? .035 : .028); if (!open9 && !plain) { const zt = zd + (small ? 1.65 : 1.95), dk = mix(paint, DARK, .45); pane(L / 2, w, zd, zd + .12, dk, 'wood', .035); pane(L / 2, .018, zd + .03, zt - .02, dk, 'wood', .035); if (!small) for (const q of [-1, 1]) for (const [a0, a1] of [[.14, .46], [.54, .9]]) pane(L / 2 + q * w * .25, w * .3, zd + (zt - zd) * a0, zd + (zt - zd) * a1, mix(paint, DARK, .16), 'wood', .033); if (!small && !porch && !mud && r(21) < .5) { pane(L / 2, .74, zt + .16, zt + .36, LIME, 'wood', .02); pane(L / 2, .64, zt + .19, zt + .33, DARK, 'wood', .03); } } if (L > 5.4) open.push(L * .2, L * .8); if (porch && L > 11) { for (const u of [L * .35, L * .65]) { pane(u, 1.2, z, z + 2.05, mud ? WOOD : LIME, 'wood', .02); pane(u, .95, z, z + 1.95, paint, 'wood', .035); } } } else if (!small && L > 2.6) { const k = Math.min(3, Math.max(1, Math.floor(L / 3.6))); for (let q = 0; q < k; q++) if (hash(n, i * 9 + q, s + 3) < (mud ? .4 : .75)) open.push(L * (q + .5) / k); }
      for (const u of open) { const w = mud ? .55 : 1, y0 = z + (mud ? 1.15 : .95), y1 = z + (mud ? 1.7 : 2.05); pane(u, w + .16, y0 - .08, y1 + .08, mud ? WOOD : LIME, 'plaster', .02); pane(u, w, y0, y1, DARK, 'plaster', .03); for (let q = 1; q < (mud ? 3 : 4); q++) pane(u - w / 2 + w * q / (mud ? 3 : 4), .035, y0, y1, paint, 'wood', .045);
        if (shutters && L > open.length * 2.35 + (front && s === 0 ? 1.6 : 0) && u - w > .15 && u + w < L - .15) for (const g of [-1, 1]) { pane(u + g * w * .8, w * .44, y0 - .02, y1 + .02, paint, 'wood', .012); pane(u + g * w * .8, w * .3, y0 + .1, y1 - .1, mix(paint, DARK, .2), 'wood', .018); }
        const deep = front ? hood : .45; if (t === 'rcc' && deep && !(porch && front && s === 0)) { const x0 = u - w / 2 - .2, x1 = u + w / 2 + .2; slab(G('concrete'), at(x0), at(x1), at(x1, deep), at(x0, deep), y1 + .12, y1 + .19, CON); } }
      if (front && sun && s === 0) { const w = Math.min(L * .46, 2.6); slab(G('concrete'), at(L / 2 - w), at(L / 2 + w), at(L / 2 + w, sun), at(L / 2 - w, sun), z + 2.45, z + 2.56, CON); }
    }
  }
  if (porch) { // raised floor one step up, posts, beam under the eaves; all inside the mapped outline
    const [a, c, C1, A1] = porch.poly, side = [[A1, a], [a, c], [c, C1]], tim = porch.kind === 'timber', pc = tim ? mix(WOOD, DARK, .35) : mix(col, LIME, .5), zb = fl + H - (tim ? .16 : .3);
    for (const [e, f] of side) G('plaster', soft, .6).quad([...e, h0], [...f, h0], [...f, fl], [...e, fl], OXIDE, 2, [.6, .6, 1, 1]); G('concrete', mud ? 'mud' : 'concrete', .35).cap(porch.poly, fl, mud ? mix(MUD[1], GREY, .3) : CON, 2.4, 1, .72);
    for (const q of porch.posts) { const K = G(tim ? 'wood' : 'plaster', tim ? 'wood' : soft, .2); if (tim && !plain) timberPorchPost(K, G('porch_craft', 'wood', .2), q, porch.ang, porch.half, fl, zb, pc, mix(pc, WOOD, .2), mix(pc, DARK, .45)); else K.box(q, porch.ang, porch.half, porch.half, fl, zb, pc, tim ? .9 : 2, { top: false }); if (tim) G('concrete').box(q, porch.ang, .115, .115, fl, fl + .1, CON, 2.4); }
    const inn = (u, k) => { const x = porch.poly.reduce((v, q) => v + q[0] / 4, 0), y = porch.poly.reduce((v, q) => v + q[1] / 4, 0), L = Math.hypot(c[0] - a[0], c[1] - a[1]), e = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], du = (u[0] - x) * e[0] + (u[1] - y) * e[1], dv = -(u[0] - x) * e[1] + (u[1] - y) * e[0]; return [x + e[0] * (du - Math.sign(du) * k) - e[1] * (dv - Math.sign(dv) * k), y + e[1] * (du - Math.sign(du) * k) + e[0] * (dv - Math.sign(dv) * k)]; };
    const B = G(tim ? 'wood' : 'plaster', tim ? 'wood' : soft), bt = tim ? .3 : .33; for (const [e, f] of side) { const E = inn(e, bt), F = inn(f, bt); B.quad([...e, zb], [...f, zb], [...f, fl + H], [...e, fl + H], pc, 2); B.quad([...F, zb], [...E, zb], [...E, fl + H], [...F, fl + H], pc, 2, [.8, .8, .8, .8]); B.quad([...f, zb], [...e, zb], [...E, zb], [...F, zb], pc, 2, [.6, .6, .6, .6]); }
    if (!tim) { G('concrete').cap(porch.poly, fl + H - .005, CON, 2.4, -1, .75); if (storeys > 1) { G('concrete').cap(porch.poly, fl + H, CON, 2.4); for (const [e, f] of side) { wall(.3).quad([...e, fl + H], [...f, fl + H], [...f, fl + H + .8], [...e, fl + H + .8], col, 2); wall(.3).quad([...f, fl + H], [...e, fl + H], [...e, fl + H + .8], [...f, fl + H + .8], col, 2, [.75, .75, .9, .9]); } } }
  }
  if (t === 'rcc' || t === 'plain' || t === 'tinflat') {
    const par = t === 'rcc' ? .55 : .12, F = storeys > 1 ? P : OUT; const R0 = G('terrace', KEY.terrace, .3), t0 = R0.count; R0.cap(F, top, ROOFS[Math.floor(r(18) * 7)], 4, 1, .85, holes);
    if (!plain && t !== 'plain') tone(R0, t0, (x, y) => soil(.09 * spot(x, y, 8 * n + 4), 1, 1.02, 1.05));
    for (const R of [F, ...holes]) for (let i = 0; i < R.length; i++) { const a = R[i], c = R[(i + 1) % R.length]; wall(trim ? .25 : .6).quad([...a, top], [...c, top], [...c, top + par], [...a, top + par], trim || mix(col, CON, .35), 2); wall(.6).quad([...c, top], [...a, top], [...a, top + par], [...c, top + par], mix(col, CON, .5), 2, [.7, .7, .9, .9]); }
    const w = storeys > 1 ? [P.reduce((v, q) => v + q[0] / m, 0), P.reduce((v, q) => v + q[1] / m, 0)] : o.c; if (t === 'rcc' && A > 40 && r(12) < .22 && !holes.length && roomFor(F, w, .8)) { const z = top + .5; G('concrete').box(w, o.a, .5, .5, top, z, CON, 2); G('plaster').lathe(w, [[.48, z], [.5, z + .08], [.5, z + .85], [.42, z + 1], [.16, z + 1.1], [.001, z + 1.12]], 12, TANK); }
  } else {
    const rk = t === 'thatch' ? 'thatch' : t === 'tile' ? 'tile' : 'sheet', S = G(rk, KEY[rk], t === 'thatch' ? .3 : .45), rc = t === 'thatch' ? mix(THATCH, GREY, r(13) * .45) : t === 'tile' ? mix(TILE, DARK, r(13) * .28) : mix(TIN, RUST, r(13) * .6);
    const ov = housePlan(W, n).ov, pitch = t === 'thatch' ? .72 : t === 'tile' ? .5 : .24, hx = o.hx, hy = o.hy, rise = hy * pitch * (small ? .8 : 1), drop = ov * pitch, C = Math.cos(o.a), D = Math.sin(o.a), q = (u, v, z) => [o.c[0] + C * u - D * v, o.c[1] + D * u + C * v, z], sc = t === 'thatch' ? 2.4 : 2;
    const hip = t === 'thatch' ? Math.min(hx * .45, hy) : 0, X = hx + ov, Y = hy + ov, z0 = top - drop, z1 = top + rise, uv = (w, d) => [[shift, 0], [shift + w, 0], [shift + w, d], [shift, d]], sl = Math.hypot(Y, z1 - z0), s0 = S.count;
    S.quad(q(-X, -Y, z0), q(X, -Y, z0), q(X - hip - (hip ? ov : 0), 0, z1), q(-X + hip + (hip ? ov : 0), 0, z1), rc, sc, [.8, .8, 1, 1], uv(2 * X, sl)); S.quad(q(X, Y, z0), q(-X, Y, z0), q(-X + hip + (hip ? ov : 0), 0, z1), q(X - hip - (hip ? ov : 0), 0, z1), rc, sc, [.8, .8, 1, 1], uv(2 * X, sl));
    for (const g of [1, -1]) { if (hip) S.tri(q(g * X, -g * Y, z0), q(g * X, g * Y, z0), q(g * (hx - hip), 0, z1), rc, sc, .9); else { wall(.2).tri(q(g * hx, -g * hy, top), q(g * hx, g * hy, top), q(g * hx, 0, z1), col, 2, .75); if (porch) wall(.2).tri(q(g * hx, g * hy, top), q(g * hx, -g * hy, top), q(g * hx, 0, z1), col, 2, .6); } }
    // each slope and end weathers a little differently, more toward the eaves; ridge, verge boards and fringe keep the house's own colour
    if (!plain) tone(S, s0, (x, y, z, i) => { const side = i < 8 ? i >> 2 : 2 + Math.floor((i - 8) / 3) /* two slopes of four vertices, then the hip ends of three */, low = Math.max(0, Math.min(1, (z1 - z) / (z1 - z0))); return soil(.07 * hash(n, 73 + side) + low * (.02 + .06 * spot(x, y, 8 * n + 5)), ...ROOF_WEAR[rk]); });
    if (t === 'tile') { for (const g of [1, -1]) S.quad(q(-X, g * .16, z1 - .02), q(X, g * .16, z1 - .02), q(X, 0, z1 + .07), q(-X, 0, z1 + .07), mix(rc, DARK, .12), 1.7); for (const [a, c] of [[[-X, -Y], [X, -Y]], [[X, Y], [-X, Y]]]) S.quad(q(...a, z0 - .07), q(...c, z0 - .07), q(...c, z0), q(...a, z0), mix(rc, DARK, .3), 1.7); }
    if (t === 'thatch') for (const [a, c] of [[[-X, -Y], [X, -Y]], [[X, -Y], [X, Y]], [[X, Y], [-X, Y]], [[-X, Y], [-X, -Y]]]) S.quad(q(...a, z0 - .16), q(...c, z0 - .16), q(...c, z0), q(...a, z0), mix(rc, DARK, .35), 1.2);
  }
}
/** Strips of a wall [z0, z1, colours, shades, grime at foot and head], cut where a painted line crosses them. */
const cut = (strips, lines) => { for (const [a, b, c] of lines) strips = strips.flatMap(s => { const [z0, z1, c0, c1, k0, k1, g0, g1] = s, lo = Math.max(a, z0), hi = Math.min(b, z1); if (hi - lo < .004) return [s]; const at = z => { const t = (z - z0) / (z1 - z0); return [mix(c0, c1, t), k0 + (k1 - k0) * t, g0 + (g1 - g0) * t]; }, [p, q, r] = at(lo), [u, v, w] = at(hi), out = [[lo, hi, c, c, q, v, r, w]]; if (lo - z0 > .001) out.unshift([z0, lo, c0, p, k0, q, g0, r]); if (z1 - hi > .001) out.push([hi, z1, u, c1, v, k1, w, g1]); return out; }); return strips; };
const roomFor = (p, [x, y], r) => { let c = false, d = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [e, f] = p[j], u = e - a, v = f - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(x - a - t * u, y - b - t * v)); if ((b > y) !== (f > y) && x < u * (y - b) / v + a) c = !c; } return c && d >= r; }; // the tank stands on the roof, not beside an L-shaped house
function apron(W, G, P) { // contact shade along the walls, fading to nothing: it darkens the drawn ground and hides none of it
  const n = P.length, D = 1.25, nr = P.map((p, i) => { const a = P[(i + n - 1) % n], c = P[(i + 1) % n], u = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, v = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1, x = (p[1] - a[1]) / u + (c[1] - p[1]) / v, y = -(p[0] - a[0]) / u - (c[0] - p[0]) / v, L = Math.hypot(x, y) || 1; return [x / L, y / L]; });
  const o = G.count, K = [[-.05, .1], [.3, .62], [D, 1]]; P.forEach((p, i) => { for (const [d, k] of K) { const x = p[0] + nr[i][0] * d, y = p[1] + nr[i][1] * d; G.v(x, y, W.ground(x, y) + .066, 0, 0, 1, x, y, FOOT, k); } });
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = o + 3 * i + k, b = o + 3 * ((i + 1) % n) + k; G.i.push(a, a + 1, b + 1, a, b + 1, b); }
}
function slab(G, a, b, c, d, z0, z1, col) { G.quad([...d, z0], [...c, z0], [...c, z1], [...d, z1], col, 2); G.quad([...a, z1], [...d, z1], [...c, z1], [...b, z1], col, 2); G.quad([...a, z0], [...b, z0], [...c, z0], [...d, z0], col, 2, [.6, .6, .6, .6]); G.quad([...a, z0], [...d, z0], [...d, z1], [...a, z1], col, 2); G.quad([...c, z0], [...b, z0], [...b, z1], [...c, z1], col, 2); }
/** What the scene shows on a mapped outline: a house, or for the two roofs taken for Ramnath Temple a shrine on the same outline; two roofs on the island get a provisional likeness (src/draw/island_shrine.js). */
export function buildOne(W, n, by) { const s = shrineOf(W.buildings[n]), i = s ? null : islandOf(W.buildings[n]); const mapped = W.buildings[n][0] === '7MG799CJ+G2CP';
  if (mapped !== (n === 4859)) throw Error('G2CP selector drift');
  if (mapped) {
    const p = housePlan(W, n);
    if (s !== null || i !== null || p.t !== 'plain' || p.holes.length || p.porch !== null || p.top + .12 !== 48.81) throw Error('G2CP role drift');
    apron(W, (by.verge ||= new Geo()).on('earth'), p.P);
    return lowG2CP(p, by);
  }
  if (!s && !i) return buildHouse(W, n, by); const p = housePlan(W, n); apron(W, (by.verge ||= new Geo()).on('earth'), p.P); if (i) buildIsland(p, i, by, Geo); else buildShrine(p, s, by, Geo); }
export function makeHouses(W, M) {
  const S = 240, ch = new Map(); W.buildings.forEach((b, n) => { const k = Math.floor(b[2][0] / S) + ',' + Math.floor(b[2][1] / S); if (!ch.has(k)) ch.set(k, []); ch.get(k).push(n); });
  return [...ch.values()].map(list => () => { // one mesh per block; roofs are given their underside so that everything can be single-sided
    const by = {}; for (const n of list) buildOne(W, n, by); const all = new Geo(), out = []; for (const [k, g] of Object.entries(by)) if (k !== 'verge' && k !== 'porch_craft' && g.count) all.add(['tile', 'thatch', 'sheet'].includes(k) ? g.back(0, 0) : g);
    for (const [g, mat, name] of [[all, M.solid, 'houses'], [by.verge, M.verge, 'house apron'], ...(by.porch_craft?.count ? [[by.porch_craft, M.solid, 'porch craft']] : [])]) { const m = new T.Mesh(g.build(), mat); m.castShadow = m.receiveShadow = name === 'houses'; m.name = name; m.userData.far = name === 'houses' ? 3000 : name === 'porch craft' ? 180 : 260; m.userData.houses = list; if (name !== 'houses') m.renderOrder = 3; out.push(m); } return out; });
}

// Anonymous illustrative form only. No identification or access implied.
function lowG2CP(p, by) {
  const corners = [[.16,1580.72],[4.83,1580.94],[4.43,1589.45],[-.26,1589.21]];
  if (JSON.stringify(p.P) !== JSON.stringify(corners) || p.h0 !== 44.46 ||
      p.fl !== 45.71 + .28 || p.top !== p.fl + 2.7 || p.porch)
    throw Error('G2CP modeled envelope drift');
  const g = (by.plaster ||= new Geo()).on('plaster', .18);
  const lime = rgb(0xf4f0e4), lip = rgb(0xfffcf2), shade = rgb(0xcac0aa), foot = rgb(0xc6bca9);
  const ring = (inset, z) => p.P.map(([x,y], i) => {
    const a = p.P[(i+1)%4], b = p.P[(i+3)%4];
    const u = inset / Math.hypot(a[0]-x,a[1]-y), v = inset / Math.hypot(b[0]-x,b[1]-y);
    return [x+u*(a[0]-x)+v*(b[0]-x),y+u*(a[1]-y)+v*(b[1]-y),z];
  });
  let prev = ring(0,p.h0);
  g.quad(prev[3],prev[2],prev[1],prev[0],foot,2);
  // Raked base, recessed waist, shallow vertical relief and a continuous cornice.
  function course(d,h,col,flutes=false) {
    const next = ring(d,p.fl+h);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4, a=prev[i], b=prev[j], c=next[j], e=next[i];
      if (!flutes) { g.quad(a,b,c,e,col,2); continue; }
      const n=i%2?7:5, dx=b[0]-a[0], dy=b[1]-a[1], L=Math.hypot(dx,dy);
      const row=z=>{
        const points=[];
        for(let k=0;k<n;k++) for(const [t,r] of [[.09,0],[.14,.075],[.86,.075],[.91,0]]) {
          const f=(k+t)/n;
          points.push([a[0]+dx*f-dy*r/L,a[1]+dy*f+dx*r/L,z]);
        }
        return points;
      };
      const lo=row(a[2]+.095), hi=row(e[2]-.095);
      // Two fans on the recessed panels' lower and upper returns.
      const panel=(z,isTop)=>{
        const l=isTop?e:a, r=isTop?c:b;
        const tri=(x,y,w)=>isTop?g.tri(w,y,x,col,2):g.tri(x,y,w,col,2);
        tri(l,r,z.at(-1));
        for(let k=z.length-1;k>0;k--)tri(l,z[k],z[k-1]);
      };
      panel(lo,false); panel(hi,true);
      g.quad(a,lo[0],hi[0],e,lip,2);
      for(let k=1;k<lo.length;k++)g.quad(lo[k-1],lo[k],hi[k],hi[k-1],k%4===2?col:lip,2);
      g.quad(lo.at(-1),b,c,hi.at(-1),lip,2);
    }
    prev=next;
  }
  course(0,.10,foot); course(.075,.18,lime); course(.075,.24,shade);
  course(.035,.27,lip); course(.035,.33,lip); course(.15,.41,lime);
  course(.15,1.31,lime,true); course(.105,1.36,shade); course(.105,1.43,lip);
  course(.165,1.49,lime);
  // Four receding pidha courses. No borrowed donor, openings or projecting eaves.
  for(let k=0;k<4;k++){
    const h=1.49+.28*k, d=.035+.42*k;
    course(d,h+.04,shade); course(d,h+.12,lip);
    course(d+.40,h+.25,lime); course(d+.40,h+.28,shade);
  }
  course(1.67,2.66,lip); course(1.67,2.72,lime); course(1.82,2.78,lime);
  course(1.82,p.top+.12-p.fl,lip);
  g.quad(...prev,lip,2);
}

