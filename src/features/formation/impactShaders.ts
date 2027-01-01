/**
 * The shaders of the simulated impact's fluid (`impactFluid.ts`): its particles as balls in a
 * picture of distances, that picture smoothed, the surface it makes lit, and the vapour round it.
 */

import { AS_LIGHT } from '../../globe/addedLight';

/** How far each side of Earth's centre, in Earth radii, the picture of distances reaches. */
const DEPTH = 40;

export const BALL_VERTEX = /* glsl */ `
  attribute float heat;
  attribute float theia;
  attribute float size;
  uniform float pixels;
  uniform float middle;
  varying float vHeat;
  varying float vTheia;
  varying float vAway;
  varying float vRadius;
  void main() {
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    vHeat = heat;
    vTheia = theia;
    // The hottest is thin gas, not melt: mostly the vapour's to draw.
    vRadius = size * (1.0 - 0.6 * smoothstep(6000.0, 9500.0, 1000.0 + 9000.0 * heat * heat));
    vAway = -seen.z - middle;
    gl_Position = projectionMatrix * seen;
    gl_PointSize = max(1.5, 2.0 * vRadius * pixels / -seen.z);
  }`;

export const BALL_FRAGMENT = /* glsl */ `
  varying float vHeat;
  varying float vTheia;
  varying float vAway;
  varying float vRadius;
  void main() {
    vec2 at = gl_PointCoord * 2.0 - 1.0;
    float out2 = dot(at, at);
    if (out2 > 1.0) discard;
    float away = vAway - vRadius * sqrt(1.0 - out2);
    gl_FragDepth = clamp(away / ${(2 * DEPTH).toFixed(1)} + 0.5, 0.0, 1.0);
    // Distance from Earth's middle, heat, and whose it was; the last says there is something here.
    gl_FragColor = vec4(away, vHeat, vTheia, 1.0);
  }`;

export const FLAT_VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() {
    vAt = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

/** Smooth along one line, only among distances close enough to be the same body. */
export const SMOOTH_FRAGMENT = /* glsl */ `
  uniform sampler2D image;
  uniform vec2 along;
  uniform float pixels;
  uniform float middle;
  uniform float radius;
  uniform float share;
  varying vec2 vAt;
  void main() {
    vec4 here = texture2D(image, vAt);
    if (here.a < 0.5) { gl_FragColor = here; return; }
    // About two balls wide on screen, narrower at each pass, so no pass's steps show.
    float wide = clamp(2.2 * share * radius * pixels / (here.r + middle), 1.0, 48.0);
    vec3 sum = here.rgb;
    float weight = 1.0;
    for (int k = 1; k <= 7; k++) {
      float t = float(k) / 7.0;
      float w = exp(-3.0 * t * t);
      for (int side = -1; side <= 1; side += 2) {
        vec4 other = texture2D(image, vAt + along * (t * wide * float(side)));
        // Less from what is nearer: a drop hanging over the surface would pull it up in a square.
        float gap = (other.r - here.r) / ((other.r < here.r ? 1.7 : 2.5) * radius);
        float share = other.a * w * exp(-gap * gap);
        sum += share * other.rgb;
        weight += share;
      }
    }
    gl_FragColor = vec4(sum / weight, 1.0);
  }`;

export const LIT_FRAGMENT = /* glsl */ `
  uniform sampler2D image;
  uniform vec2 texel;
  uniform vec2 slope;
  uniform float middle;
  uniform float far;
  uniform float opacity;
  uniform vec3 light;
  varying vec2 vAt;

  vec3 place(vec2 at, float away) {
    float d = away + middle;
    return vec3((at * 2.0 - 1.0) * slope * d, -d);
  }

  // How something as hot as this glows: dull red, orange, yellow, white.
  vec3 glow(float kelvin) {
    float t = clamp((kelvin - 1400.0) / 8600.0, 0.0, 1.0);
    vec3 c = mix(vec3(0.22, 0.02, 0.005), vec3(0.80, 0.15, 0.02), smoothstep(0.0, 0.24, t));
    c = mix(c, vec3(1.0, 0.45, 0.08), smoothstep(0.20, 0.46, t));
    c = mix(c, vec3(1.0, 0.76, 0.34), smoothstep(0.42, 0.78, t));
    return mix(c, vec3(1.0, 0.95, 0.86), smoothstep(0.75, 1.0, t));
  }

  void main() {
    vec4 here = texture2D(image, vAt);
    if (here.a < 0.5) discard;
    vec3 p = place(vAt, here.r);
    // The surface's slope from whichever neighbour is nearer in distance, so edges stay sharp.
    vec4 l = texture2D(image, vAt - vec2(texel.x, 0.0)), r = texture2D(image, vAt + vec2(texel.x, 0.0));
    vec4 d = texture2D(image, vAt - vec2(0.0, texel.y)), u = texture2D(image, vAt + vec2(0.0, texel.y));
    float gl = l.a < 0.5 ? 1e3 : abs(l.r - here.r), gr = r.a < 0.5 ? 1e3 : abs(r.r - here.r);
    float gd = d.a < 0.5 ? 1e3 : abs(d.r - here.r), gu = u.a < 0.5 ? 1e3 : abs(u.r - here.r);
    vec3 dx = gl < gr ? p - place(vAt - vec2(texel.x, 0.0), l.r) : place(vAt + vec2(texel.x, 0.0), r.r) - p;
    vec3 dy = gd < gu ? p - place(vAt - vec2(0.0, texel.y), d.r) : place(vAt + vec2(0.0, texel.y), u.r) - p;
    vec3 n = normalize(cross(dx, dy));
    float facing = clamp(dot(n, normalize(-p)), 0.0, 1.0);
    float lit = 0.12 + 0.88 * max(0.0, dot(n, light));

    float kelvin = 1000.0 + 9000.0 * here.g * here.g;
    vec3 rock = mix(vec3(0.42, 0.27, 0.19), vec3(0.40, 0.44, 0.52), here.b);
    float shine = smoothstep(1500.0, 3800.0, kelvin);
    vec3 colour = rock * lit * (1.0 - 0.85 * shine) + glow(kelvin) * mix(0.35, 1.0, shine) * mix(0.38 + 0.62 * facing, 0.68 + 0.32 * facing, shine);
    gl_FragColor = vec4(colour, opacity);
    // As the renderer's own logarithmic depth has it, so what is drawn with it hides rightly.
    gl_FragDepth = log2(1.0 + here.r + middle) / log2(far + 1.0);
  }`;

export const VAPOUR_VERTEX = /* glsl */ `
  attribute float heat;
  attribute float size;
  uniform float canvasPixels;
  uniform float opacity;
  uniform float standsFor;
  varying vec3 vColour;
  varying float vDepth;
  void main() {
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * seen;
    float kelvin = 1000.0 + 9000.0 * heat * heat;
    float warm = smoothstep(2000.0, 4000.0, kelvin);
    float hot = smoothstep(2500.0, 8000.0, kelvin);
    gl_PointSize = min(90.0, 2.0 * 0.34 * canvasPixels / -seen.z);
    vColour = mix(vec3(0.8, 0.22, 0.06), vec3(1.0, 0.62, 0.3), hot) * warm * (0.012 + 0.03 * hot) * opacity * standsFor
      * min(1.0, size * size / 0.003);
    vDepth = 1.0 - seen.z;
    // What is cold does not glow: out of the view, and not drawn at all.
    if (warm <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;

export const VAPOUR_FRAGMENT = /* glsl */ `
  uniform float far;
  varying vec3 vColour;
  varying float vDepth;
  ${AS_LIGHT}
  void main() {
    vec2 at = gl_PointCoord * 2.0 - 1.0;
    float soft = max(0.0, 1.0 - dot(at, at));
    gl_FragColor = asLight(vColour * soft * soft);
    gl_FragDepth = log2(vDepth) / log2(far + 1.0);
  }`;
