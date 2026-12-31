// Walking and collision. The same polygons that are drawn are the ones that stop you.
import { buildFence, addFenceSolids, fenceDistance } from './durga_grille.js';
import { templePlans, addModel } from './temple_plan.js'; import { gopinathaPlan, addGopinatha } from './gopinatha.js'; import { housePlan } from './house_plan.js';
import { makePlants } from './plants.js'; import { village, solids } from './village.js';
const HASH = 8;
export const WALK = 1.55, RUN = 4.8, RADIUS = .3, EYE = 1.62, STEP = .45, MAXDEPTH = .3, MAXSLOPE = .95;

export function makeSolids() {
  const cells = new Map(), all = [];
  // holes: inner rings, open inside; floor: the top may be stood on when it is no more than a step up
  const add = (poly, y0, y1, tag, { holes, floor = false } = {}) => {
    const s = { poly, y0, y1, tag, holes: holes?.length ? holes : null, floor }; all.push(s);
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (const [x, y] of poly) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
    for (let i = Math.floor((a - 1) / HASH); i <= Math.floor((c + 1) / HASH); i++) for (let j = Math.floor((b - 1) / HASH); j <= Math.floor((d + 1) / HASH); j++) {
      const k = i * 100003 + j; let v = cells.get(k); if (!v) cells.set(k, v = []); v.push(s);
    }
    return s;
  };
  const at = (x, y) => cells.get(Math.floor(x / HASH) * 100003 + Math.floor(y / HASH)) || [];
  return { add, at, all };
}
// signed distance to a polygon (with inner rings, if any) and the direction out of it
export function polyDist(poly, x, y, holes = null) {
  let best = 1e18, bx = 0, by = 0, inside = false;
  for (let h = -1; h < (holes ? holes.length : 0); h++) {
    const p = h < 0 ? poly : holes[h];
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, ay] = p[j], [cx, cy] = p[i], dx = cx - ax, dy = cy - ay, L = dx * dx + dy * dy || 1e-12;
      const t = Math.min(Math.max(((x - ax) * dx + (y - ay) * dy) / L, 0), 1), ox = x - ax - dx * t, oy = y - ay - dy * t, d = ox * ox + oy * oy;
      if (d < best) { best = d; bx = ox; by = oy; if (d < 1e-12) { bx = dy; by = -dx; } }
      if ((ay > y) !== (cy > y) && x < (cx - ax) * (y - ay) / (cy - ay) + ax) inside = !inside;
    }
  }
  const d = Math.sqrt(best), n = Math.hypot(bx, by) || 1, s = inside ? -1 : 1;
  return { d: s * d, nx: s * bx / n, ny: s * by / n };
}
// barrier and pier layout of the bridge, used by physics and by the mesh builder
export function bridgeParts(W) {
  const B = W.bridgeModel, rails = [], blocks = [], piers = [];
  // at a bend of the mapped line the outer rail is made longer, so that the two pieces meet
  const reach = (L, s, sd) => { const i = L.s.findIndex(v => Math.abs(v - s) < 1e-6); if (i <= 0 || i >= L.pts.length - 1) return 0; const u = L.at0(s - .01), v = L.at0(s + .01), t = u.dx * v.dy - u.dy * v.dx; return t * sd < 0 ? Math.abs(t) / (1 + u.dx * v.dx + u.dy * v.dy) * L.half : 0; };
  const quad = (L, s0, s1, o0, o1, x0 = 0, x1 = 0) => {
    const a = L.at0(s0), b = L.at0(s1); { const m = L.at0((s0 + s1) / 2); a.dx = b.dx = m.dx; a.dy = b.dy = m.dy; a.x -= m.dx * x0; a.y -= m.dy * x0; b.x += m.dx * x1; b.y += m.dy * x1; } const n = q => [-q.dy, q.dx], p = (q, o) => [q.x + n(q)[0] * o, q.y + n(q)[1] * o];
    return [p(a, o0), p(b, o0), p(b, o1), p(a, o1)];
  };
  const J = W.bridge.junctionS, w = W.bridge.parapet, u = B.at(B.main, J), v = B.at(B.branch, .01), si = u.dx * v.dy - u.dy * v.dx, co = u.dx * v.dx + u.dy * v.dy, out = Math.sign(si), k = Math.abs(si);
  // where each edge of the branch meets the inner face of the main parapet: the opening lies between the two
  const edge = sd => { const s = (B.main.half - w - sd * B.branch.half * co * out) / k; return { s, at: J + s * co - sd * B.branch.half * si }; }, eL = edge(1), eR = edge(-1), open = [Math.min(eL.at, eR.at), Math.max(eL.at, eR.at)];
  B.open = { from: open[0], to: open[1], side: out, start: { 1: eL.s, [-1]: eR.s } };
  for (const [name, L] of [['main', B.main], ['branch', B.branch]]) {
    L.at0 = s => B.at(L, s); const cuts = new Set();
    for (let s = 0; s < L.len; s += 8) cuts.add(s);
    L.s.forEach(s => cuts.add(s));
    if (name === 'main') open.forEach(s => cuts.add(s)); else { cuts.add(eL.s); cuts.add(eR.s); }
    const c = [...cuts].sort((a, b) => a - b).filter((s, i, v) => !i || s - v[i - 1] > .05); c.push(L.len);
    for (let i = 1; i < c.length; i++) {
      const s0 = c[i - 1], s1 = c[i], m = (s0 + s1) / 2, q = B.at(L, m), h = q.h, o = L.half; if (s1 - s0 < .02) continue;
      for (const sd of [1, -1]) {
        if (name === 'main' && sd === out && m > open[0] && m < open[1]) continue;
        if (name === 'branch' && m < B.open.start[sd]) continue;
        const x0 = reach(L, s0, sd), x1 = reach(L, s1, sd), poly = quad(L, s0, s1, sd * o, sd * (o - w), x0, x1); if (sd < 0) poly.reverse();
        rails.push({ poly, L: name, s0, s1, sd, w, x0, x1, h0: B.at(L, s0).h, h1: B.at(L, s1).h, h });
      }
      const g = W.ground(q.x, q.y); // low clearance at the ends: closed abutment
      if (h - g < 3.2 && !(name === 'branch' && s0 < 10)) blocks.push({ poly: quad(L, s0, s1, -o + .05, o - .05), L: name, s0, s1, g, h });
    }
    // even spans as near as possible to the reported 36.5 m; positions and count are modelled, not surveyed
    const n = Math.floor(L.len / W.bridge.pierSpacing), main = name === 'main';
    for (let k = 1; k < n + 1; k++) {
      const s = L.len * k / (n + 1), q = B.at(L, s), g = W.ground(q.x, q.y), r = main ? 1 : .6, dep = main ? 2.2 : 1, fx = main ? 1.7 : 1.1; if (q.h - g < 3.6) continue;
      const a = Math.atan2(q.dy, q.dx), f = (e, t) => [q.x + q.dx * e - q.dy * t, q.y + q.dy * e + q.dx * t];
      piers.push({ poly: Array.from({ length: 16 }, (_, i) => [q.x + Math.cos(a + i * Math.PI / 8) * r, q.y + Math.sin(a + i * Math.PI / 8) * r]), base: [f(-fx, -fx), f(fx, -fx), f(fx, fx), f(-fx, fx)], fx, r, a, g, top: g + .3, h: q.h - dep, L: name, s, x: q.x, y: q.y, dx: q.dx, dy: q.dy });
    }
  }
  return { rails, blocks, piers };
}

export function makePhysics(W, { extras = false } = {}) {
  const S = makeSolids(), temples = templePlans(W), parts = bridgeParts(W);
  W.buildings.forEach((b, n) => {
    const p = housePlan(W, n), tag = { k: 'house', n }; S.add(p.shell, p.h0 - .6, p.top + 3, tag, { holes: p.holes });
    if (p.porch) { S.add(p.porch.poly, p.h0 - .6, p.fl, { k: 'porch', n }, { floor: true }); const e = p.porch.kind === 'timber' ? .115 : .13, c = Math.cos(p.porch.ang) * e, s = Math.sin(p.porch.ang) * e; for (const [x, y] of p.porch.posts) S.add([[x - c + s, y - s - c], [x + c + s, y + s - c], [x + c - s, y + s + c], [x - c - s, y - s + c]], p.fl - .1, p.fl + 2.6, { k: 'post', n }); }
  });
  for (const t of temples) addModel(S, t.model, t.cx, t.cy, t.h, { k: 'temple', id: t.id });
  const gopinatha = gopinathaPlan(W); addGopinatha(S, gopinatha);
  parts.rails.forEach(r => S.add(r.poly, r.h - .4, r.h + 1.1, { k: 'rail' }));
  parts.blocks.forEach(b => S.add(b.poly, b.g - 2, b.h - .5, { k: 'abutment' }));
  parts.piers.forEach(p => { S.add(p.poly, p.g - 4, p.h, { k: 'pier' }); S.add(p.base, p.g - 4, p.top, { k: 'plinth' }, { floor: true }); });
  const free = (x, y, r) => { for (const s of S.at(x, y)) if (polyDist(s.poly, x, y, s.holes).d < r) return false; return !(W.flagAt(x, y) & 9); };
  solids(W, S, STEP, RADIUS); const plants = makePlants(W, free, extras, village(W)?.garden);
  for (const p of plants.props) {
    const c = Math.cos(p.a), s = Math.sin(p.a), q = (u, v) => [p.x + c * u - s * v, p.y + s * u + c * v], poly = p.box ? [q(-p.box[0], -p.box[1]), q(p.box[0], -p.box[1]), q(p.box[0], p.box[1]), q(-p.box[0], p.box[1])] : Array.from({ length: 8 }, (_, i) => [p.x + Math.cos(i * .7854) * p.r, p.y + Math.sin(i * .7854) * p.r]);
    S.add(poly, p.h - 1, p.h + 1.6, { k: 'prop' });
  }
  const durgaFence=buildFence(W); if(durgaFence){ plants.trees(37,-2); addFenceSolids(S,durgaFence); }
  const precinct = (x, y) => temples.find(t => Math.hypot(x - t.cx, y - t.cy) < t.zone) || null;
  return { S, temples, gopinatha, parts, plants, free, precinct, durgaFence, ...makeMover(W, S, plants) };
}

// one mover for the map and for the study area. F: walk [x0,y0,x1,y1], ground, waterDepth, bridgeModel
export function makeMover(F, S, plants = null) {
  const [X0, Y0, X1, Y1] = F.walk, B = F.bridgeModel; let kind = '';
  const surface = (x, y, from) => {     // highest walkable level not more than a step above the feet; kind says what it is
    let h = F.ground(x, y); kind = 'ground'; const d = B ? B.deck(x, y) : null;
    if (d !== null && d <= from + STEP + .15 && d > h) { h = d; kind = 'deck'; }
    for (const s of S.at(x, y)) if (s.floor && s.y1 > h && s.y1 <= from + STEP && polyDist(s.poly, x, y, s.holes).d <= 0) { h = s.y1; kind = 'floor'; }
    return h;
  };
  // move one body from (x,y,h) by (dx,dy); returns what stopped it
  function move(b, dx, dy) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / .12)); let hit = null;
    for (let i = 0; i < n; i++) {
      const ox = b.x, oy = b.y, oh = b.h; let x = ox + dx / n, y = oy + dy / n;
      for (let it = 0; it < 4; it++) {
        let moved = false;
        for (const s of S.at(x, y)) {
          if (oh + STEP > s.y1 || oh + 1.7 < s.y0) continue;
          const q = fenceDistance(s,x,y,oh,polyDist,STEP); if (q.d < RADIUS) { x += q.nx * (RADIUS - q.d + 1e-4); y += q.ny * (RADIUS - q.d + 1e-4); moved = true; hit = s.tag.k; }
        }
        plants?.near(x, y, 1.5, t => { if (!t.r || oh > t.h + 3) return; const ex = x - t.x, ey = y - t.y, d = Math.hypot(ex, ey), m = t.r * t.s + RADIUS; if (d < m) { x += ex / (d || 1) * (m - d); y += ey / (d || 1) * (m - d); moved = true; hit = t.kind === 'rock' ? 'rock' : 'tree'; } });
        if (!moved) break;
      }
      const bad = (px, py) => {
        if (px < X0 || px > X1 || py < Y0 || py > Y1) return 'edge';
        const h = surface(px, py, oh), k = kind;
        for (const s of S.at(px, py)) if (oh + STEP <= s.y1 && oh + 1.7 >= s.y0 && fenceDistance(s,px,py,oh,polyDist,STEP).d < RADIUS - .02) return s.tag.k;
        if (k === 'ground') { const w = F.waterDepth(px, py); if (w > MAXDEPTH && w > F.waterDepth(ox, oy)) return 'water'; }
        const run = Math.hypot(px - ox, py - oy); if (k !== 'floor' && h - oh > Math.max(run * MAXSLOPE, .02) + (k === 'deck' ? .3 : 0)) return 'steep';
        if (oh - h > 1.2) return 'drop';
        return null;
      };
      const why = bad(x, y);
      if (why) { hit = why; const a = bad(x, oy), c = bad(ox, y); if (!a) y = oy; else if (!c) x = ox; else { x = ox; y = oy; } }
      b.x = x; b.y = y; b.h = surface(x, y, oh);
    }
    return hit;
  }
  // nearest place to stand: out of walls and deep water, on the deck where there is one
  const stands = (x, y, h) => !S.at(x, y).some(s => h + STEP <= s.y1 && h + 1.7 >= s.y0 && fenceDistance(s,x,y,h,polyDist,STEP).d < RADIUS + .02) && !(h <= F.ground(x, y) + .2 && F.waterDepth(x, y) > MAXDEPTH) && x > X0 + 1 && x < X1 - 1 && y > Y0 + 1 && y < Y1 - 1;
  function clearSpot(x, y) { for (let r = 0; r < 60; r += .7) for (let k = 0; k < (r ? 20 : 1); k++) { const X = x + Math.cos(k * .31416) * r, Y = y + Math.sin(k * .31416) * r, h = surface(X, Y, 1e3); if (stands(X, Y, h)) return [X, Y, h]; } return [x, y, surface(x, y, 1e3)]; }
  return { surface, move, stands, clearSpot, on: () => kind };
}
