/**
 * A giant black hole drawn ray by ray over the whole view, as the Milky Way's are
 * (`../blackHole/shader.ts`), whose tables of light's ways and whose disc of gas it uses. From
 * each pixel a ray goes out past the hole, turned by it, to its jets, its gas and the stars
 * behind. Lengths are in radii of the horizon.
 */

import { GAS, TABLES } from '../blackHole/shader';

/** The stars behind, which nobody has seen one by one: points of light strewn over the sky, each
 * as wide as a pixel, and a faint glow of all the rest; or, inside its dust, the dust. */
const SKY = /* glsl */ `
  vec3 chance(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx);
  }
  // One star to a square of the sky, on the face of a cube it falls on.
  vec3 strewn(vec3 way, float squares, float wide, float seed) {
    vec3 a = abs(way);
    float face = a.x > a.y && a.x > a.z ? 0.0 : a.y > a.z ? 1.0 : 2.0;
    vec3 on = face == 0.0 ? way.yzx : face == 1.0 ? way.zxy : way.xyz;
    vec2 at = (on.xy / abs(on.z) * 0.5 + 0.5) * squares;
    vec3 here = vec3(floor(at), face + (on.z > 0.0 ? 3.0 : 0.0) + seed);
    vec3 luck = chance(here);
    vec2 off = fract(at) - 0.25 - 0.5 * luck.xy;
    float reach = clamp(0.55 * wide * squares, 0.004, 0.22);
    // Squeezed into less than a pixel, it gives that much less of it light.
    float spread = min(1.0, (pixel * pixel) / (wide * wide));
    float bright = 0.05 + 1.5 * pow(luck.z, 14.0);
    vec3 tint = mix(vec3(1.0, 0.76, 0.52), vec3(0.78, 0.87, 1.0), chance(here + 7.0).x);
    return tint * bright * spread * exp(-dot(off, off) / (reach * reach));
  }
  vec3 behind(vec3 way, float wide) {
    float cloud = 0.5 + 0.25 * (sin(2.3 * way.x + 1.9 * sin(1.7 * way.y + 0.6)) +
      sin(3.1 * way.z - 1.3 * sin(2.9 * way.x)));
    vec3 clear = strewn(way, 26.0, wide, 0.0) * 1.4 + strewn(way, 63.0, wide, 11.0) * 0.7 +
      vec3(0.005, 0.0048, 0.0062) * (0.4 + cloud);
    float fine = texture2D(grain, vec2(0.5 * atan(way.z, way.x) / PI, way.y * 0.5)).r;
    vec3 dust = vec3(0.03, 0.0165, 0.0095) * pow(0.25 + 0.7 * cloud + 0.7 * fine, 2.0);
    return mix(stars * clear, dust + 0.06 * clear, dusty);
  }
`;

const JETS = /* glsl */ `
  // A jet's light along a straight part of a ray: brightest where the ray passes its axis nearest,
  // on one side of the disc.
  vec3 jet(vec3 from, vec3 way, float most, float side, float light) {
    float flat_ = dot(way.xz, way.xz);
    float t = -dot(from.xz, way.xz) / max(flat_, 1e-7);
    if (light <= 0.0 || t < 0.0 || t > most) return vec3(0.0);
    vec3 at = from + way * t;
    float high = at.y * side;
    if (high <= 0.0) return vec3(0.0);
    float off = length(at.xz) / (jetSpread * high + 1.1);
    float knots = 0.6 + 0.8 * texture2D(grain, vec2(0.31 * side, 0.34 * log(high) - blown)).r;
    float ends = smoothstep(4.0, 34.0, high) * (1.0 - smoothstep(0.5, 1.0, high / jetLong));
    // A bright spine in a fainter sheath, fading the farther it goes.
    float across = 0.75 * exp(-6.0 * off * off) + 0.45 * exp(-1.5 * off * off);
    return jetColour * light * knots * ends * across * exp(-2.4 * high / away)
      * min(0.55 / sqrt(max(flat_, 0.02)), 1.6);
  }
  // The bubble a jet has blown at its end: thin, brightest at its rim.
  vec3 bubble(vec3 from, vec3 way, float side, float light) {
    if (bubbles <= 0.0) return vec3(0.0);
    vec3 to = vec3(0.0, side * 0.92 * jetLong, 0.0) - from;
    float t = dot(to, way);
    float off = length(way * t - to) / bubbles;
    if (t < 0.0 || off > 1.3) return vec3(0.0);
    // Ragged: its edge comes and goes, and no two sides are alike.
    vec3 place = (way * t - to) / bubbles;
    float torn = texture2D(grain, vec2(0.16 * atan(place.y, place.x + place.z), 0.3 * off + 0.2 * side)).r;
    off += 0.55 * (torn - 0.5);
    float rim = exp(-pow((off - 0.78) / 0.2, 2.0));
    float inside = 1.0 - smoothstep(0.2, 0.95, off);
    return jetColour * light * (0.15 * rim + 0.09 * inside) * (0.35 + 1.3 * torn);
  }
  vec3 jetsOn(float side, float light, vec3 from, vec3 way, vec3 passing, vec3 leaving,
    float nearest, bool fallen) {
    vec3 seen = jet(from, way, nearest, side, light) + bubble(from, way, side, light);
    return fallen ? seen : seen + jet(passing, leaving, 1e12, side, light);
  }
`;

const GASES = /* glsl */ `
  // Streaks in the gas, carried round faster the nearer in. They would wind up for ever: two sets
  // take turns, each wound up no further than it looks right.
  float streaks(vec3 at) {
    float r = length(at);
    float round_ = atan(at.z, at.x);
    float fast = pow(r / 3.0, -1.5);
    float seen = 0.0;
    for (int k = 0; k < 2; k += 1) {
      float t = fract(turned / WOUND + 0.5 * float(k));
      float angle = (round_ + (t - 0.5) * WOUND * fast + 2.0 * log(r)) / (2.0 * PI);
      // A whole number of times round, so that it meets itself.
      float light = 0.65 * texture2D(grain, vec2(angle, 0.55 * log(r) + 0.37 * float(k))).r
        + 0.35 * texture2D(grain, vec2(3.0 * angle, 1.9 * log(r) + 0.11)).r;
      seen += light * (1.0 - abs(2.0 * t - 1.0));
    }
    return seen;
  }
  // The gas at a place: its light as it is added, and how much it hides.
  vec4 gasLit(vec3 at, float spin, float far_, float lean) {
    vec4 front = gas(at, spin, far_, lean);
    if (front.a <= 0.0) return vec4(0.0);
    float streak = streaks(at);
    return vec4(front.rgb * shine * (0.12 + 3.3 * streak * streak), 1.0) * front.a;
  }
  void gasOver(inout vec3 seen, vec4 front) { seen = front.rgb + seen * (1.0 - front.a); }
  // Where a ray that passes at b crosses the disc, this far round the hole.
  vec4 crossed(float b, float round_, vec3 er, vec3 et, float spin, float lean) {
    float u = pathAt(b, round_);
    if (u <= 0.0 || u >= 1.0) return vec4(0.0);
    return gasLit((cos(round_) * er + sin(round_) * et) / u, spin, away, lean);
  }
  // The disc wherever a ray crosses it, the farthest first.
  void discOver(inout vec3 seen, vec3 er, vec3 et, float b, float ahead, vec3 from, vec3 way,
    vec3 passing, vec3 leaving, float nearest, bool fallen) {
    float spin = -cross(from, way).y / sqrt(1.0 - 1.0 / away);
    if (close_ && b < REACH && ahead > 0.0) {
      // Where the ray's own plane crosses the disc's: every half turn round the hole.
      float first = mod(atan(-er.y, et.y), PI);
      float lean = max(0.3, abs(way.y));
      // Light that has gone half round the hole and more comes as rings thinner than a pixel:
      // each pixel there takes in several rays.
      float across = pixel * away * ahead / float(RAYS);
      bool fine = abs(b - CAPTURE) < 0.5 + across * float(RAYS);
      for (int k = 2; k >= 0; k -= 1) {
        float round_ = first + float(k) * PI;
        if (k == 0 || !fine) {
          gasOver(seen, crossed(b, round_, er, et, spin, lean));
          continue;
        }
        vec4 ring = vec4(0.0);
        for (int j = 0; j < RAYS; j += 1)
          ring += crossed(b + across * (float(j) - 0.5 * float(RAYS - 1)), round_, er, et, spin, lean);
        gasOver(seen, ring / float(RAYS));
      }
      return;
    }
    float after = -passing.y / leaving.y;
    if (after > 0.0 && !fallen)
      gasOver(seen, gasLit(passing + leaving * after, spin, away, leaving.y));
    float first = -from.y / way.y;
    if (first > 0.0 && first <= nearest)
      gasOver(seen, gasLit(from + way * first, spin, first, way.y));
  }
  // Thin, hot gas all round a starved one: brightest where light goes round and round before it
  // gets away, at the edge of the dark middle, and on the side that comes towards us.
  vec3 hazeOf(float b, float spin) {
    float out_ = b - CAPTURE;
    float glow = out_ > 0.0
      ? 0.8 * exp(-out_ / 0.28) + 0.2 * exp(-out_ / 1.9)
      : 0.006 + 0.05 * pow(b / CAPTURE, 6.0);
    float towards = pow(1.0 + 0.42 * spin / max(b, CAPTURE), 2.0);
    return haze * glow * towards * vec3(1.0, 0.6, 0.33);
  }
`;

export const GIANT_FRAGMENT = /* glsl */ `
  #include <common>
  #define WOUND 26.0
  #define RAYS 6
  varying vec2 vAt;
  uniform mat3 rays;
  uniform vec3 eye;
  uniform float away;
  uniform float critical;
  uniform float pixel;
  uniform bool close_;
  uniform sampler2D turns;
  uniform sampler2D paths;
  uniform sampler2D ramp;
  uniform sampler2D grain;
  uniform vec2 disc;
  uniform float hottest;
  uniform float shine;
  uniform float haze;
  uniform float stars;
  uniform float dusty;
  uniform vec2 jetLight;
  uniform float jetLong;
  uniform float jetSpread;
  uniform float bubbles;
  uniform vec3 jetColour;
  uniform vec3 glare;
  uniform vec4 galaxy;
  uniform float turned;
  uniform float blown;
  uniform float cover;
  ${TABLES}
  ${GAS}
  ${SKY}
  ${JETS}
  ${GASES}
  void main() {
    vec3 way = normalize(rays * vec3(vAt, 1.0));
    vec3 er = eye;
    float c = -dot(way, er);
    vec3 side = way + c * er;
    float s = length(side);
    vec3 et = s > 1e-9 ? side / s : vec3(0.0);
    float psi = atan(s, c);
    float b = away * s / sqrt(1.0 - 1.0 / away);
    bool fallen = psi <= critical;
    float turn = fallen ? 0.0 : turnOf(psi);
    vec3 leaving = normalize(cos(turn) * way - sin(turn) * (s * er + c * et));
    vec3 from = er * away;
    float nearest = max(away * c, 0.0);
    vec3 passing = from + way * nearest;

    float wide = max(pixel, 0.7 * length(fwidth(leaving)));
    vec3 seen = fallen ? vec3(0.0) : behind(leaving, wide);
    // The light of all its galaxy's stars together, which telescopes do see.
    if (!fallen) seen += galaxy.rgb / (1.0 + pow(b / galaxy.a, 2.0));
    if (haze > 0.0 && c > 0.0) seen += hazeOf(b, -cross(from, way).y);
    // The disc hides the jet beyond it, and the near one is in front of it.
    float up = er.y < 0.0 ? -1.0 : 1.0;
    vec2 light = up > 0.0 ? jetLight : jetLight.yx;
    seen += jetsOn(-up, light.y, from, way, passing, leaving, nearest, fallen);
    if (disc.y > 0.0) discOver(seen, er, et, b, c, from, way, passing, leaving, nearest, fallen);
    seen += jetsOn(up, light.x, from, way, passing, leaving, nearest, fallen);
    // Far off it is one point of light, as bright as the whole disc.
    float off = psi / pixel;
    seen += glare * (1.6 * exp(-off * off / 9.0) + 0.5 * exp(-off / 8.0) + 0.13 * exp(-off / 38.0));
    gl_FragColor = vec4(seen, 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb = min(gl_FragColor.rgb, 1.0) * cover;
    // As opaque as it is bright, or a wide-colour screen drops its light.
    gl_FragColor.a = max(cover, max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)));
  }
`;

/** The swarm round it: each a soft point of light, or a puff of dust. */
export const SWARM_VERTEX = /* glsl */ `
  attribute float size;
  attribute vec3 tint;
  uniform mat4 onScreen;
  uniform float unit;
  uniform float side;
  uniform float smoke;
  uniform float bright;
  varying vec3 vTint;
  varying float vLight;
  varying vec2 vPatch;
  void main() {
    vec4 at = onScreen * vec4(position, 1.0);
    gl_Position = vec4(at.xy, 0.0, at.w);
    float wide = at.w > 0.0 ? size * unit / at.w : 0.0;
    // A star too small to see is still a point of light, dimmer; one that fills the view has been
    // passed through.
    float least = smoke > 0.5 ? 2.0 : 1.7;
    gl_PointSize = clamp(wide, least, 500.0);
    vTint = tint;
    // No two puffs alike, and those nearest the middle lit by it.
    vPatch = fract(size * vec2(37.0, 91.0));
    if (smoke > 0.5) vTint *= 0.12 + 0.85 * exp(-dot(position, position) / 190.0) * (0.5 + vPatch.x);
    vLight = bright * (1.0 - (smoke > 0.5 ? smoothstep(0.25, 0.7, wide / side)
      : smoothstep(0.02, 0.07, wide / side)));
    if (smoke < 0.5) vLight *= mix(0.45, 1.0, clamp(wide / 4.0, 0.0, 1.0));
    if (vLight <= 0.0 || at.w <= 0.0) gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
  }
`;

export const SWARM_FRAGMENT = /* glsl */ `
  uniform float smoke;
  uniform sampler2D grain;
  varying vec3 vTint;
  varying float vLight;
  varying vec2 vPatch;
  void main() {
    float off = 2.0 * length(gl_PointCoord - 0.5);
    if (off >= 1.0) discard;
    float soft = exp(-4.5 * off * off) * (1.0 - off);
    if (smoke > 0.5) {
      float torn = texture2D(grain, vPatch + gl_PointCoord * vec2(0.42, 0.21)).r;
      soft = smoothstep(0.0, 0.75, (1.0 - off * off) * (0.1 + 1.5 * torn) - 0.16);
    }
    float much = soft * vLight;
    gl_FragColor = vec4(vTint * (smoke > 0.5 ? 0.5 : 1.35), 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb = min(gl_FragColor.rgb, 1.0) * much;
    gl_FragColor.a = much;
  }
`;
