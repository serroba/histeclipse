/**
 * The Galaxy as light: the Whirlpool's way of drawing (`stellarShader.ts`) for a model seen from
 * any side and from inside. Each point is a soft spot, `spread` kpc wide in the plane and flatter
 * across it. The dust is added up first, with how far away it is; then each spot of light is
 * dimmed by the dust in front of it, pixel by pixel; then all of it is turned into a picture once.
 */

import { AS_LIGHT } from '../../globe/addedLight';

/** Kiloparsecs from the camera throughout: the scene's own numbers are too large for a GPU. */
export const galaxyLightVertex = /* glsl */ `
attribute vec3 tint;
attribute vec2 light; // how much light (or dust), and which group
attribute float spread;
uniform mat4 view;
uniform mat4 lens;
uniform vec3 pole;
uniform float high; // pixels
uniform float groups[5];
uniform float share;
varying vec3 energy;
varying float depth;
varying vec4 shape;
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
  vec4 at = view * vec4(position, 1.);
  float away = -at.z;
  vec4 clip = lens * at;
  gl_Position = vec4(clip.xy, 0., clip.w);
  float px = .5 * high * lens[1][1] / max(.05, away);
  float power = light.x * share * smoothstep(.4, 1.6, away);
  #ifndef DUST
    power *= groups[int(light.y + .5)];
  #endif
  float sigma = spread * px;
  float flatness = FLAT;
  #ifdef GRAIN
    // Stars picked out one by one: most of their light from a few of them.
    float rare = pow(hash(position.x * 91.7 + position.y * 37.3), 12.);
    power *= .35 + 8.45 * rare;
    sigma = min(1.5, (.012 + .03 * rare) * px);
    flatness = 1.;
  #endif
  // No spot narrower than a pixel can hold, nor wider than a GPU draws.
  sigma = clamp(sqrt(.2 + sigma * sigma), .45, 40.);
  // The spot seen from the side is flatter, along the way the pole points on screen.
  float lean = length(pole.xy);
  float flat2 = 1. - (1. - flatness * flatness) * lean * lean;
  shape = vec4(lean > 1e-4 ? pole.xy / lean : vec2(0., 1.), 1. / flat2 - 1., .5 / (sigma * sigma));
  float size = clamp(ceil(5.2 * sigma), 2., 210.);
  gl_PointSize = size;
  shape.w *= size * size;
  float norm = px * px / (6.2831853 * sigma * sigma * sqrt(flat2));
  depth = away;
  if (power <= 0. || away <= .05) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; }
  energy = tint * power * norm;
}
`;

export const galaxyLightFragment = /* glsl */ `
uniform sampler2D dust;
uniform vec2 size;
varying vec3 energy;
varying float depth;
varying vec4 shape;
void main() {
  vec2 p = gl_PointCoord - .5;
  if (dot(p, p) > .25) discard;
  p.y = -p.y;
  float along = dot(p, shape.xy);
  float spot = exp(-shape.w * (dot(p, p) + shape.z * along * along));
  #ifdef DUST
    gl_FragColor = vec4(energy.x * spot * vec2(1., depth), 0., 0.);
  #else
    vec2 seen = texture2D(dust, gl_FragCoord.xy / size).rg;
    float middle = seen.y / max(1e-5, seen.x);
    // Behind the dust, in it, or in front of it.
    float tau = min(8., seen.x) * smoothstep(-.35, .35, depth - middle);
    // Red, green and blue stopped unequally: A(R), A(V), A(B) of Fitzpatrick (1999, Table 2).
    gl_FragColor = vec4(energy * spot * exp(-tau * vec3(.748, 1., 1.323)), 0.);
  #endif
}
`;

/** Turn the light into a picture: the bright centre and the faint edge both in range, hue kept. */
export const galaxyPictureFragment = /* glsl */ `
uniform sampler2D smoothed;
uniform sampler2D grains;
uniform float fade;
uniform float grey;
varying vec2 ndc;
${AS_LIGHT}
void main() {
  vec2 uv = ndc * .5 + .5;
  vec3 light = max(vec3(0.), texture2D(smoothed, uv).rgb + texture2D(grains, uv).rgb);
  float bright = dot(light, vec3(.2126, .7152, .0722));
  float shown = asinh(bright * STRETCH) / asinh(WHITE * STRETCH);
  vec3 rgb = light * (shown / max(1e-6, bright));
  // Where one colour is past white, let it go to white rather than change hue.
  float most = max(rgb.r, max(rgb.g, rgb.b));
  rgb = most > 1. ? mix(rgb / most, vec3(1.), min(.6, (most - 1.) * .5)) : rgb;
  rgb = mix(rgb, vec3(.62 * min(1., shown)), grey);
  rgb = pow(rgb, vec3(1. / 2.2)) - .035;
  gl_FragColor = asLight(max(vec3(0.), rgb) * fade);
}
`;
