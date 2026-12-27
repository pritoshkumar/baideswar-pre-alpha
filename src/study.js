// Detached study area: measured temple exteriors and the two house examples side by side on a blank level field.
// It is NOT part of the map: positions here mean nothing.
import { makeSolids, makeMover } from './physics.js'; import { addModel } from './temple_plan.js'; import { SHRINES } from './landmarks.js';
export const ITEMS = [
  { id: 'durga', y: -70, name: 'Durga Temple', site: null, note: 'Outer size 1.75 x 2.18 x 3.45 m after the IGNCA dossier. Also drawn on the map, provisionally.' },
  { id: 'singhanath', y: -50, name: 'Singhanath Temple', site: [36.4, 14.4], note: 'Outer size 16.10 x 6.95 x 14 m after the survey. Its place on the islet is not settled. Two separate mapped-roof exterior studies on the island are modeled interpretations, not identified parts or the measured joined temple.' },
  { id: 'gopinatha', y: -25, name: 'Gopinatha Temple', site: [39, 24], note: 'Outer size 20 x 8.7 x 14 m after the IGNCA dossier. Perimeter wall along the published 39 x 24 m site, entrance on the east: the dossier confirms a brick wall, but not its line; height and gate are made up. Smaller shrines exist by local knowledge; how many and where is in no source, so none stands here. The same model stands on the map in an approximate vicinity, without the yard: its place is not confirmed, and mapped houses lie where the yard would be.' },
  { id: 'baidyanath', y: 9, name: 'Baidyanath Temple', site: [41.8, 28], note: 'Outer size 18.20 x 7.30 x about 6.50 m after the recovered survey sheet. Held: published points contradict each other.' },
  { id: 'traditional', y: 42, name: 'Example house: tiled roof and veranda', site: null, note: 'Regional example, not a particular house.' },
  { id: 'modern', y: 64, name: 'Example house: concrete with porch', site: null, note: 'Regional example, not a particular house.' },
];
// Without a baked model: the two Ramnath shrines on their mapped outlines, moved here from the hillock
const PAIR = { '7MG7994V+XJC2': [[1458.25, 44.84], [1464.13, 43.36], [1465.82, 50.03], [1459.93, 51.52]], '7MG7994V+XJ7X': [[1465.22, 43.84], [1469.92, 43.35], [1470.59, 49.75], [1465.89, 50.24]] };
export const MORE = [{ id: 'ramnath', y: -82, name: 'Ramnath Temple (approximate)', note: 'Two painted exterior shrine likenesses inspired by dated photographs, on the two approximate mapped outlines. Heights 6.33 and 5.36 m are modeled estimates, not measured. Crown forms are modeled; the connection, door locations, current paint, porch, stair, arch and access are not established.' }];
export const WALL = { y: -25, hx: 19.5, hy: 12, t: .3, h: 1.5, gate: 1.3, post: 2.2 };
const wallParts = ({ y, hx, hy, t, h, gate, post }) => { const r = (x0, y0, x1, y1, z) => ({ p: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z }); return [r(-hx, y - hy, hx, y - hy + t, h), r(-hx, y + hy - t, hx, y + hy, h), r(-hx, y - hy + t, -hx + t, y + hy - t, h), r(hx - t, y - hy + t, hx, y - gate - .4, h), r(hx - t, y + gate + .4, hx, y + hy - t, h), r(hx - .4, y - gate - .4, hx, y - gate, post), r(hx - .4, y + gate, hx, y + gate + .4, post)]; };
export function makeStudy(assets) {
  const F = { minX: -50, minY: -95, maxX: 50, maxY: 90, walk: [-46, -91, 46, 86], ground: () => 0, waterDepth: () => 0, bridgeModel: null }, S = makeSolids();
  for (const i of ITEMS) addModel(S, assets.models[i.id], 0, i.y, 0, { k: 'temple', id: i.id });
  const shrines = Object.entries(SHRINES).map(([id, s]) => ({ s, plan: { P: PAIR[id].map(p => [p[0] - 1465, p[1] - 47 + MORE[0].y]), h0: -.4, fl: .1, front: 0 } })), wall = wallParts(WALL); for (const q of shrines) S.add(q.plan.P, -.6, 5.5, { k: 'temple', id: 'ramnath' }); for (const q of wall) S.add(q.p, -.6, q.z, { k: 'wall', id: 'gopinatha-wall' });
  const near = (x, y) => [...ITEMS, ...MORE].reduce((a, b) => Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a);
  return { F, S, ITEMS, shrines, wall, figures: [...ITEMS.map(i => [assets.models[i.id].max[0] + 2.4, i.y]), [8, MORE[0].y]], near, start: { x: 32, y: -47, to: [0, -47] }, ...makeMover(F, S) };
}
