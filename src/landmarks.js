// Temples that are not placed by a survey. Nothing here moves a mapped house or adds one.
// Ramnath: Local accounts place it near the Durga Temple at the Mahanadi, on a hillock that is NOT Hatia. Two approximate mapped roofs carry painted exterior shrine likenesses inspired by dated photographs.
// Each retains its own source outline and previous collision walls; connections, front orientation, current paint and access are not established.
// Gopinatha (mainland): a modelled exterior stands in an approximate vicinity (gopinatha.js); no mapped roof is taken for it. Singhanath (island hill): two of four source roofs carry separate modeled exterior studies; no exact temple placement or individual roof identity is established.
export const RAMNATH = { name: 'Ramnath Temple (approximate)', c: [1465, 47], zone: 14, near: 30, note: 'Approximate identification from local description and photographs, on two roofs of the source map. Shape, height, colours and the side of the doors are not surveyed. Stair and road up here are on no map. Walking only.' };
export const SHRINES = { // by number of the source outline; heights and doors from the hand-over study (door to temple about 1 : 3 in a photograph), checked against no survey
  '7MG7994V+XJC2': { gers: 'd010729e-e5c5-47de-81a6-1b303c42e371', part: 'larger shrine', height: 6.33, wall: 2.75, door: 2.12, tiers: 4, crown: 1 },
  '7MG7994V+XJ7X': { gers: '2fbb042c-73ed-41a2-a578-e0b363ba7bf7', part: 'smaller shrine', height: 5.36, wall: 2.5, door: 1.9, tiers: 3, crown: .9 } };
export const shrineOf = b => SHRINES[b[0]] || null;
export const NOTES = { // roofs the map says a word about; use may be unknown
  '7MG7994V+R9PX': 'Mapped roof near the user-marked western Ramnath approach. Its use is unknown; no gate position or identity is established. The roof and its collision footprint remain unchanged. Two invented household props (haystack and clothesline) are omitted; no mapped structures or plants are removed.',
  '7MG7994V+XM2M': 'Beside the two roofs taken for Ramnath Temple; what it is stays open.',
  '7MG7994M+V8PQ': 'May be a shrine of Gopinatha Temple, but nothing confirms it: the published coordinate, which falls on this roof, is given for the village centre, to one second of arc. The model beside it is an approximate vicinity. The perimeter wall, its entrance and the smaller shrines are reported; their lines and number are in no source, so none is drawn.' };
const ISLAND = 'May belong to Singhanath Temple: the second published point falls among these four roofs, and three of them stand in a row from west to east like the measured temple (16.10 x 6.95 m, entrance east). Which roof is which is not known. Two outlines carry separate modeled historical tower and hall exterior studies, not identified parts of the actual temple; the other two remain ordinary houses. Their connection and access are not established.';
export const ISLAND_ROOFS = ['7MG799CJ+G2CP', '7MG799CJ+G2HR', '7MG799CJ+G3M9', '7MG799CJ+H2G9']; for (const k of ISLAND_ROOFS) NOTES[k] = ISLAND;
export const POINTS = [{ name: 'Singhanath Temple? (four roofs at a published point)', lonlat: [85.380022, 20.37131], why: 'about 100 m from the IGNCA point, which falls on the sand beside the island' }];
export const atRamnath = (x, y, r = RAMNATH.zone) => Math.hypot(x - RAMNATH.c[0], y - RAMNATH.c[1]) < r;
