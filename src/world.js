// World data and the height field. No DOM, no WebGL: the tests load this same file.
// Data frame: x east, y north, metres. Scene frame: X = x, Y = up, Z = -y.
import { layRoads } from './roads.js';
import { applyBandhaProfile, inBandhaProfile, BANDHA_PROFILE } from './bandha_profile.js';
export function parseWorld(world, buildings, bufs, derived = {}) {
  const g = world.grid, n = g.nx * g.ny;
  const height = new Uint16Array(bufs.height), water = new Uint16Array(bufs.water);
  const tint = new Uint8Array(bufs.tint), treeCover = new Uint8Array(bufs.trees), seen = new Uint8Array(bufs.seen), D = world.dated;
  const cover = new Uint8Array(bufs.cover), flags = new Uint8Array(bufs.flags), far = new Int16Array(bufs.far);
  if (height.length !== n || water.length !== n || cover.length !== n || flags.length !== n || tint.length !== 3 * D.nx * D.ny || treeCover.length !== D.nx * D.ny || seen.length !== D.nx * D.ny) throw new Error('World grids are incomplete');
  const W = {
    ...world, height, water, cover, flags, farData: far, farTint: new Uint8Array(bufs.fartint), tint, treeCover, seen, buildings: buildings.b, marks: buildings.marks, conflicts: derived.conflicts?.conflicts || [],
    assets: derived.assets ? { ...derived.assets, bin: derived.modelBin, surfaces: derived.surfaces, plants: derived.plants, sky: derived.sky } : null,
    minX: g.x0, minY: g.y0, maxX: g.x0 + (g.nx - 1) * g.cell, maxY: g.y0 + (g.ny - 1) * g.cell,
  };
  W.ponds = derived.ponds || { drawn: [], seen: [], seen_bits: [] };   // small standing water of the same dated scenes, laid over the world files (pipeline/small_ponds.py)
  W.basins = derived.basins || { basins: [], drawn: [], seen_bits: [] };   // official pond outlines and the water inside them (pipeline/nwic_ponds.py)
  { const q = v => Math.round((v - g.h0) / g.scale), wet = world.coverClasses.indexOf('water'); for (const p of [...W.ponds.drawn, ...W.basins.drawn]) p.cells.forEach((k, i) => { water[k] = q(p.level); height[k] = q(p.level - (p.deep[i] ? .9 : .35)); cover[k] = wet; }); for (const [k, b] of [...W.ponds.seen_bits, ...W.basins.seen_bits]) seen[k] |= b; }
  applyBandhaProfile(world, height, water, cover, flags);
  W.bandhaProfile = BANDHA_PROFILE; W.inBandhaProfile = (x,y)=>inBandhaProfile(x,y,world.bandha.stretches);
  W.ways = layRoads(W.roads, derived.corridors);   // paved width and shoulder of every road, left and right (pipeline/road_corridors.py); W.roads keeps the lines and the older widths
  W.village = derived.village || null; W.life = derived.life || null; // yards, roadside and people, all modelled: src/village.js
  W.fronts = derived.fronts || null;   // which side of each house looks at a road (pipeline/house_fronts.py); without it the front is the side given in buildings.json
  if (W.fronts && W.fronts.rows.length !== W.buildings.length) throw new Error('House fronts do not belong to these houses');
  W.hAt = (i, j) => height[j * g.nx + i] * g.scale + g.h0;
  // exact height of the drawn triangles: every cell is split from (i,j) to (i+1,j+1)
  W.ground = (x, y) => {
    let u = (x - g.x0) / g.cell, v = (y - g.y0) / g.cell;
    u = Math.min(Math.max(u, 0), g.nx - 1.0001); v = Math.min(Math.max(v, 0), g.ny - 1.0001);
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * g.nx + i;
    const h00 = height[k], h10 = height[k + 1], h01 = height[k + g.nx], h11 = height[k + g.nx + 1];
    const h = a >= b ? h00 + (h10 - h00) * a + (h11 - h10) * b : h00 + (h01 - h00) * b + (h11 - h01) * a;
    return h * g.scale + g.h0;
  };
  W.cell = (x, y) => {
    const i = Math.min(Math.max(Math.round((x - g.x0) / g.cell), 0), g.nx - 1), j = Math.min(Math.max(Math.round((y - g.y0) / g.cell), 0), g.ny - 1);
    return j * g.nx + i;
  };
  W.coverAt = (x, y) => world.coverClasses[cover[W.cell(x, y)]];
  W.flagAt = (x, y) => flags[W.cell(x, y)];
  W.waterLevel = 30;                   // the river; ponds have their own level in water.bin
  W.levelAt = k => water[k] * g.scale + g.h0;
  // colour of the ground as seen on the dated scene (10 m pixels), linear reflectance, bilinear
  W.tintAt = (x, y, out = [0, 0, 0]) => {
    const u = Math.min(Math.max((x - g.x0) / D.cell, 0), D.nx - 1.001), v = Math.min(Math.max((y - g.y0) / D.cell, 0), D.ny - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = (j * D.nx + i) * 3;
    for (let q = 0; q < 3; q++) { const s = (tint[k + q] * (1 - a) + tint[k + 3 + q] * a) * (1 - b) + (tint[k + 3 * D.nx + q] * (1 - a) + tint[k + 3 * D.nx + 3 + q] * a) * b; out[q] = (s / 255) ** 2 * D.max; }
    return out;
  };
  const dc = (x, y) => Math.min(Math.max(Math.round((y - g.y0) / D.cell), 0), D.ny - 1) * D.nx + Math.min(Math.max(Math.round((x - g.x0) / D.cell), 0), D.nx - 1);
  W.treesAt = (x, y) => treeCover[dc(x, y)] / 255;
  W.seenAt = (x, y) => seen[dc(x, y)]; // bit i: water on the scene W.dated.seen[i]
  W.waterDepth = (x, y) => {           // > 0 only inside the mapped river polygon and below the water level
    const u = Math.floor((x - g.x0) / g.cell), v = Math.floor((y - g.y0) / g.cell);
    if (u < 0 || v < 0 || u >= g.nx - 1 || v >= g.ny - 1) return 0;
    const k = v * g.nx + u;
    const l = Math.max(water[k], water[k + 1], water[k + g.nx], water[k + g.nx + 1]);
    return l ? l * g.scale + g.h0 - W.ground(x, y) : 0;
  };
  W.bridgeModel = makeBridge(world.bridge);
  { // where one can go: the river first. The bank is reached by a checked foot path from the mapped road, the bridge by its mapped line
    const c = world.checkpoints, k = derived.bank, v = world.bridge.main[3], lane = world.bandha.stretches.find(s => s.id === 'east-road-1'), at = i => { const p = world.nodes[i]; return [p[1], p[2]]; };
    let m = null; if (lane) { const q = lane.line[lane.line.length >> 1]; let b = 1e9; world.nodes.forEach((p, i) => { const d = Math.hypot(p[1] - q[0], p[2] - q[1]); if (d < b) { b = d; m = i; } }); }
    W.waypoints = [c[0], ...(k ? [{ name: 'Mahanadi: river bank below the village', p: k.path[k.path.length - 1], node: k.node, path: k.path, look: [k.path[k.path.length - 1][0] - 60, 700] }] : []), { name: 'Mahanadi: view from the bridge', p: v, look: [v[0] - 900, v[1] + 350] }, ...(m === null ? [] : [{ name: 'Lane on the possible line of the bandha', p: at(m), look: [at(m)[0] + 300, at(m)[1] - 40] }]), ...c.slice(1)];
  }
  W.waypoints.push(
    {name:'Illustrative bandha profile: western stretch of east lane',p:[1169.77,-17.56],node:'ov:605f3dd1-f12e-4bd2-b99b-b3e814eeafcb#21',look:[1280,-14.5]},
    {name:'Illustrative bandha profile: east lane beyond hill',p:[1841.5,-171.04],node:'ov:f02b5c20-0770-4835-844e-92de67457920#12',look:[1938.3,-218.8]}
  );
  return W;
}

export const FILES = ['world/world.json', 'world/buildings.json', 'world/height.bin', 'world/water.bin', 'world/cover.bin', 'world/flags.bin', 'world/far.bin', 'derived/road_conflicts.json', 'derived/assets.json', 'derived/models.bin', 'derived/small_ponds.json', 'world/tint.bin', 'world/trees.bin', 'world/seen.bin', 'world/fartint.bin', 'derived/bank_path.json', 'derived/surfaces.json', 'derived/surfaces.bin', 'derived/plants.json', 'derived/plants.bin', 'derived/sky.json', 'derived/sky.bin', 'derived/nwic_ponds.json', 'derived/road_corridors.json', 'derived/house_fronts.json', 'derived/village.json', 'derived/life.json', 'derived/life.bin'];
export const assemble = r => parseWorld(r[0], r[1], { height: r[2], water: r[3], cover: r[4], flags: r[5], far: r[6], tint: r[11], trees: r[12], seen: r[13], fartint: r[14] }, { bank: r[15], conflicts: r[7], assets: r[8], modelBin: r[9], ponds: r[10], basins: r[22], corridors: r[23], fronts: r[24], village: r[25], life: r[26] && { json: r[26], bin: r[27] }, surfaces: { json: r[16], bin: r[17] }, plants: { json: r[18], bin: r[19] }, sky: { json: r[20], bin: r[21] } });
export async function loadWorld(base, onProgress = () => {}) {
  let done = 0;
  return assemble(await Promise.all(FILES.map(async n => {
    const q = await fetch(base + n);
    if (!q.ok) throw new Error(`${n}: HTTP ${q.status}`);
    const v = n.endsWith('.json') ? await q.json() : await q.arrayBuffer();
    onProgress(++done / FILES.length);
    return v;
  })));
}

// ---- bridge: plan from OSM, vertical profile is an engineering approximation (see world.json bridge.modelled)
export function makeBridge(b) {
  const line = pts => {
    const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, s, len: s[s.length - 1] };
  };
  const main = line(b.main), branch = line(b.branch);
  main.half = b.width / 2; branch.half = b.branchWidth / 2;
  main.h = s => Math.min(b.plateau, b.hs + b.grade * s, b.hn + b.grade * (main.len - s));
  main.kerb = s => b.kerb * smooth(Math.min(s, main.len - s) / 4);       // raised footways, let down to the road at both ends
  const hj = main.h(b.junctionS) + main.kerb(b.junctionS);                // the branch leaves from the footway
  branch.h = s => hj + (b.hi - hj) * smooth((s - 20) / (branch.len - 25));
  const at = (L, s) => {
    s = Math.min(Math.max(s, 0), L.len); let i = 1; while (i < L.s.length - 1 && L.s[i] < s) i++;
    const A = L.pts[i - 1], B = L.pts[i], d = L.s[i] - L.s[i - 1], t = (s - L.s[i - 1]) / d;
    return { x: A[0] + (B[0] - A[0]) * t, y: A[1] + (B[1] - A[1]) * t, dx: (B[0] - A[0]) / d, dy: (B[1] - A[1]) / d, h: L.h(s), s };
  };
  const project = (L, x, y) => {
    let best = null;
    for (let i = 1; i < L.pts.length; i++) {
      const A = L.pts[i - 1], B = L.pts[i], d = L.s[i] - L.s[i - 1], dx = (B[0] - A[0]) / d, dy = (B[1] - A[1]) / d;
      const t = Math.min(Math.max((x - A[0]) * dx + (y - A[1]) * dy, 0), d), ox = x - A[0] - dx * t, oy = y - A[1] - dy * t, q = Math.hypot(ox, oy);
      if (!best || q < best.d) best = { d: q, s: L.s[i - 1] + t, side: Math.sign(dx * oy - dy * ox) || 1, along: (x - A[0]) * dx + (y - A[1]) * dy - t };
    }
    return best;
  };
  const deck = (x, y) => {             // deck level above this point, or null
    const p = project(main, x, y);
    if (p.d <= main.half && Math.abs(p.along) < 1e-6) return main.h(p.s) + (p.d > b.carriageway / 2 ? main.kerb(p.s) : 0);
    const q = project(branch, x, y);
    if (q.d <= branch.half && Math.abs(q.along) < 1e-6) return branch.h(q.s);
    return null;
  };
  return { spec: b, main, branch, at, project, deck };
}
export const smooth = t => { t = Math.min(Math.max(t, 0), 1); return t * t * (3 - 2 * t); };
export function hash(a, b = 0, c = 0) {  // deterministic 0..1
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
