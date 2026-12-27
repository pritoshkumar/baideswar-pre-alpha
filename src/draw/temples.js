import { modelGroup } from './models.js';
export const makeTemples = (W, P, M) => P.temples.map(t => { const g = modelGroup(W.assets, t.id, M); g.position.set(t.cx, t.h, -t.cy); return g; });
