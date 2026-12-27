// Words for a destination chosen on the map. The way ends at a road point near the selected point, not at the selected thing itself.
// Pure text: mark = [x, y] is the point selected on the map, distances are straight lines in plan, metres. Nothing here changes the way or the arrival test.
const metres = (p, x, y) => { const ok = Array.isArray(p) && [p[0], p[1], x, y].every(Number.isFinite), d = ok ? Math.hypot(p[0] - x, p[1] - y) : NaN; return Number.isFinite(d) ? `${d.toFixed(1)} m` : null; };
/** Beginning of the route note: which road point the way leads to, and how far that is from the selected point. */
export const roadPoint = (label, mark, x, y) => { const d = metres(mark, x, y); return `Road point for ${label}, ${d ? `${d} from selected point` : 'distance from selected point unknown'}`; };
/** Said when the walker arrives at that road point: how far the selected point is from where the walker stands. */
export const roadPointReached = (label, mark, x, y) => { const d = metres(mark, x, y); return `Reached road point for ${label}; ${d ? `selected point ${d} away` : 'distance to selected point unknown'}`; };
