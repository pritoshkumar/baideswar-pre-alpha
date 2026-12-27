// Where trees and non-permanent props stand. Scene dressing, not mapped objects: positions are invented,
// density follows tree cover from dated satellite data (ESA WorldCover 2021 and greenness on 2026-03-27). Pure functions, shared by drawing and collision.
import { hash } from './world.js'; import { roadDistance } from './roads.js';
export const CELL = 40;
// Two invented trunks that stood exactly in the straight way from the road to the front of 7MG789HG+MHX9 (0.01 m off its middle) and of 7MG789PQ+8JMF: [cell i, cell j, throw]. Nothing else is taken out.
export const CLEARED = [[-10, -77, 67], [23, -60, 76]];
// Durga: more crowns in the mapped wood about the temple, which the throws leave thin. MODELLED like every other tree: the dated cover says wood, no source gives a trunk, a crown or a species.
// at: the two published points (dossier, open place label); yard: half the diagonal of the published 13.1 x 11.8 m yard, whose place and direction are unknown, so a full circle about both points stays free.
// crown: the widest 'broad' plant at size 1 as it is drawn: 6.121 m to the farthest point of the coarser mango_0 (data/derived/plants.bin), 6.160 m with the wind of src/draw/plants.js, rounded up.
// Only added when makePlants() is given clear(): without it the clearance cannot be checked and the trees stay as they were. pipeline/place_village.mjs therefore passes it, or yard things could be laid out as if these trunks were not there.
export const GROVE = { at: [[1508.14, -36.84], [1481.6, -30.9]], reach: 40, yard: Math.hypot(13.1, 11.8) / 2, crown: 6.2, step: 4, apart: 7, most: 36 };
const inGrove = (x, y, m = 0) => GROVE.at.some(a => Math.hypot(x - a[0], y - a[1]) <= GROVE.reach + m);
// clear(x, y, r): true when a disc is free of solids and roads (supplied by physics.js)
export function makePlants(W, clear, extras = false, garden = null) { // extras: boulders and yard objects, made up, off unless asked for
  const cache = new Map(); let grove = null;
  function trees(ci, cj) {
    const key = ci + ',' + cj; let r = cache.get(key); if (r) return r;
    r = thrown(ci, cj); if (typeof clear === 'function' && inGrove((ci + .5) * CELL, (cj + .5) * CELL, CELL)) for (const t of grove ||= supplement()) if (Math.floor(t.x / CELL) === ci && Math.floor(t.y / CELL) === cj) r.push(t);
    cache.set(key, r); if (cache.size > 40000) cache.clear();
    return r;
  }
  // the added crowns of GROVE, worked out once and the same in every order of asking. Reads thrown(), never trees() or near(). The whole crown, not only the trunk, keeps off the yards,
  // solids, formed roads, water and every flagged square. clear() and roadDistance() look about 1 m round a shape and no further, so the crown is covered with small discs, never asked for as one big one.
  function supplement() {
    const G = GROVE, g = W.grid, out = [], old = [], cand = []; if (!W.ways || !W.landmarks?.durga) return out;
    const x0 = Math.min(...G.at.map(a => a[0])) - G.reach, x1 = Math.max(...G.at.map(a => a[0])) + G.reach, y0 = Math.min(...G.at.map(a => a[1])) - G.reach, y1 = Math.max(...G.at.map(a => a[1])) + G.reach;
    const lane = roadDistance(W.ways.filter(w => w.c.some(p => p[0] > x0 - 60 && p[0] < x1 + 60 && p[1] > y0 - 60 && p[1] < y1 + 60)));
    for (let j = Math.floor(y0 / CELL) - 1; j <= Math.floor(y1 / CELL) + 1; j++) for (let i = Math.floor(x0 / CELL) - 1; i <= Math.floor(x1 / CELL) + 1; i++) old.push(...thrown(i, j), ...(garden ? garden(i, j) : []));
    const open = (x, y, c) => {
      for (let j = Math.floor((y - c - 5 - g.y0) / g.cell); j <= Math.ceil((y + c + 5 - g.y0) / g.cell); j++) for (let i = Math.floor((x - c - 5 - g.x0) / g.cell); i <= Math.ceil((x + c + 5 - g.x0) / g.cell); i++) {
        if (i < 0 || j < 0 || i >= g.nx || j >= g.ny) return false; const u = Math.abs(x - g.x0 - i * g.cell), v = Math.abs(y - g.y0 - j * g.cell), off = h => Math.hypot(Math.max(u - h, 0), Math.max(v - h, 0));
        if (off(g.cell / 2) <= c && W.flags[j * g.nx + i] & 11 || off(g.cell) <= c && W.water[j * g.nx + i]) return false;
      }
      for (let b = Math.floor(y - c - 1); b <= y + c + 1; b++) for (let a = Math.floor(x - c - 1); a <= x + c + 1; a++) if (Math.hypot(a - x, b - y) <= c + .71 && (!clear(a, b, .75) || lane(a, b) < .9)) return false;
      return true;
    };
    for (let j = Math.floor(y0 / G.step); j <= Math.floor(y1 / G.step); j++) for (let i = Math.floor(x0 / G.step); i <= Math.floor(x1 / G.step); i++) {
      const x = (i + hash(i, j, 9001)) * G.step, y = (j + hash(i, j, 9002)) * G.step, s = .75 + .25 * hash(i, j, 9003), d = Math.min(...G.at.map(a => Math.hypot(x - a[0], y - a[1])));
      if (inGrove(x, y) && d >= G.yard + G.crown * s && W.coverAt(x, y) === 'forest' && W.treesAt(x, y) >= .5 && hash(i, j, 9004) <= W.treesAt(x, y)) cand.push({ x, y, s, d, a: hash(i, j, 9005) * 6.283 });
    }
    cand.sort((p, q) => p.d - q.d || p.x - q.x || p.y - q.y);
    for (const { x, y, s, a } of cand) {
      if (out.length >= G.most) break; const far = (t, m) => Math.hypot(t.x - x, t.y - y) >= m, h = W.ground(x, y) - .12;
      if (out.some(t => !far(t, G.apart)) || old.some(t => t.kind !== 'weeds' && !far(t, t.r ? 4 : 1.5))) continue;
      if (Array.from({ length: 16 }, (_, k) => W.ground(x + Math.cos(k * Math.PI / 8) * .24 * s, y + Math.sin(k * Math.PI / 8) * .24 * s)).some(v => v < h + .01)) continue; // the foot of the trunk stays in the ground all round
      if (open(x, y, G.crown * s)) out.push({ x, y, h, kind: 'broad', s, a, r: .24 });
    }
    return out;
  }
  function thrown(ci, cj) {
    const r = [];
    // 26 throws serve every cell; where the satellite cover shows wood more follow, so that the crowns cover about the mapped share of the ground
    const mx = (ci + .5) * CELL, my = (cj + .5) * CELL, wood = !(mx > W.minX && mx < W.maxX && my > W.minY && my < W.maxY) || W.treesAt(mx, my) < .25 ? 26 : W.ground(mx, my) > 52 || Math.hypot(mx + 180, my - 1519) < 280 ? 78 : 54;
    for (let k = 0; k < wood; k++) {
      if (CLEARED.some(q => q[0] === ci && q[1] === cj && q[2] === k)) continue;
      const x = (ci + hash(ci, cj, k * 7 + 1)) * CELL, y = (cj + hash(ci, cj, k * 7 + 2)) * CELL;
      if (x < W.minX + 6 || x > W.maxX - 6 || y < W.minY + 6 || y > W.maxY - 6) continue;
      const c = W.coverAt(x, y), isl = Math.hypot(x + 180, y - 1519) < 260 && W.ground(x, y) > 39 && c !== 'sand'; if (hash(ci, cj, k * 7 + 3) > (c === 'water' || c === 'sand' ? 0 : W.treesAt(x, y) * (isl || W.ground(x, y) > 58 ? .95 : .7))) continue;
      const g = W.grid, k0 = W.cell(x, y); let f = 0;
      for (const o of [0, 1, -1, g.nx, -g.nx]) f |= W.flags[k0 + o] || 0;
      if (f & 11) continue;
      if (W.waterDepth(x, y) > 0) continue;
      const h = W.ground(x, y), sl = Math.hypot(W.ground(x + 4, y) - W.ground(x - 4, y), W.ground(x, y + 4) - W.ground(x, y - 4)) / 8;
      if (sl > .95) continue;
      const q = hash(ci, cj, k * 7 + 4), hill = sl > .16 || h > 62;
      const kind = c === 'scrub' ? 'bush' : isl ? (q < .7 ? 'broad' : q < .85 ? 'sal' : 'bush') : c === 'shrub' && q < .6 ? 'bush' : hill ? (q < .5 ? 'sal' : q < .86 ? 'broad' : 'bush') : c === 'crop' ? (q < .55 ? 'palm' : q < .85 ? 'broad' : 'bush') : q < .42 ? 'broad' : q < .62 ? 'coconut' : q < .74 ? 'banana' : q < .84 ? 'palm' : 'bush';
      r.push({ x, y, h: h - .12, kind, s: .75 + .55 * hash(ci, cj, k * 7 + 5), a: hash(ci, cj, k * 7 + 6) * 6.283, r: kind === 'bush' || kind === 'banana' ? 0 : .24 });
    }
    // boulders on steep ground: scene dressing where the relief is steep, no mapped rocks
    if (extras) for (let k = 0; k < 5; k++) {
      const x = (ci + hash(ci, cj, k * 5 + 201)) * CELL, y = (cj + hash(ci, cj, k * 5 + 202)) * CELL; if (x < W.minX + 6 || x > W.maxX - 6 || y < W.minY + 6 || y > W.maxY - 6) continue;
      const h = W.ground(x, y), sl = Math.hypot(W.ground(x + 4, y) - W.ground(x - 4, y), W.ground(x, y + 4) - W.ground(x, y - 4)) / 8; if (sl < .26 || hash(ci, cj, k * 5 + 203) > sl * 1.5 || W.flags[W.cell(x, y)] & 11 || W.waterDepth(x, y) > 0) continue;
      r.push({ x, y, h: h - .1, kind: 'rock', s: .5 + 1.7 * hash(ci, cj, k * 5 + 204) ** 2.5, a: hash(ci, cj, k * 5 + 205) * 6.283, r: .8 });
    }
    return r;
  }
  const near = (x, y, R, f) => {
    for (let j = Math.floor((y - R) / CELL); j <= Math.floor((y + R) / CELL); j++) for (let i = Math.floor((x - R) / CELL); i <= Math.floor((x + R) / CELL); i++) { for (const t of trees(i, j)) f(t); if (garden) for (const t of garden(i, j)) f(t); }
  };
  // yard props on open ground beside some houses: haystack, woodpile, cart, pots, cot
  const props = [], road = extras && W.ways ? roadDistance(W.ways) : () => 9;
  if (extras) W.buildings.forEach((b, n) => {
    const q = hash(n, 11); if (q > .3) return;
    const p = b[2], m = p.length / 2; let cx = 0, cy = 0, R = 0;
    for (let i = 0; i < m; i++) { cx += p[2 * i] / m; cy += p[2 * i + 1] / m; }
    for (let i = 0; i < m; i++) R = Math.max(R, Math.hypot(p[2 * i] - cx, p[2 * i + 1] - cy));
    const kind = q < .1 ? 'hay' : q < .15 ? 'wood' : q < .185 ? 'cart' : q < .24 ? 'pots' : 'cot', rad = { hay: 1.7, wood: .9, cart: 1.9, pots: .5, cot: 1.1 }[kind];
    for (let t = 0; t < 6; t++) {
      const a = hash(n, 12, t) * 6.283, d = R + rad + 1 + 3 * hash(n, 13, t), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
      if (W.waterDepth(x, y) > 0 || !clear(x, y, rad + .7) || road(x, y) < rad + .5 || props.some(p => Math.hypot(p.x - x, p.y - y) < p.r + rad + .5)) continue;
      props.push({ kind, x, y, h: W.ground(x, y), a: hash(n, 14) * 6.283, r: kind === 'cot' ? 1.05 : kind === 'pots' ? .6 : rad * .85, box: kind === 'cot' ? [.42, .96] : null, s: kind === 'cot' ? 1 : .85 + .3 * hash(n, 15) }); break;
    }
  });
  return { trees, near, props, garden };
}
