// What stands on a mapped footprint. The outline (and any inner ring) is the source; type, height, veranda, posts and roof are invented,
// after two regional examples of the rural kit (tiled house with timber veranda, concrete house with porch). Shared by drawing and collision.
import { hash } from './world.js';
export function obb(p) { // smallest rectangle on one of the edges
  let best = null;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], t = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(t), s = Math.sin(t); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const q of p) { const u = q[0] * c + q[1] * s, v = -q[0] * s + q[1] * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } const A = (u1 - u0) * (v1 - v0); if (!best || A < best.A - 1e-6) { const um = (u0 + u1) / 2, vm = (v0 + v1) / 2; best = { A, a: t, hx: (u1 - u0) / 2, hy: (v1 - v0) / 2, c: [um * c - vm * s, um * s + vm * c] }; } }
  if (best.hy > best.hx) { [best.hx, best.hy] = [best.hy, best.hx]; best.a += Math.PI / 2; } return best;
}
const pairs = p => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = t => t * t * (3 - 2 * t), a = f(u), b = f(v); return (hash(i, j, 61) * (1 - a) + hash(i + 1, j, 61) * a) * (1 - b) + (hash(i, j + 1, 61) * (1 - a) + hash(i + 1, j + 1, 61) * a) * b; };
const memo = new WeakMap();
export function housePlan(W, n) {
  let m = memo.get(W); if (!m) memo.set(W, m = []); return m[n] ||= plan(W, n, frontOf(W, n).edge);
}
/** The side drawn as the front, and why (data/derived/house_fronts.json). Modelled: no source says where a door is. Drawing, collision and map all take it from here. */
export function frontOf(W, n) {
  const f = W.fronts?.rows[n]; if (!f) return { edge: W.buildings[n][5], state: null, known: true, road: -1, metres: -1, sure: 0, paving: 9.99, corner: [] };
  const state = W.fronts.states[f[1]]; return { edge: f[0], state, known: f[2] >= 0, road: f[2], metres: f[3], sure: f[4], paving: f[5], corner: f.slice(6) };
}
/** Outward direction of a wall and its middle. */
export function facing(P, e) { const a = P[e], c = P[(e + 1) % P.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return { at: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], out: [(c[1] - a[1]) / L, (a[0] - c[0]) / L], L }; }
function plan(W, n, front) {
  const b = W.buildings[n], P = pairs(b[2]), holes = (b[7] || []).map(pairs), note = b[6] || 0, m = P.length;
  let A = 0; P.forEach((a, i) => { const c = P[(i + 1) % m]; A += (a[0] * c[1] - c[0] * a[1]) / 2; });
  const o = obb(P), fit = m === 4 && [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([u, v]) => { const x = o.c[0] + Math.cos(o.a) * u * o.hx - Math.sin(o.a) * v * o.hy, y = o.c[1] + Math.sin(o.a) * u * o.hx + Math.cos(o.a) * v * o.hy; return P.some(q => Math.hypot(q[0] - x, q[1] - y) < .3); }),
    rect = fit && A / o.A > .9 && !holes.length, /* a pitched roof only where a rectangle fits the outline to 0.3 m */ q = .62 * vn(P[0][0] / 85, P[0][1] / 85) + .38 * hash(n, 1), islet = Math.hypot(P[0][0] + 180, P[0][1] - 1519) < 235 && P[0][0] < 60;
  let t; if (islet) t = 'plain'; else if (A < 17) t = rect ? (q < .55 ? 'tin' : 'thatch') : 'tinflat'; else if (!rect || A > 170) t = 'rcc'; else if (A < 75) t = q < .27 ? 'thatch' : q < .52 ? 'tile' : q < .6 ? 'tin' : 'rcc'; else t = q < .2 ? 'thatch' : q < .4 ? 'tile' : q < .46 ? 'tin' : 'rcc'; // neighbours mostly alike
  const small = A < 17, storeys = t === 'rcc' && A > 62 && hash(n, 2) < .2 ? 2 : 1, H = small ? 2.05 : t === 'rcc' ? 3.05 : t === 'plain' ? 2.7 : 2.45;
  const h0 = b[3] - .4, a = P[front], c = P[(front + 1) % m], L = Math.hypot(c[0] - a[0], c[1] - a[1]), gf = Math.min(W.ground(...a), W.ground(...c), W.ground((a[0] + c[0]) / 2, (a[1] + c[1]) / 2));
  let fl = front === b[5] ? b[4] + .28 : plan(W, n, b[5]).fl /* a house whose front was turned keeps its floor and its height */; const r = { P, holes, note, A, o, t, small, storeys, H, h0, front, shell: P, porch: null };
  // veranda: only where the outline is a plain rectangle, nothing on the map disputes it, and the floor is one step above the ground in front
  if (rect && !small && t !== 'plain' && !(note & 3) && L >= 4.2 && hash(n, 31) < .72 && Math.max(b[4], fl - .3) + .3 - gf <= .42) {
    const prev = P[(front + m - 1) % m], next = P[(front + 2) % m], D = Math.min(Math.hypot(prev[0] - a[0], prev[1] - a[1]), Math.hypot(next[0] - c[0], next[1] - c[1]));
    if (D >= 3.9) {
      if (front === b[5]) fl = Math.max(fl, gf + .3); const d = Math.min(t === 'rcc' ? 1.5 : 1.3, D * .34), to = (s, e, k) => { const l = Math.hypot(e[0] - s[0], e[1] - s[1]); return [s[0] + (e[0] - s[0]) * k / l, s[1] + (e[1] - s[1]) * k / l]; };
      const A1 = to(a, prev, d), C1 = to(c, next, d), shell = P.map((p, i) => i === front ? A1 : i === (front + 1) % m ? C1 : p), e = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], inn = [-e[1], e[0]], k0 = Math.max(2, Math.round(L / 2.3) + 1), k = W.fronts && k0 % 2 ? k0 + 1 : k0 /* an even number of posts: none before the door */, w = t === 'rcc' ? .13 : .075, posts = [];
      for (let i = 0; i < k; i++) { const u = .2 + (L - .4) * i / (k - 1); posts.push([a[0] + e[0] * u + inn[0] * .2, a[1] + e[1] * u + inn[1] * .2]); }
      Object.assign(r, { shell, porch: { poly: [a, c, C1, A1], posts, half: w, ang: Math.atan2(e[1], e[0]), kind: t === 'rcc' ? 'concrete' : 'timber', d } });
    }
  }
  r.ov = t === 'thatch' ? .4 : t === 'tile' || t === 'tin' ? .3 : 0; // eaves beyond the mapped wall line
  { const f = frontOf(W, n), out = k => { const v = Math.min(k, f.paving - .05); return v < .2 ? 0 : v; }; r.sun = t === 'rcc' && !r.porch && L > 2 ? out(.6) : 0; r.hood = out(.45); r.closed = !f.known; } // slabs over door and windows of the front end before the paving; where no road is known the door is drawn shut
  r.fl = fl; r.top = fl + H * storeys; return r;
}
