// Terrain, river, distant relief, roads. Heights, water level and road lines are the data's; only colour and surface detail are worked out here.
import { T, LAYER, rgb, mix, pack } from './geo.js'; import { hash, smooth } from '../world.js'; import { area, fan, step } from '../roads.js';
const EARTH = rgb(0xa68b66), ROCK = rgb(0x857b70), LITTER = rgb(0x786443), HILL = rgb(0x68693f), CROWN = rgb(0x4f5a36), WET = rgb(0x8a7c64), SILT = rgb(0xb8a27c), MUDDY = rgb(0x6f604a);
/** Rings of cells round seen water: 1 beside it, 2 and 3 further up the bank, 0 elsewhere. Colour only; the shore itself is the data's. */
const shore = (W, i, j) => { const g = W.grid; for (let d = 1; d < 4; d++) for (const [a, b] of [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, d], [d, -d], [-d, -d]]) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < g.nx && y < g.ny && W.water[y * g.nx + x]) return d; } return 0; };
export const lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
// satellite reflectance to albedo: hue kept, the range between sand and field pressed together a little
export const tone = c => { const L = Math.max(lum(c), .004), k = .34 * (L / .30) ** .80 / L; return [Math.min(c[0] * k, .7), Math.min(c[1] * k, .7), Math.min(c[2] * k, .7)]; };
const vn = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
const buf = [0, 0, 0], clear = c => [Math.max(.012, c[0] - .010), Math.max(.012, c[1] - .020), Math.max(.007, c[2] - .026)]; // thin winter haze left in the scene, strongest in blue
/** What grows or lies at a point: shares of grass, leaf litter, sand, field stubble (the rest is bare earth), and how green it was on the dated scene. */
export function groundMix(W, x, y, out = [0, 0, 0, 0, 0]) {
  const cl = W.coverAt(x, y), f = W.flagAt(x, y), t = W.treesAt(x, y), c = W.tintAt(x, y, buf), green = Math.max(0, Math.min(1, (c[1] / (c[0] + 1e-6) - .82) * 2.1)), tuft = vn(x / 13, y / 13, 5), k = (f & 2 ? .12 + .75 * smooth((tuft - .42) / .3) : f & 1 ? .3 + .75 * smooth((tuft - .36) / .3) : .8 + .3 * tuft); out.fill(0); out[4] = green;
  if (cl === 'sand' || cl === 'water') { out[2] = 1; return out; } out[1] = smooth((t - .12) / .5) * (f & 3 ? .55 : .95); const rest = 1 - out[1];
  /* trodden and swept close to houses, grown over in patches between them */ if (cl === 'crop') { out[3] = .8 * k * rest; out[0] = (.08 + .45 * green) * k * rest; if (out[0] + out[3] > rest) out[3] = rest - out[0]; } else out[0] = (cl === 'scrub' ? .25 + .4 * green : cl === 'barren' || cl === 'urban' ? .08 + .45 * green : .2 + .8 * green) * k * rest; return out;
}
export function groundColour(W, x, y, slope, h, far = 0) { // the dated scene gives the colour; noise only breaks up its 10 m pixels
  const cl = W.coverAt(x, y), f = W.flagAt(x, y), n = vn(x / 31, y / 31, 1), m = vn(x / 7, y / 7, 2), t = W.treesAt(x, y); const raw = lum(W.tintAt(x, y, buf)); let c = tone(clear(buf));
  if (h < 90 || t > 0) c = mix(c, HILL, smooth((h - 50) / 16));             // pale patches of the scene's own slope correction
  if (cl === 'sand') c = mix(c, WET, smooth((30.7 - h) / .6) * .75);
  if (cl === 'scrub') c = mix(c, EARTH, .45); else if (cl === 'sand') c = mix(c, EARTH, .6 * smooth((.17 - raw) / .08)); // bank strip: its pixels share light with the water
  c = mix(c, mix(LITTER, CROWN, far), (.55 + .3 * far) * t);                                             // the scene shows crowns; under them is litter
  if (cl === 'sand') { const l = lum(c); c = mix(c, [l * 1.13, l * .99, l * .80], .6); }                    // dry quartz sand: nearly grey
  if (f & 2) c = mix(c, EARTH, .5); else if (f & 1) c = mix(c, EARTH, .35);
  c = mix(c, ROCK, smooth((slope - .5) / .45) * .6); const k = cl === 'sand' ? .95 + .07 * n + .03 * m : .88 + .16 * n + .10 * m; return [c[0] * k, c[1] * k, c[2] * k];
}
export const CH = 64;
const BIG = 3, by = v => v <= 0 ? 0 : v >= 1 ? 255 : Math.round(255 * v), gm = [0, 0, 0, 0, 0];
function skin(n) { return { P: new Float32Array(3 * n), N: new Int8Array(4 * n), C: new Uint8Array(4 * n), S: new Uint8Array(4 * n) }; }
function finish(d, ix) { const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(d.P, 3)); G.setAttribute('normal', new T.BufferAttribute(d.N, 4, true)); G.setAttribute('tone', new T.BufferAttribute(d.C, 4, true)); G.setAttribute('splat', new T.BufferAttribute(d.S, 4, true)); G.setIndex(new T.BufferAttribute(d.P.length / 3 > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); G.computeBoundingSphere(); return G; }
/** Piece of the height field: `size` cells wide, one vertex every `step` cells. */
export function terrainGeometry(W, ci, cj, step, size = CH) {
  const g = W.grid, i0 = ci * size, j0 = cj * size, i1 = Math.min(i0 + size, g.nx - 1), j1 = Math.min(j0 + size, g.ny - 1), I = [], J = [];
  for (let i = i0; i < i1; i += step) I.push(i); I.push(i1); for (let j = j0; j < j1; j += step) J.push(j); J.push(j1);
  const m = I.length, n = J.length, tot = m * n + 2 * (m + n), d = skin(tot), ix = [], bias = step > 1 ? .12 * step : 0;
  const put = (k, i, j) => {
    const x = g.x0 + i * g.cell, y = g.y0 + j * g.cell, h = W.hAt(i, j), e = Math.max(1, step >> 1), a = Math.max(i - e, 0), b = Math.min(i + e, g.nx - 1), c = Math.max(j - e, 0), q = Math.min(j + e, g.ny - 1);
    const sx = (W.hAt(b, j) - W.hAt(a, j)) / ((b - a) * g.cell), sy = (W.hAt(i, q) - W.hAt(i, c)) / ((q - c) * g.cell), L = Math.hypot(sx, sy, 1), o = groundColour(W, x, y, Math.hypot(sx, sy), h, step > 2 ? .8 : step > 1 ? .35 : 0), s = groundMix(W, x, y, gm);
    const near = step < 3 && s[2] < 1 ? shore(W, i, j) : 0; if (near) { const k = [0, .9, .6, .25][near], c = mix(o, near < 2 ? MUDDY : SILT, k); o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; for (const q of [0, 1, 3]) s[q] *= 1 - k; s[2] = Math.max(s[2], .8 * k); } // trodden silt and mud along the edge
    d.P[3 * k] = x; d.P[3 * k + 1] = h - bias; d.P[3 * k + 2] = -y; d.N[4 * k] = -127 * sx / L; d.N[4 * k + 1] = 127 / L; d.N[4 * k + 2] = 127 * sy / L; for (let q = 0; q < 3; q++) d.C[4 * k + q] = by(Math.sqrt(o[q])); d.C[4 * k + 3] = 255; for (let q = 0; q < 4; q++) d.S[4 * k + q] = by(s[q]);
  };
  for (let b = 0; b < n; b++) for (let a = 0; a < m; a++) put(b * m + a, I[a], J[b]);
  for (let b = 0; b < n - 1; b++) for (let a = 0; a < m - 1; a++) { const k = b * m + a; ix.push(k, k + 1, k + m + 1, k, k + m + 1, k + m); }
  let k = m * n; const skirt = (list, flip) => { const s = k; for (const [i, j, from] of list) { for (const [A, w] of [[d.P, 3], [d.N, 4], [d.C, 4], [d.S, 4]]) for (let q = 0; q < w; q++) A[w * k + q] = A[w * from + q]; d.P[3 * k + 1] -= 2.5 + step * 1.6 + ((i === 0 || j === 0 || i === g.nx - 1 || j === g.ny - 1) ? 14 : 0); k++; } for (let q = 0; q < list.length - 1; q++) { const A = list[q][2], B = list[q + 1][2], c = s + q, e = c + 1; flip ? ix.push(A, B, e, A, e, c) : ix.push(A, e, B, A, c, e); } };
  skirt(I.map((i, a) => [i, J[0], a]), false); skirt(I.map((i, a) => [i, J[n - 1], (n - 1) * m + a]), true); skirt(J.map((j, b) => [I[0], j, b * m]), true); skirt(J.map((j, b) => [I[m - 1], j, b * m + m - 1]), false); return finish(d, ix);
}
export function makeTerrain(W, mat, scene) { // near the walker pieces of 320 m in three steps; further off nine of them are one piece
  const S = CH * W.grid.cell, B = BIG * S, nx = Math.ceil((W.grid.nx - 1) / CH / BIG), ny = Math.ceil((W.grid.ny - 1) / CH / BIG), cx = Math.ceil((W.grid.nx - 1) / CH), cy = Math.ceil((W.grid.ny - 1) / CH), items = [];
  const item = (ci, cj, size, s) => { const m = new T.Mesh(new T.BufferGeometry(), mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.visible = false; m.name = 'terrain'; scene.add(m); return { ci, cj, size, m, step: 0, lods: {}, x: W.minX + (ci + .5) * s, y: W.minY + (cj + .5) * s }; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const b = item(i, j, CH * BIG, B); b.parts = []; for (let q = 0; q < BIG; q++) for (let p = 0; p < BIG; p++) if (i * BIG + p < cx && j * BIG + q < cy) b.parts.push(item(i * BIG + p, j * BIG + q, CH, S)); items.push(b); }
  const cheb = (o, x, y) => Math.max(Math.abs(o.x - x), Math.abs(o.y - y)), want = (o, x, y) => { const d = cheb(o, x, y); return d < 420 ? 1 : d < 1000 ? 2 : 4; };
  let left = 0; const make = (o, s) => { if (o.step === s) return true; if (!o.lods[s]) { if (left <= 0) return o.step > 0; left--; o.lods[s] = terrainGeometry(W, o.ci, o.cj, s, o.size); } if (o.step === 1 && s > 1) { o.lods[1].dispose(); delete o.lods[1]; } o.step = s; o.m.geometry = o.lods[s]; return true; };
  function update(x, y, budget = 2) {
    left = budget; items.sort((a, b) => cheb(a, x, y) - cheb(b, x, y));
    for (const b of items) { const near = cheb(b, x, y) < 700 + B / 2; let ok = near; if (near) for (const o of b.parts.sort((p, q) => cheb(p, x, y) - cheb(q, x, y))) ok = make(o, want(o, x, y)) && ok; if (!ok) make(b, 4); const whole = !ok; b.m.visible = whole && b.step > 0; for (const o of b.parts) o.m.visible = !whole; }
    return left < budget;
  }
  return { update, items };
}
export function makeWater(W, mat) { // seen water only: the river on the dated scene, and ponds at their own level; its colour is the scene's
  const g = W.grid, w = W.water, P = [], C = [], D = [], ix = [], lv = (i, j) => { const k = j * g.nx + i; return Math.max(w[k], w[k + 1], w[k + g.nx], w[k + g.nx + 1]); }, tc = (x, y) => { const c = tone(W.tintAt(x, y, buf)), L = lum(c); return mix(c, [.045, .1, .1], L > .3 ? .25 : .45); };
  const deep = (i, j, l) => l * g.scale + g.h0 - W.hAt(i, j), flat = (i, j, l) => Math.min(deep(i, j, l), deep(i + 1, j, l), deep(i, j + 1, l), deep(i + 1, j + 1, l)) > .9;
  for (let j = 0; j < g.ny - 1; j++) for (let i = 0; i < g.nx - 1; i++) { const l = lv(i, j); if (!l) continue; let e = i + 1; if (flat(i, j, l)) while (e < g.nx - 1 && e - i < 6 && lv(e, j) === l && flat(e, j, l)) e++; const h = l * g.scale + g.h0, o = P.length / 3; for (const [a, b] of [[i, j], [e, j], [e, j + 1], [i, j + 1]]) { const x = g.x0 + a * g.cell, y = g.y0 + b * g.cell, c = tc(x, y); P.push(x, h, -y); C.push(by(Math.sqrt(c[0])), by(Math.sqrt(c[1])), by(Math.sqrt(c[2])), 255); D.push(deep(a, b, l)); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); i = e - 1; }
  const n = P.length / 3, N = new Int8Array(4 * n); for (let i = 0; i < n; i++) N[4 * i + 1] = 127; const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 4, true)); G.setAttribute('tone', new T.BufferAttribute(new Uint8Array(C), 4, true)); G.setAttribute('deep', new T.Float32BufferAttribute(D, 1)); G.setIndex(ix); G.computeBoundingSphere();
  const m = new T.Mesh(G, mat); m.name = 'water'; m.receiveShadow = true; m.renderOrder = -1; return m;
}
export function makeFar(W, mat) {
  const f = W.far, n = f.n, D = W.farData, d = skin(n * n), ix = [], X = i => f.x0 + i * f.cell, inside = (x, y) => x > W.minX && x < W.maxX && y > W.minY && y < W.maxY, H = (i, j) => { const v = D[Math.min(Math.max(j, 0), n - 1) * n + Math.min(Math.max(i, 0), n - 1)]; return v < 0 ? 29.5 : v / 10; };
  const F = W.farTint, wood = rgb(0x59623f), wat = [.09, .15, .15];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, x = X(i), y = X(j), h = H(i, j), wet = D[k] < 0, sx = (H(i + 1, j) - H(i - 1, j)) / 250, sy = (H(i, j + 1) - H(i, j - 1)) / 250, L = Math.hypot(sx, sy, 1), sl = Math.hypot(sx, sy); let c = tone((wet ? c => c : clear)([0, 1, 2].map(e => (F[3 * k + e] / 255) ** 2 * W.dated.max))); const hill = wet ? 0 : Math.max(smooth((h - 62) / 40), smooth(sl * 4)); c = wet ? mix(c, wat, .5) : mix(c, wood, hill * .8); const q = .94 + .12 * vn(x / 230, y / 230, 4); d.P.set([x, h - (inside(x, y) ? 7 : .5), -y], 3 * k); d.N.set([-127 * sx / L, 127 / L, 127 * sy / L, 0], 4 * k); d.C.set([by(Math.sqrt(c[0] * q)), by(Math.sqrt(c[1] * q)), by(Math.sqrt(c[2] * q)), 255], 4 * k); d.S.set([0, 255 * hill, 0, 0], 4 * k); }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { if ([[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => inside(X(i + a), X(j + b)))) continue; const k = j * n + i; ix.push(k, k + 1, k + n + 1, k, k + n + 1, k + n); }
  const m = new T.Mesh(finish(d, ix), mat); m.name = 'distant relief'; return m;
}
const SHOULDER = rgb(0xa1865f), RC = { asphalt: rgb(0x67635e), concrete: rgb(0xa39d90), earth: rgb(0xab8a5e) }, RL = { asphalt: 'asphalt', concrete: 'concrete_road', earth: 'earth' }, RANK = { tertiary: 4, unclassified: 3, residential: 2, service: 1, unknown: 0, track: 0, footway: 1 };
/** Roads on the mapped lines: the earth shoulders first, the paved strips over them. Every triangle lies inside the strips of src/roads.js; the edges are worn by the shader, inwards. */
export function makeRoads(W, M) {
  const cells = { formed: new Map(), paved: new Map() };
  for (const R of W.ways) for (const kind of ['formed', 'paved']) { if (kind === 'formed' && R.formed <= R.paved) continue; const n = R.c.length, C = cells[kind]; for (let a = 0; a < n - 1; a += 40) { const key = Math.floor(R.c[a][0] / 700) + ',' + Math.floor(R.c[a][1] / 700); if (!C.has(key)) C.set(key, []); C.get(key).push([R, a, Math.min(a + 40, n - 1)]); } }
  return ['formed', 'paved'].flatMap(kind => [...cells[kind].values()].map(list => {
    const d = { position: [], normal: [], uv: [], colour: [], sky: [], aux: [], index: [] }, edge = [], base = kind === 'formed'; list.sort((a, b) => RANK[a[0].r.cls] - RANK[b[0].r.cls]);   // the greater road is drawn over the lesser
    for (const [R, a, z] of list) { const r = R.r, up = base ? .035 : .05 + .007 * RANK[r.cls], c = base ? SHOULDER : RC[r.surface], L = LAYER[base ? 'earth' : RL[r.surface]], path = r.cls === 'track' || r.cls === 'footway' ? 1 : 0, last = R.c.length - 1;
      const put = (x, y, t, s, dist, reach, rim) => { const sx = (W.ground(x + 2, y) - W.ground(x - 2, y)) / 4, sy = (W.ground(x, y + 2) - W.ground(x, y - 2)) / 4, l = Math.hypot(sx, sy, 1); d.position.push(x, W.ground(x, y) + up, -y); d.normal.push(-sx / l, 1 / l, sy / l); d.uv.push(t, s); d.colour.push(...c); d.sky.push(1); d.aux.push(L, path); edge.push(dist, reach, rim); return d.position.length / 3 - 1; };
      // beyond the paved edge a hand's breadth of the shoulder, for the worn edge; where a wall stands there, the wear goes inwards
      const rim = (i, side) => { const e = R.edge[kind][side], p = e[i], same = q => q && q[0] === p[0] && q[1] === p[1]; if (base || same(e[i - 1]) || same(e[i + 1]) || (i === 0 && R.cap[kind][0]) || (i === last && R.cap[kind][1])) return [p, 0]; /* no rim where rows end in one point, the inside of a bend, nor at a round end, which has none */ const q = R.edge.formed[side][i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), f = l > .02 ? Math.min(1, .3 / l) : 0; return [[p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], Math.min(.3, l)]; };
      for (const side of [0, 1]) { const g = side ? -1 : 1, E = [], w = [], room = [], P = R.c.slice(a, z + 1); for (let i = a; i <= z; i++) { const [e, k] = rim(i, side); E.push(e); room.push(k); }
        for (let i = 0; !base && i + 1 < P.length; i++) if (step(P, E, i, side).some(t => g * area(...t.map(([q, j]) => q ? E[j] : P[j])) < -1e-6)) for (const j of [i, i + 1]) { E[j] = R.edge.paved[side][a + j]; room[j] = 0; } // no room for the worn rim in a tight corner
        for (let i = a; i <= z; i++) { const e = E[i - a]; w.push(Math.hypot(e[0] - R.c[i][0], e[1] - R.c[i][1])); } const cols = 2, id = [];
        for (let i = 0; i < P.length; i++) { const reach = Math.max(.05, base ? w[i] - .4 : w[i] - room[i] - .2 * (1 - room[i] / .3)), row = []; for (let k = 0; k <= cols; k++) { const f = k / cols; row.push(put(P[i][0] + (E[i][0] - P[i][0]) * f, P[i][1] + (E[i][1] - P[i][1]) * f, g * w[i] * f, R.s[a + i], w[i] * f, reach, w[i])); } id.push(row); }
        for (let i = 0; i + 1 < P.length; i++) { if (w[i] + w[i + 1] < .03) continue; const turn = step(P, E, i, side)[0][2][1] === i, A = P[i], B = P[i + 1], u0 = E[i + 1], v0 = E[i], whole = Math.min(g * area(A, B, u0), g * area(A, u0, v0), g * area(A, B, v0), g * area(B, u0, v0)) < -1e-9, by = whole ? cols : 1; /* a step with an inward corner is drawn in one piece */ for (let k = 0; k < cols; k += by) { const p = id[i][k], q = id[i + 1][k], u = id[i + 1][k + by], v = id[i][k + by]; for (const t of turn ? [[p, q, v], [q, u, v]] : [[p, q, u], [p, u, v]]) if (t[0] !== t[1] && (k || t[2] !== v || P[i] !== P[i + 1])) d.index.push(...(side ? [t[0], t[2], t[1]] : t)); } } }
      for (const end of [0, 1]) { if (end ? z !== last : a !== 0) continue; const f = fan(R, kind, end); if (!f) continue; const i = end ? last : 0, o = R.c[i], b = R.c[end ? last - 1 : 1], l = Math.hypot(o[0] - b[0], o[1] - b[1]) || 1, ux = (o[0] - b[0]) / l * (end ? 1 : -1), uy = (o[1] - b[1]) / l * (end ? 1 : -1), id = f.map(p => { const x = p[0] - o[0], y = p[1] - o[1], w = Math.hypot(x, y); return [put(...o, 0, R.s[i], 0, base ? w - .4 : w - .2, w), put(...p, x * uy - y * ux, R.s[i] + x * ux + y * uy, w, base ? w - .4 : w - .2, w)]; }); for (let k = 0; k + 1 < id.length; k++) d.index.push(id[k][0], id[k + 1][1], id[k][1]); } }
    d.position = new Float32Array(d.position); { const p = d.position, at = j => [p[3 * j], -p[3 * j + 2]], ix = d.index; d.index = []; for (let i = 0; i < ix.length; i += 3) if (Math.abs(area(at(ix[i]), at(ix[i + 1]), at(ix[i + 2]))) > 1e-6) d.index.push(ix[i], ix[i + 1], ix[i + 2]); } // nothing without area, as the graphics card gets it
    d.uv = new Float32Array(d.uv); const G = pack(d); G.setAttribute('edge', new T.Float32BufferAttribute(edge, 3)); const m = new T.Mesh(G, M.road); m.receiveShadow = true; m.renderOrder = base ? 1 : 2; m.name = base ? 'shoulder' : 'road'; m.userData.far = base ? 1400 : 3500; return m; }));
}
