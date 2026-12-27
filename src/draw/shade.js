// The light and the surfaces, as shader text shared by every material. One sky table (data/derived/sky.bin, computed) gives the sky, the light in the shade,
// the haze and the reflections. Texture library: two array textures (colour + height, relief), so that whole house blocks are one draw.
// macroTone and the detiling follow vendor/puri/materials/shading.js.
import { T, LAYERS } from './geo.js';
export const LIB = /* glsl */`
uniform sampler2D uSky, uMacro; uniform vec2 uAxis; uniform vec3 uSH[9], uSunDir, uAir; uniform float uTime; uniform vec3 uEye;
uniform highp sampler2DShadow uFarMap; uniform mat4 uFarMatrix; uniform float uFarOn;
vec3 skyAt(vec3 d) { float f = max(length(d.xz), 1e-4), a = acos(clamp(dot(d.xz, uAxis) / f, -1., 1.)) / PI, e = asin(clamp(d.y, -1., 1.)) / (PI * .5), v = .5 + .5 * sign(e) * sqrt(abs(e)); return texture(uSky, vec2((a * 63. + .5) / 64., v)).rgb; }
vec3 skyLight(vec3 n) { return max(vec3(0.), .282095 * uSH[0] + .488603 * (uSH[1] * n.x + uSH[2] * n.y + uSH[3] * n.z) + 1.092548 * (uSH[4] * n.x * n.z + uSH[5] * n.z * n.y + uSH[7] * n.x * n.y) + .315392 * uSH[6] * (3. * n.y * n.y - 1.) + .546274 * uSH[8] * (n.x * n.x - n.z * n.z)); }
vec3 haze(vec3 c, vec3 p) { vec3 d = p - cameraPosition; float l = length(d), k = exp(-max(0., .5 * (p.y + cameraPosition.y) - 45.) / 1100.); vec3 t = exp(-uAir * l * k); float q = length(d.xz) / max(l, 1.); vec3 air = skyAt(normalize(vec3(d.x, max(d.y, .012 * length(d.xz)), d.z) + vec3(1e-4, 1e-6, 0.))); if (q < .7) air = mix(skyAt(normalize(vec3(-uSunDir.z, .012, uSunDir.x))), air, smoothstep(.15, .7, d.y > 0. ? 1. : q)); return mix(air, c, t); } // looking down there is no horizon glare to look into
float farSun(vec3 p) { if (uFarOn < .5) return 1.; vec3 q = (uFarMatrix * vec4(p, 1.)).xyz; vec2 e = min(q.xy, 1. - q.xy); float w = smoothstep(0., .06, min(e.x, e.y)); if (w <= 0.) return 1.; float s = 0., r = 1. / float(textureSize(uFarMap, 0).x); q.z -= .0022; s += texture(uFarMap, vec3(q.xy + vec2(-r, -r) * .7, q.z)) + texture(uFarMap, vec3(q.xy + vec2(r, -r) * .7, q.z)) + texture(uFarMap, vec3(q.xy + vec2(-r, r) * .7, q.z)) + texture(uFarMap, vec3(q.xy + vec2(r, r) * .7, q.z)); return mix(1., s * .25, w); }
vec3 macroTone(vec3 c, vec2 uv, float strength, float warm, float dust, float ao, float up) {
  vec4 wide = texture(uMacro, uv / 53.), near = texture(uMacro, uv.yx / 11.7), spots = texture(uMacro, vec2(.8 * uv.x + .6 * uv.y, .8 * uv.y - .6 * uv.x) / 17.3);
  float blot = smoothstep(.57, .7, spots.a), rim = smoothstep(.54, .57, spots.a) * (1. - smoothstep(.57, .61, spots.a)), scuffed = 1. - smoothstep(.3, .46, spots.b), stain = up * (1.3 * scuffed - smoothstep(.2, .65, wide.a) * (2.8 * blot + 1.2 * rim));
  float tone = 1. + strength * (2. * (wide.r - .5) + 1.4 * (near.g - .5) + stain), w = warm * 2. * (wide.b - .5); c *= tone * vec3(1. + w, 1., 1. - w);
  return mix(c, vec3(.235, .184, .134), dust * smoothstep(.6, 1.15, near.a * .6 + wide.g * .4 + 1.35 * (1. - ao))); }
float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
`;
export const LAYER_LIB = /* glsl */`
uniform sampler2DArray uColour, uRelief; uniform vec2 uRepeat[${LAYERS.length}]; uniform vec3 uMean[${LAYERS.length}];
vec3 bent(vec3 n, vec3 p, vec2 uv, vec2 r) { vec3 a = dFdx(p), b = dFdy(p); vec2 c = dFdx(uv), d = dFdy(uv); vec3 e = cross(b, n), f = cross(n, a), t = e * c.x + f * d.x, s = e * c.y + f * d.y; float k = inversesqrt(max(max(dot(t, t), dot(s, s)), 1e-20)); return normalize(n * sqrt(max(.05, 1. - dot(r, r))) + (t * r.x + s * r.y) * k); }
`;
// The lit part of three's own shader stays (sun with its shadow map, micro-facet reflection); surface, shade and haze are ours.
// opt: head/vert (vertex), fhead (declarations), surface (must set: vec3 sColour, sN (world); float sRough, sAO, sAlpha), thin: light through leaves
const DIR = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
export function skin(m, U, key, { head = '', vert = '', normal = '', fhead = '', surface, thin = '', mirror = '', after = '' }) {
  let begin = T.ShaderChunk.lights_fragment_begin; const at = begin.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), i = begin.indexOf(DIR, at); if (at < 0 || i < 0) throw new Error('three.js changed: directional light not found');
  begin = begin.slice(0, i) + `
		{ float inside = 0.;
		#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
			vec2 edge = min( vDirectionalShadowCoord[ 0 ].xy, 1. - vDirectionalShadowCoord[ 0 ].xy ); inside = smoothstep( 0., .05, min( edge.x, edge.y ) );
		#endif
		if ( inside < 1. ) directLight.color *= mix( farSun( vW + sN * .5 ), 1., inside ); ${thin} }
		` + begin.slice(i);
  const amb = 'vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', spec = 'vec3 clearcoatRadiance = vec3( 0.0 );'; if (!begin.includes(amb) || !begin.includes(spec)) throw new Error('three.js changed: ambient light not found');
  begin = begin.replace(amb, 'vec3 irradiance = skyLight( sN ) * PI;').replace(spec, `radiance = ${mirror || 'skyLight( reflect( normalize( vW - cameraPosition ), sN ) )'};\n\t` + spec);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); const put = (t, a, b) => { if (!t.includes(a)) throw new Error('three.js changed: ' + a); return t.replace(a, () => b); };
    let v = put(s.vertexShader, '#include <common>', `#include <common>\nvarying vec3 vW, vN;\n${head}`); if (normal) v = put(v, '#include <beginnormal_vertex>', normal); if (vert) v = put(v, '#include <begin_vertex>', vert);
    v = put(v, '#include <fog_vertex>', `#include <fog_vertex>\n{ vec4 w = vec4( transformed, 1. ); vec3 wn = objectNormal;\n#ifdef USE_INSTANCING\n w = instanceMatrix * w; wn = mat3( instanceMatrix ) * wn;\n#endif\n vW = ( modelMatrix * w ).xyz; vN = mat3( modelMatrix ) * wn; ${after}\n}`); s.vertexShader = v;
    let f = put(s.fragmentShader, '#include <common>', `#include <common>\nvarying vec3 vW, vN;\n${LIB}\n${fhead}`);
    f = put(f, '#include <color_fragment>', `vec3 sColour, sN; float sRough = 1., sAO = 1., sAlpha = 1., sGloss = 1.;\n${surface}\ndiffuseColor = vec4( sColour, sAlpha );`); f = put(f, '#include <roughnessmap_fragment>', 'float roughnessFactor = sRough;');
    f = put(f, '#include <normal_fragment_begin>', 'vec3 nonPerturbedNormal = normalize( ( viewMatrix * vec4( vN, 0. ) ).xyz ), normal = normalize( ( viewMatrix * vec4( sN, 0. ) ).xyz );'); f = put(f, '#include <lights_fragment_begin>', begin);
    f = put(f, '#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= sAO; reflectedLight.indirectSpecular *= sAO * sAO * sGloss; reflectedLight.directSpecular *= sGloss;'); f = put(f, '#include <opaque_fragment>', 'outgoingLight = haze( outgoingLight, vW );\n#include <opaque_fragment>'); s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => key; return m;
}
export function skyUniforms(sky) {
  const J = sky?.json || { width: 2, height: 2, sunDir: [.467, .607, .643], axis: [.588, .809], sun: [.67, .54, .4], harmonics: new Array(27).fill(.1), extinction: [2e-4, 2.4e-4, 3e-4] }, half = new Uint16Array(J.width * J.height * 4), src = sky ? new Float32Array(sky.bin) : new Float32Array(16).fill(.1); for (let i = 0; i < half.length; i++) half[i] = T.DataUtils.toHalfFloat(src[i]);
  const t = new T.DataTexture(half, J.width, J.height, T.RGBAFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; const d = new T.DepthTexture(1, 1, T.UnsignedIntType); d.compareFunction = T.LessEqualCompare; d.needsUpdate = true;
  return { json: J, U: { uSky: { value: t }, uAxis: { value: new T.Vector2(...J.axis) }, uSH: { value: Array.from({ length: 9 }, (_, i) => new T.Vector3(...J.harmonics.slice(3 * i, 3 * i + 3))) }, uSunDir: { value: new T.Vector3(...J.sunDir) }, uAir: { value: new T.Vector3(...J.extinction) }, uTime: { value: 0 }, uEye: { value: new T.Vector3() }, uFarMap: { value: d }, uFarMatrix: { value: new T.Matrix4() }, uFarOn: { value: 0 } } };
}
