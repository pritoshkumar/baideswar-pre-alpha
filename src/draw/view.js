// How the picture is developed: the same for the page and for the picture tools.
import { T } from './geo.js';
export const FOV = 62, NEAR = .18, FAR = 16000, EXPOSURE = 14.2; // the computed daylight counts in shares of the sun above the air
// AgX keeps strong colours from turning into poster paint; white balance left a little warm, as the eye leaves it on a clear winter morning; on top a little contrast and colour, as its own "punchy" look does
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) { vec3 c = AgXToneMapping( color * vec3( 1.02, 1., .985 ) ); float l = dot( c, vec3( .2126, .7152, .0722 ) ); c = max( vec3( 0. ), l + ( c - l ) * 1.3 ); return pow( c, vec3( 1.26 ) ); }`);
export function prepare(renderer, S) {
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.CustomToneMapping; renderer.toneMappingExposure = EXPOSURE; renderer.shadowMap.enabled = S.quality.shadow > 0; renderer.shadowMap.type = T.PCFShadowMap;
}
export function camera(aspect) { const c = new T.PerspectiveCamera(FOV, aspect, NEAR, FAR); c.rotation.order = 'YXZ'; return c; }
