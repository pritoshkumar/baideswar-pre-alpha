// Puts the drawn world together. Needs no DOM; the page, the tests and the picture tools all use it.
import { T, Geo, rgb } from './geo.js'; import { makeTextures, makeMaterials } from './textures.js'; import { makeTerrain, makeWater, makeFar, makeRoads } from './land.js'; import { makeHouses } from './houses.js'; import { makeBridgeMeshes } from './bridge.js'; import { makeTemples } from './temples.js'; import { makeGopinatha } from './gopinatha.js'; import { modelGroup } from './models.js'; import { makePlantLayer, makeProps, makeGrass } from './plants.js'; import { LIB } from './shade.js'; import { buildShrine } from './shrine.js'; import { makeVillage, makeFigures } from './village.js'; import { makeLife } from '../life.js';
// grass: [reach m, tufts per 16 m2, blades, joints, spread, height, width]
export const QUALITY = {
  high: { trees: 2600, view: 1, shadow: 4096, far: 4096, near: 26, mid: 420, fine: 26, meshes: 130, detail: 1, village: [34, 150, 420], people: [6.5, 22, 62], crowd: 170, grass: [[11, 190, 14, 2, .15, .15, .0050], [44, 80, 9, 1, .27, .15, .0115]] },
  medium: { trees: 1900, view: .8, shadow: 2048, far: 2048, near: 10, mid: 200, fine: 15, meshes: 80, detail: .5, village: [16, 95, 260], people: [0, 14, 42], crowd: 110, grass: [[9, 120, 11, 2, .16, .15, .0062], [30, 56, 7, 1, .27, .15, .0135]] },
  low: { trees: 1200, view: .55, shadow: 0, far: 0, near: 0, mid: 70, fine: 0, meshes: 40, detail: 0, village: [0, 60, 150], people: [0, 6, 26], crowd: 65, grass: [[16, 60, 7, 1, .27, .15, .0135]] } };
const BOX = 78, FARBOX = 640;
function sky(U, J) { const m = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.ShaderMaterial({ uniforms: U, side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: `#include <common>\nvarying vec3 vD;\n${LIB}\nvoid main() { vec3 d = normalize( vD ); d.y = max( d.y, .012 ); d = normalize( d ); vec3 c = skyAt( d ); float s = dot( normalize( vD ), uSunDir ); c += vec3( ${J.sun.map(v => (v * 40).toFixed(2)).join(', ')} ) * smoothstep( .99996, .999985, s ); gl_FragColor = vec4( c, 1. );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); m.name = 'sky'; m.frustumCulled = false; m.renderOrder = -10; m.scale.setScalar(9000); return m; }
function daylight(scene, J, size) { const sun = new T.DirectionalLight(0xffffff, 1); sun.color.setRGB(...J.sun, T.LinearSRGBColorSpace); scene.add(sun, sun.target); sun.castShadow = size > 0; if (size) { sun.shadow.mapSize.set(size, size); const c = sun.shadow.camera; c.left = c.bottom = -BOX; c.right = c.top = BOX; c.near = 1; c.far = 460; sun.shadow.bias = -.00006; sun.shadow.normalBias = .035; sun.shadow.autoUpdate = false; } return sun; }
export function buildScene(W, P, quality = 'high') {
  const scene = new T.Scene(), X = makeTextures(W.assets), M = makeMaterials(X), Q = QUALITY[quality], J = X.sky, SUN = new T.Vector3(...J.sunDir); M.fine.value = Q.detail; const dome = sky(X.base, J), sun = daylight(scene, J, Q.shadow); scene.add(dome);
  const land = makeTerrain(W, M.ground, scene), water = makeWater(W, M.water); scene.add(water, makeFar(W, M.ground)); const culled = [], solid = [], keep = l => l.forEach(o => { scene.add(o); culled.push(o); if (o.castShadow) solid.push(o); });
  if(P.durgaFence)addDurgaFence(P.durgaFence,M,scene); keep(makeRoads(W, M)); keep(makeBridgeMeshes(W, P, M)); makeTemples(W, P, M).forEach(o => scene.add(o)); makeGopinatha(W, P, M).forEach(o => scene.add(o)); if (P.plants.props.length) culled.push(...makeProps(W, P, M, scene)); const plants = makePlantLayer(P, M, scene, W.assets, Q), grass = makeGrass(W, P, M, scene, Q), things = makeVillage(W, M, scene, Q), life = makeLife(W, P), figures = makeFigures(W, M, scene, Q), jobs = makeHouses(W, M);
  // ---- shadows: nothing that casts one moves, so the maps are drawn again only when the walker has gone some way or something new stands there
  const v = new T.Vector3(), right = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), SUN).normalize(), top = new T.Vector3().crossVectors(SUN, right), at = new T.Vector3(1e9, 0, 0), snap = (p, g, out) => { const a = Math.round(p.dot(right) / g) * g, b = Math.round(p.dot(top) / g) * g; return out.copy(right).multiplyScalar(a).addScaledVector(top, b).addScaledVector(SUN, p.dot(SUN)); }; let seen = -1, built = -1; const count = { near: 0, far: 0 };
  function nearShadow(p) { if (!sun.castShadow || (at.distanceTo(p) < 9 && seen === plants.version + (things?.version || 0) && built === jobs.length)) return; if (at.distanceTo(p) >= 9) { at.copy(p); snap(p, 2 * BOX / Q.shadow, sun.target.position); sun.position.copy(sun.target.position).addScaledVector(SUN, 220); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); } seen = plants.version + (things?.version || 0); built = jobs.length; sun.shadow.needsUpdate = true; count.near++; }
  const wide = Q.far ? farShadow(X, Q.far, SUN, solid, plants, snap) : null, U = X.base; let wideBuilt = -1;
  return { scene, sun, water, dome, M, jobs, quality: Q, plants, grass, land, things, life, shadows: count,
    step(n = 4) { while (n-- > 0 && jobs.length) keep(jobs.pop()()); return jobs.length; },
    update(cam, x, y, dt = 0, all = false) { U.uEye.value.copy(cam.position); U.uTime.value = (U.uTime.value + dt) % 3600; let more = false; do { more = land.update(x, y, all ? 1e9 : 1); more = plants.update(x, y, all ? 1e9 : 1) || more; more = grass.update(x, y, all ? 1e9 : 3) || more; if (things) more = things.update(x, y, all ? 1e9 : 1) || more; } while (all && more);
      for (const o of culled) { const s = o.boundingSphere || o.geometry.boundingSphere; o.visible = v.copy(s.center).distanceTo(cam.position) - s.radius < (o.userData.far || 2500) * Q.view; }
      if (life && figures) figures.update(life.update(dt, { x, y }, Q.crowd), cam, x, y); dome.position.copy(cam.position); nearShadow(cam.position); return more; }, // true while something is still to be put up
    /** Work on the graphics card that comes before the picture: the wide shadow map, now and then. */
    before(renderer) { if (!wide) return; U.uFarOn.value = 1; if (wide.draw(renderer, U.uEye.value, wideBuilt !== jobs.length)) { wideBuilt = jobs.length; count.far++; } } };
}
// Shadows of houses and trees out to about 600 m, in one map of the whole neighbourhood.
function farShadow(X, size, SUN, solid, plants, snap) {
  const depth = new T.DepthTexture(size, size, T.UnsignedShortType); depth.compareFunction = T.LessEqualCompare; depth.magFilter = depth.minFilter = T.LinearFilter; const rt = new T.WebGLRenderTarget(size, size, { format: T.RedFormat, depthTexture: depth, generateMipmaps: false, stencilBuffer: false }), scene = new T.Scene(), cam = new T.OrthographicCamera(-FARBOX, FARBOX, FARBOX, -FARBOX, 1, 1500), at = new T.Vector3(1e9, 0, 0), U = X.base, bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  const plain = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false }), L = plants.library, card = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uCard: { value: L.card }, uSunDir: U.uSunDir }, vertexShader: `attribute vec4 spot; attribute vec4 kind; varying vec2 vQ; uniform vec3 uSunDir; void main() { vec3 f = normalize( vec3( uSunDir.x, 0., uSunDir.z ) ), r = vec3( f.z, 0., -f.x ), u = normalize( vec3( 0., 1., 0. ) - f * uSunDir.y * .7 ); vec2 c = vec2( mod( kind.x, 8. ), floor( kind.x / 8. ) ); vQ = ( c + vec2( position.x + .5, position.y ) * .97 + .015 ) / vec2( 8., 8. ); gl_Position = projectionMatrix * viewMatrix * vec4( spot.xyz + ( r * position.x + u * position.y ) * spot.w, 1. ); }`, fragmentShader: 'varying vec2 vQ; uniform sampler2D uCard; void main() { if ( textureLod( uCard, vQ, 1.5 ).a < .4 ) discard; gl_FragColor = vec4( 1. ); }' });
  const twin = (o, m) => { const q = new T.Mesh(o.geometry, m); q.matrixAutoUpdate = false; return q; };
  return { rt, draw(renderer, eye, fresh) { if (!fresh && at.distanceTo(eye) < 90) return false; at.copy(eye); snap(eye, 2 * FARBOX / size, cam.position); cam.position.addScaledVector(SUN, 800); cam.up.set(0, 1, 0); cam.lookAt(cam.position.x - SUN.x, cam.position.y - SUN.y, cam.position.z - SUN.z); cam.updateMatrixWorld(); scene.clear(); for (const o of solid) if (o.name === 'houses' || o.name === 'bridge') scene.add(o.userData.twin ||= twin(o, plain)); for (const c of plants.chunks.values()) if (c.m) scene.add(c.m.userData.twin ||= twin(c.m, card));
    const old = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = auto; U.uFarMap.value = depth; U.uFarMatrix.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); return true; } };
}
// blank level field with the measured models; shares materials with the map but nothing else
export function buildStudy(W, D, M) {
  const scene = new T.Scene(), J = M.X.sky, SUN = new T.Vector3(...J.sunDir), dome = sky(M.X.base, J), sun = daylight(scene, J, 2048); scene.add(dome);
  const g = new Geo('earth'), l = new Geo('plaster'), R = 700, col = rgb(0xa08a70), line = rgb(0xe8e4d8), S = 100; for (let i = -R; i < R; i += S) for (let j = -R; j < R; j += S) g.quad([i, j, 0], [i + S, j, 0], [i + S, j + S, 0], [i, j + S, 0], col);
  const bar = (x0, y0, x1, y1) => l.quad([x0, y0, .012], [x1, y0, .012], [x1, y1, .012], [x0, y1, .012], line), frame = (x, y, w, h, t = .12) => { bar(x - w / 2, y - h / 2, x + w / 2, y - h / 2 + t); bar(x - w / 2, y + h / 2 - t, x + w / 2, y + h / 2); bar(x - w / 2, y - h / 2 + t, x - w / 2 + t, y + h / 2 - t); bar(x + w / 2 - t, y - h / 2 + t, x + w / 2, y + h / 2 - t); };
  for (const i of D.ITEMS) { const m = modelGroup(W.assets, i.id, M); m.position.set(0, 0, -i.y); scene.add(m); if (i.site) frame(0, i.y, ...i.site); } // white frame: published size of the site
  { const by = {}, all = new Geo(), W0 = rgb(0xd8d2c2), GREY = rgb(0x6f7276); for (const q of D.shrines) buildShrine(q.plan, q.s, by, Geo); for (const q of Object.values(by)) all.add(q); all.on('plaster_stained', .5); for (const q of D.wall) all.prism(q.p, -.1, q.z, W0, 2); all.on('concrete', 0); // a plain figure of 1.70 m beside each building
    for (const p of D.figures) all.lathe(p, [[.001, 0], [.13, .01], [.12, .45], [.17, .85], [.16, 1.05], [.22, 1.36], [.2, 1.42], [.07, 1.47], [.07, 1.5], [.1, 1.54], [.11, 1.61], [.07, 1.68], [.001, 1.7]], 14, GREY); const m = new T.Mesh(all.build(), M.solid); m.castShadow = m.receiveShadow = true; m.name = 'study: likeness'; scene.add(m); }
  const [a, b, c, d] = D.F.walk; frame((a + c) / 2, (b + d) / 2, c - a, d - b, .3); const add = (G, m, n) => { const q = new T.Mesh(G.build(), m); q.receiveShadow = true; q.name = n; scene.add(q); }; add(g, M.solid, 'study ground'); add(l, M.paint, 'site size'); const at = new T.Vector3(1e9, 0, 0);
  return { scene, sun, dome, before() { }, update(cam, dt = 0) { const U = M.X.base; U.uFarOn.value = 0; U.uEye.value.copy(cam.position); U.uTime.value += dt; dome.position.copy(cam.position); if (at.distanceTo(cam.position) < 9) return; at.copy(cam.position); sun.target.position.copy(at); sun.position.copy(at).addScaledVector(SUN, 200); sun.target.updateMatrixWorld(); sun.shadow.needsUpdate = true; } };
}

// Exact vetted original 802-prism geometry; physics and drawing consume same vertices.
function addDurgaFence(mesh,M,scene){
 const {positions,indices,parts,origin}=mesh, G=new Geo();
 for(const {role,start,count} of parts){
  const stone=role==='lateriteWall'||role==='corner'||role==='gatePost';
  G.on(stone?'brick':'metal_sheet');
  const colour=rgb(stone?0xb87654:0x394544);
  for(let i=start;i<start+count;i+=3){
   const v=j=>positions.slice(3*indices[j],3*indices[j]+3);
   G.tri(v(i),v(i+1),v(i+2),colour);
  }
 }
 const fence=new T.Mesh(G.build(),M.solid);
 fence.position.set(origin[0],origin[2],-origin[1]);
 fence.name='Durga grille and fixed-open gate (illustrative placement)';
 fence.castShadow=fence.receiveShadow=true;
 scene.add(fence);
}
