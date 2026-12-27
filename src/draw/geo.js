import * as T from '../../vendor/three/three.module.js';
export { T };
// Surfaces of the texture library, in the order in which pipeline/bake_surfaces.mjs writes them (textures.js compares).
export const LAYERS = ['earth', 'grass', 'forest', 'field', 'sand_dry', 'rock', 'asphalt', 'concrete_road', 'plaster', 'plaster_stained', 'mud', 'brick', 'concrete', 'roof_tile', 'roof_thatch', 'metal_sheet', 'wood', 'wood_painted', 'roof_terrace', 'stone_khondalite', 'sand_rippled'], LAYER = Object.fromEntries(LAYERS.map((k, i) => [k, i]));
// Collects triangles in the data frame (x east, y north, h up) and hands over a BufferGeometry in the scene frame.
// Per vertex: mean colour of the surface (linear), k = how much of the sky it sees, layer of the texture library, grime 0..1. Texture coordinates are metres.
export class Geo {
  constructor(layer = 'plaster') { this.p = []; this.n = []; this.u = []; this.c = []; this.a = []; this.x = []; this.i = []; this.on(layer); }
  get count() { return this.p.length / 3; }
  on(layer, grime = 0) { this.layer = LAYER[layer]; this.grime = grime; return this; }
  v(x, y, h, nx, ny, nh, u, w, c, k = 1) { this.p.push(x, h, -y); this.n.push(nx, nh, -ny); this.u.push(u, w); this.c.push(c[0], c[1], c[2]); this.a.push(k); this.x.push(this.layer, this.grime); return this.count - 1; }
  // a,b,c,d = [x,y,h] counter-clockwise seen from outside
  quad(a, b, c, d, col, s = 1, k = [1, 1, 1, 1], uv) {
    let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]; const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; let L = Math.hypot(nx, ny, nz);
    if (L < 1e-9) { const wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; nx = uy * wz - uz * wy; ny = uz * wx - ux * wz; nz = ux * wy - uy * wx; L = Math.hypot(nx, ny, nz) || 1; }
    nx /= L; ny /= L; nz /= L; const w = Math.hypot(ux, uy, uz), h = Math.hypot(vx, vy, vz), t = uv || [[0, 0], [w, 0], [w, h], [0, h]], o = this.count;
    [a, b, c, d].forEach((q, i) => this.v(q[0], q[1], q[2], nx, ny, nz, t[i][0], t[i][1], col, k[i]));
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); return this;
  }
  tri(a, b, c, col, s = 1, k = 1) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1, o = this.count, w = Math.hypot(ux, uy, uz);
    const e = [ux / w, uy / w, uz / w], f = vx * e[0] + vy * e[1] + vz * e[2], g = Math.sqrt(Math.max(vx * vx + vy * vy + vz * vz - f * f, 0));
    this.v(a[0], a[1], a[2], nx / L, ny / L, nz / L, 0, 0, col, k); this.v(b[0], b[1], b[2], nx / L, ny / L, nz / L, w, 0, col, k); this.v(c[0], c[1], c[2], nx / L, ny / L, nz / L, f, g, col, k);
    this.i.push(o, o + 1, o + 2); return this;
  }
  // upright prism over a ccw polygon
  prism(poly, h0, h1, col, s = 1, { top = true, bottom = false, base = .8, topCol } = {}) {
    for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; this.quad([...a, h0], [...b, h0], [...b, h1], [...a, h1], col, s, [base, base, 1, 1]); }
    if (top) this.cap(poly, h1, topCol || col, s); if (bottom) this.cap([...poly].reverse(), h0, col, s, -1, .6); return this;
  }
  cap(poly, h, col, s = 1, up = 1, k = 1, holes = []) {
    const f = T.ShapeUtils.triangulateShape(poly.map(p => new T.Vector2(p[0], p[1])), holes.map(q => q.map(p => new T.Vector2(p[0], p[1])))), o = this.count; if (holes.length) poly = [...poly, ...holes.flat()];
    for (const p of poly) this.v(p[0], p[1], h, 0, 0, up, p[0], p[1], col, k);
    for (const t of f) { const [a, b, c] = t, A = poly[a], B = poly[b], C = poly[c], z = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (z * up > 0) this.i.push(o + a, o + b, o + c); else this.i.push(o + a, o + c, o + b); }
    return this;
  }
  // box on a local frame: centre c [x,y], direction a, half sizes, from h0 to h1
  box(c, a, hx, hy, h0, h1, col, s = 1, o) { const e = Math.cos(a), f = Math.sin(a), q = (u, v) => [c[0] + e * u - f * v, c[1] + f * u + e * v]; return this.prism([q(-hx, -hy), q(hx, -hy), q(hx, hy), q(-hx, hy)], h0, h1, col, s, o); }
  // surface of revolution; prof = [[r,h],...] bottom to top
  lathe(c, prof, n, col, s = 1, rib = 0) {
    const o = this.count, m = prof.length;
    for (let j = 0; j < m; j++) { const a = prof[Math.max(j - 1, 0)], b = prof[Math.min(j + 1, m - 1)], dr = b[0] - a[0], dh = b[1] - a[1], L = Math.hypot(dr, dh) || 1;
      for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, r = prof[j][0] * (1 + (rib ? rib * (i % 2 ? -1 : 1) : 0)), e = Math.cos(t), f = Math.sin(t); this.v(c[0] + e * r, c[1] + f * r, prof[j][1], e * dh / L, f * dh / L, -dr / L, i / n * 6.2832 * prof[0][0], prof[j][1], col, rib && i % 2 ? .78 : 1); } }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i, b = a + n + 1; this.i.push(a, a + 1, b + 1, a, b + 1, b); }
    return this;
  }
  /** Both sides of what has been collected since vertex `v0`, index `i0`: for roofs, whose underside is seen from the veranda. */
  back(v0, i0) { const n = this.count, d = n - v0, m = this.i.length; for (let i = v0; i < n; i++) { for (const [k, s] of [['p', 3], ['n', 3], ['u', 2], ['c', 3], ['x', 2]]) for (let q = 0; q < s; q++) this[k].push(k === 'n' ? -this.n[s * i + q] : this[k][s * i + q]); this.a.push(this.a[i] * .55); } for (let t = i0; t < m; t += 3) this.i.push(this.i[t] + d, this.i[t + 2] + d, this.i[t + 1] + d); return this; }
  add(g) { const o = this.count; for (const k of ['p', 'n', 'u', 'c', 'a', 'x']) for (const v of g[k]) this[k].push(v); for (const v of g.i) this.i.push(v + o); return this; }
  build() { return pack({ position: new Float32Array(this.p), normal: this.n, uv: new Float32Array(this.u), colour: this.c, sky: this.a, aux: this.x, index: this.i }); }
}
/** Puts plain arrays into a small vertex: position, normal (bytes), uv, tone = root of the colour + sky share (bytes), aux = layer, grime, chance (bytes). */
export function pack({ position, normal, uv, colour, sky, aux, index }) {
  const g = new T.BufferGeometry(), n = position.length / 3, N = new Int8Array(4 * n), C = new Uint8Array(4 * n), X = new Uint8Array(4 * n), b = v => v <= 0 ? 0 : v >= 1 ? 255 : Math.round(255 * v);
  for (let i = 0; i < n; i++) { for (let q = 0; q < 3; q++) { N[4 * i + q] = Math.round(127 * normal[3 * i + q]); C[4 * i + q] = b(Math.sqrt(colour[3 * i + q])); } C[4 * i + 3] = b(sky[i]); X[4 * i] = aux[2 * i]; X[4 * i + 1] = b(aux[2 * i + 1]); }
  g.setAttribute('position', new T.BufferAttribute(position, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('tone', new T.BufferAttribute(C, 4, true)); g.setAttribute('aux', new T.BufferAttribute(X, 4));
  g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1)); g.computeBoundingSphere(); return g;
}
export const rgb = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };   // sRGB hex to linear, as vertex colours need
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
