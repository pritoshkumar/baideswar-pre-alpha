// Where the time of a frame goes. Nothing runs until it is switched on (key P, or ?qa in the address).
// frame: from one picture to the next, so it holds waiting for the screen as well. update: walking and scene upkeep on the processor.
// submit: handing the picture to WebGL on the processor. gpu: the graphics card's own clock, where the browser gives it out.
const KEEP = 1200, LATE = 6; // frames remembered; clock questions under way at most, so that asking never holds the card up
/** Median, 95th and 99th percentile (nearest rank), mean of the slowest 1 %. */
export function spread(list) { if (!list.length) return null; const t = Float64Array.from(list).sort(), q = f => t[Math.max(0, Math.ceil(t.length * f) - 1)], k = Math.max(1, Math.round(t.length * .01)); let s = 0, all = 0; for (let i = t.length - k; i < t.length; i++) s += t[i]; for (const v of t) all += v; return { n: t.length, mean: all / t.length, median: q(.5), p95: q(.95), p99: q(.99), max: t[t.length - 1], slowest1pct: s / k }; }
class Ring { constructor() { this.a = new Float32Array(KEEP); this.n = 0; } add(v) { this.a[this.n++ % KEEP] = v; } list() { return this.a.subarray(0, Math.min(this.n, KEEP)); } }
/** The graphics card's clock through EXT_disjoint_timer_query_webgl2: asked every frame, read when the answer is there, never waited for. */
export class GpuClock {
  constructor(gl) { this.gl = gl; this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.ok = !!this.ext?.TIME_ELAPSED_EXT; this.wait = []; this.free = []; this.open = null; this.clear(); }
  clear() { this.ring = new Ring(); this.spoilt = this.skipped = 0; for (const w of this.wait) w.old = true; }
  begin() { if (!this.ok || this.open) return; if (this.wait.length >= LATE) { this.skipped++; return; } const q = this.free.pop() || this.gl.createQuery(); if (!q) return; this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q); this.open = { q, old: false, bad: false }; }
  end() { if (this.open) { this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.wait.push(this.open); this.open = null; } }
  read() { if (!this.ok || !this.wait.length) return; const { gl, wait } = this, done = []; while (wait.length && gl.getQueryParameter(wait[0].q, gl.QUERY_RESULT_AVAILABLE)) done.push(wait.shift()); if (gl.getParameter(this.ext.GPU_DISJOINT_EXT)) for (const w of [...done, ...wait]) w.bad = true; // the clock jumped: nothing that was under way counts
    for (const w of done) { if (w.old) { /* asked before the count began */ } else if (w.bad) this.spoilt++; else this.ring.add(gl.getQueryParameter(w.q, gl.QUERY_RESULT) / 1e6); this.free.push(w.q); } }
  report() { const s = spread(this.ring.list()); return { status: !this.ok ? 'unavailable: the browser does not offer EXT_disjoint_timer_query_webgl2' : s ? 'measured' : 'no answer yet', spoiltByClockJump: this.spoilt, notAsked: this.skipped, ...(s ? { ms: s } : {}) }; }
}
export function makePerf(renderer, now = () => performance.now()) {
  const R = { frame: new Ring(), update: new Ring(), submit: new Ring(), draws: new Ring(), triangles: new Ring() }; let on = false, gpu = null, t0 = 0, t1 = 0;
  const reset = () => { for (const k in R) R[k] = new Ring(); gpu?.clear(); };
  return { get on() { return on; }, set on(v) { if (v && !on) { gpu ||= new GpuClock(renderer.getContext()); reset(); } on = v; }, reset,
    /** Beginning of a frame; ms since the frame before. */
    begin(ms) { if (!on) return; if (ms > 0 && ms < 2000) R.frame.add(ms); t0 = now(); }, drawing() { if (!on) return; t1 = now(); R.update.add(t1 - t0); gpu.begin(); }, end() { if (!on) return; gpu.end(); R.submit.add(now() - t1); R.draws.add(renderer.info.render.calls); R.triangles.add(renderer.info.render.triangles); gpu.read(); },
    text() { const f = spread(R.frame.list()); if (!f) return 'measuring'; const u = spread(R.update.list()), s = spread(R.submit.list()), g = gpu.report(), row = (n, q) => `${n} median ${q.median.toFixed(1)}  p95 ${q.p95.toFixed(1)}  p99 ${q.p99.toFixed(1)} ms`; return `${(1000 / f.mean).toFixed(0)} fps, slowest 1 %: ${(1000 / f.slowest1pct).toFixed(0)} fps\n${row('frame ', f)}\n${row('update', u)}\n${row('submit', s)}\n${g.ms ? row('gpu   ', g.ms) : 'gpu    ' + g.status.split(':')[0]}\ndraws ${renderer.info.render.calls}\ntriangles ${renderer.info.render.triangles}`; },
    /** Everything as plain data. The walk through the scene happens here only, not in the frames. */
    report(scene) { const f = spread(R.frame.list()), o = {}; for (const k in R) o[k] = spread(R[k].list()); const a = now(); let objects = 0; scene.traverse(() => objects++); const walk = now() - a, groups = {}, mats = new Set(); scene.traverseVisible(m => { if (!m.isMesh) return; const g = groups[m.name || 'other'] ||= { objects: 0, triangles: 0 }, e = m.geometry, n = Math.min(e.index ? e.index.count : e.attributes.position?.count || 0, e.drawRange.count); g.objects++; g.triangles += n / 3 * (m.isInstancedMesh ? m.count : e.isInstancedBufferGeometry ? e.instanceCount : 1); mats.add(m.material); });
      return { fps: f && { mean: 1000 / f.mean, slowest1pct: 1000 / f.slowest1pct }, frameMs: o.frame, cpuUpdateMs: o.update, cpuSubmitMs: o.submit, gpu: gpu ? gpu.report() : { status: 'off' }, draws: o.draws, triangles: o.triangles, scene: { objects, traverseMs: walk, materialsInUse: mats.size, shownBeforeViewCulling: groups }, memory: { ...renderer.info.memory }, programs: renderer.info.programs?.length }; } };
}
