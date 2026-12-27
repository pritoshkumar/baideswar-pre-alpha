// Road strips: paved width and earth shoulder, left and right separately (data/derived/road_corridors.json, made by pipeline/road_corridors.py).
// The drawing, the map, the grass and the tests all take the strips from here. The mapped line, its points and the way finder are not touched.
/** One entry per road of W.roads: c = points on the mapped line, s = metres along it, edge[kind][side] = points of the edge; kind paved | formed, side 0 left, 1 right. */
export function layRoads(roads, file) {
  if (!file) return roads.map(r => plain(r)); if (file.roads.length !== roads.length) throw new Error('Road widths do not belong to these roads');
  return roads.map((r, n) => {
    const f = file.roads[n]; if (f.src !== r.src) throw new Error('Road widths do not belong to ' + r.src); const c = [], s = [], e = [[], [], [], []], last = r.p.length / 2 - 2, along = [0];
    for (let i = 0; i <= last; i++) along.push(along[i] + Math.hypot(r.p[2 * i + 2] - r.p[2 * i], r.p[2 * i + 3] - r.p[2 * i + 1]));
    for (const w of f.rows) { const i = Math.min(Math.floor(w[0]), last), t = w[0] - i, x = r.p[2 * i] + (r.p[2 * i + 2] - r.p[2 * i]) * t, y = r.p[2 * i + 1] + (r.p[2 * i + 3] - r.p[2 * i + 1]) * t; c.push([x, y]); s.push(along[i] + (along[i + 1] - along[i]) * t); for (let k = 0; k < 4; k++) { const u = w[1 + 2 * k] / 100, v = w[2 + 2 * k] / 100; e[k].push(Math.hypot(u - x, v - y) < .012 ? [x, y] : [u, v]); } }
    const cap = f.cap.map(q => q.map(p => p && Array.from({ length: p.length / 2 }, (_, i) => [p[2 * i] / 100, p[2 * i + 1] / 100])));
    return { r, c, s, paved: f.paved, formed: f.formed, edge: { paved: [e[0], e[1]], formed: [e[2], e[3]] }, cap: { paved: [cap[0][0], cap[1][0]], formed: [cap[0][1], cap[1][1]] } }; });
}
const plain = r => { const c = [], s = [], L = [], R = [], n = r.p.length / 2; for (let i = 0; i < n; i++) { const x = r.p[2 * i], y = r.p[2 * i + 1], a = Math.max(i - 1, 0), b = Math.min(i + 1, n - 1), u = r.p[2 * b] - r.p[2 * a], v = r.p[2 * b + 1] - r.p[2 * a + 1], l = Math.hypot(u, v) || 1, w = r.w[i]; c.push([x, y]); s.push(i ? s[i - 1] + Math.hypot(x - c[i - 1][0], y - c[i - 1][1]) : 0); L.push([x - v / l * w, y + u / l * w]); R.push([x + v / l * w, y - u / l * w]); } return { r, c, s, paved: 2 * Math.max(...r.w), formed: 2 * Math.max(...r.w), edge: { paved: [L, R], formed: [L, R] }, cap: { paved: [null, null], formed: [null, null] } }; };
export const area = (a, b, c) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
/** The two triangles of a step between rows i and i+1 on one side, as [end, row] pairs (end 0 line, 1 edge). The other diagonal where the first would turn over. */
export function step(c, e, i, side) { const g = side ? -1 : 1, a = c[i], b = c[i + 1], p = e[i + 1], q = e[i], m = Math.min(g * area(a, b, p), g * area(a, p, q)); return m < -1e-9 && Math.min(g * area(a, b, q), g * area(b, p, q)) > m ? [[[0, i], [0, i + 1], [1, i]], [[0, i + 1], [1, i + 1], [1, i]]] : [[[0, i], [0, i + 1], [1, i + 1]], [[0, i], [1, i + 1], [1, i]]]; }
/** All triangles of one strip, in plan, counter-clockwise. */
export function triangles(R, kind) {
  const out = [], put = (...t) => { if (Math.abs(area(...t)) > 1e-6) out.push(t); }; for (const side of [0, 1]) { const e = R.edge[kind][side]; for (let i = 0; i + 1 < R.c.length; i++) for (const t of step(R.c, e, i, side)) { const q = t.map(([k, j]) => k ? e[j] : R.c[j]); put(...(side ? [q[0], q[2], q[1]] : q)); } }
  for (const end of [0, 1]) { const f = fan(R, kind, end); if (f) for (let i = 0; i + 1 < f.length; i++) put(R.c[end ? R.c.length - 1 : 0], f[i + 1], f[i]); } return out;
}
export function fan(R, kind, end) { const p = R.cap[kind][end], k = end ? R.c.length - 1 : 0, [l, r] = R.edge[kind]; return p && [end ? l[k] : r[k], ...p, end ? r[k] : l[k]]; }
/** Outline of a strip: down the left edge and back up the right one. */
export const outline = (R, kind) => [...(R.cap[kind][0] || []), ...R.edge[kind][0], ...(R.cap[kind][1] || []), ...[...R.edge[kind][1]].reverse()];
/** Widths [left, right] at row i: how far the edge is from the mapped line. */
export function widths(R, kind, i) {
  const c = R.c, o = c[i], same = j => c[j][0] === o[0] && c[j][1] === o[1]; let u = i - 1, v = i + 1; while (u >= 0 && same(u)) u--; while (v < c.length && same(v)) v++; const corner = u < i - 1 || v > i + 1;
  const far = (e, a) => { const l = Math.hypot(a[0] - o[0], a[1] - o[1]), x = e[0] - o[0], y = e[1] - o[1]; return corner && x * (a[0] - o[0]) + y * (a[1] - o[1]) <= 0 ? Math.hypot(x, y) : Math.abs(x * (a[1] - o[1]) - y * (a[0] - o[0])) / l; };
  const by = e => { let m = 99; for (let j = Math.max(0, i - 6); j < Math.min(c.length - 1, i + 6); j++) { if (j === u || j === i || j === v - 1 || same(j) || same(j + 1)) continue; const [a, b] = [c[j], c[j + 1]], x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((e[0] - a[0]) * x + (e[1] - a[1]) * y) / (x * x + y * y || 1))); m = Math.min(m, Math.hypot(e[0] - a[0] - t * x, e[1] - a[1] - t * y)); } return m; }; // inside a bend another piece of the line can be the nearer one
  return R.edge[kind].map(e => Math.min(by(e[i]), u >= 0 ? far(e[i], c[u]) : 99, v < c.length ? far(e[i], c[v]) : 99, R.formed / 2));
}
/** Distance from a point to the edge of the nearest strip (negative: on it), up to 9 m. */
export function roadDistance(roads, kind = 'formed') {
  const S = 8, at = new Map(), key = (i, j) => i * 100003 + j; roads.forEach(R => { for (let i = 0; i + 1 < R.c.length; i++) { const [a, b] = R.c.slice(i, i + 2), w0 = widths(R, kind, i), w1 = widths(R, kind, i + 1), q = [a[0], a[1], b[0] - a[0], b[1] - a[1], w0, w1], m = R.formed / 2 + 1; for (let u = Math.floor((Math.min(a[0], b[0]) - m) / S); u <= Math.floor((Math.max(a[0], b[0]) + m) / S); u++) for (let v = Math.floor((Math.min(a[1], b[1]) - m) / S); v <= Math.floor((Math.max(a[1], b[1]) + m) / S); v++) { const k = key(u, v); if (!at.has(k)) at.set(k, []); at.get(k).push(q); } } });
  return (x, y) => { let m = 9; for (const [a, b, u, v, w0, w1] of at.get(key(Math.floor(x / S), Math.floor(y / S))) || []) { const t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))), ox = x - a - t * u, oy = y - b - t * v, k = u * oy - v * ox >= 0 ? 0 : 1; m = Math.min(m, Math.hypot(ox, oy) - w0[k] * (1 - t) - w1[k] * t); } return m; };
}
