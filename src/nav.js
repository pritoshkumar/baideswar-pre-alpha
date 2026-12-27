// Shortest way on the mapped road graph (metres). Where mapped houses stand on a mapped road (data/derived/road_conflicts.json)
// the way goes round them on free ground if there is a passage; held places are not led through. raw = the map as it is.
export function makeNav(W) {
  const n = W.nodes.length, adj = Array.from({ length: n }, () => []);
  const held = new Set(), extra = new Map(); for (const c of W.conflicts) for (const e of c.edges) c.status === 'held' ? held.add(e) : extra.set(e, (extra.get(e) || 0) + (c.round_m - c.mapped_m) / c.edges.length);
  W.edges.forEach(([a, b, d], e) => { adj[a].push([b, d, e]); adj[b].push([a, d, e]); });
  const main = new Uint8Array(n), seen = new Uint8Array(n); let bestC = null;
  for (let s = 0; s < n; s++) if (!seen[s] && adj[s].length) { const q = [s]; seen[s] = 1; for (let i = 0; i < q.length; i++) for (const [v] of adj[q[i]]) if (!seen[v]) { seen[v] = 1; q.push(v); } if (!bestC || q.length > bestC.length) bestC = q; }
  bestC.forEach(v => main[v] = 1);
  const nearest = (x, y, only = true) => { let b = -1, bd = 1e18; for (let i = 0; i < n; i++) { if (only && !main[i]) continue; const d = (W.nodes[i][1] - x) ** 2 + (W.nodes[i][2] - y) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
  function route(a, b, { raw = false } = {}) {
    const D = new Float64Array(n).fill(Infinity), P = new Int32Array(n).fill(-1), Q = new Int32Array(n).fill(-1), heap = [[0, a]]; D[a] = 0;
    const up = i => { while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    while (heap.length) { const [d, u] = pop(); if (d > D[u]) continue; if (u === b) break; for (const [v, w0, e] of adj[u]) { if (!raw && held.has(e)) continue; const w = w0 + (raw ? 0 : extra.get(e) || 0); if (d + w < D[v]) { D[v] = d + w; P[v] = u; Q[v] = e; heap.push([D[v], v]); up(heap.length - 1); } } }
    if (!isFinite(D[b])) return null;
    const path = []; for (let v = b; v >= 0; v = P[v]) path.push(v); path.reverse();
    let pts = path.map(i => [W.nodes[i][1], W.nodes[i][2]]); const used = new Set(path.slice(1).map(v => Q[v])), round = raw ? [] : W.conflicts.filter(c => c.status !== 'held' && c.edges.some(e => used.has(e)));
    for (const c of round) { const A = foot(pts, c.from), B = foot(pts, c.to); if (!A || !B) continue; const [u, v, way] = A.s < B.s ? [A, B, c.path] : [B, A, [...c.path].reverse()]; pts = [...pts.slice(0, u.i + 1), ...way, ...pts.slice(v.i + 1)]; }
    return { length: D[b], nodes: path, edges: path.slice(1).map(v => Q[v]), pts, round };
  }
  return { route, nearest, adj, main };
}
function foot(pts, p) { let best = null, s = 0; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-9, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L / L)), d = Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); if (d < .1 && (!best || d < best.d)) best = { i, d, s: s + t * L }; s += L; } return best; }
