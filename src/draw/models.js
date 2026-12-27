// Handed-over models as they were baked, one mesh per model: colours in the vertices, scene frame. Their texture coordinates count repeats of about 2 m.
import { T, LAYER, pack } from './geo.js';
const LAY = { stone: 'stone_khondalite', plaster: 'plaster_stained', concrete: 'concrete', wood: 'wood', tile: 'roof_tile', thatch: 'roof_thatch', sheet: 'metal_sheet', terrace: 'roof_terrace' };
export function modelGeometry(assets, id) {
  const G = assets.models[id].groups, n = G.reduce((s, g) => s + g.v, 0), d = { position: new Float32Array(3 * n), normal: new Float32Array(3 * n), uv: new Float32Array(2 * n), colour: new Float32Array(3 * n), sky: new Float32Array(n).fill(1), aux: new Float32Array(2 * n), index: [] }; let v = 0;
  for (const g of G) { let o = g.at; const f = c => { const a = new Float32Array(assets.bin, o, g.v * c); o += a.byteLength; return a; }; d.position.set(f(3), 3 * v); d.normal.set(f(3), 3 * v); d.uv.set(f(2).map(q => q * 2), 2 * v); d.colour.set(f(3), 3 * v); for (let i = 0; i < g.v; i++) { d.aux[2 * (v + i)] = LAYER[LAY[g.m]]; d.aux[2 * (v + i) + 1] = .3; } for (const i of new Uint32Array(assets.bin, o, g.i)) d.index.push(i + v); v += g.v; }
  return pack(d);
}
export function modelGroup(assets, id, M) { const g = new T.Group(), m = new T.Mesh(modelGeometry(assets, id), M.both); g.name = m.name = 'model:' + id; m.castShadow = m.receiveShadow = true; g.add(m); return g; }
