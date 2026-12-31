/**
 * The close-up's picture, drawn ray by ray in one pass over the whole screen: from each pixel a
 * ray goes out past the black hole, turned as the tables in `rays.ts` say, to the star, the disc
 * of gas or the sky behind. Lengths are in radii of the horizon.
 *
 * A ray is two straight lines, one up to where it passes nearest the hole and one after, turned:
 * right for everything far from the hole. Close in, where the disc's gas is, the ray's own path
 * is looked up instead. The gas goes round at the speed gravity gives it, so the side coming
 * towards us is brighter and bluer; its light loses energy climbing out.
 */

import { CAPTURE } from '../lensing';
import { FINEST, PATH_REACH, PATHS, ROUND, STEPS, TURNS } from './rays';
import { STREAM } from './streamShader';

const float = (value: number): string => {
  const text = value.toPrecision(9);
  return /[.e]/.test(text) ? text : `${text}.0`;
};

export const VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() {
    vAt = position.xy;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const TABLES = /* glsl */ `
  // How far a ray is turned, by its angle from the way to the hole.
  float turnOf(float psi) {
    float least = critical * ${float(FINEST)};
    float at = log(max(psi - critical, least) / least) / log((PI - critical) / least);
    float k = clamp(at, 0.0, 1.0) * ${float(TURNS - 1)};
    float low = floor(k);
    float a = texelFetch(turns, ivec2(int(low), 0), 0).r;
    float b = texelFetch(turns, ivec2(min(int(low) + 1, ${String(TURNS - 1)}), 0), 0).r;
    return mix(a, b, k - low);
  }
  float cube3(float x) { return pow(max(x, 0.0), 1.0 / 3.0); }
  // One over the distance from the hole of the ray aimed at b, an angle round it.
  float pathAt(float b, float round_) {
    float x = b < CAPTURE ? 0.5 - 0.5 * cube3(1.0 - b / CAPTURE)
      : 0.5 + 0.5 * cube3((b - CAPTURE) / (REACH - CAPTURE));
    vec2 at = vec2(clamp(round_ / ${float(ROUND)}, 0.0, 1.0) * ${float(STEPS - 1)},
      clamp(x, 0.0, 1.0) * ${float(PATHS - 1)});
    ivec2 low = ivec2(floor(at));
    ivec2 high = min(low + 1, ivec2(${String(STEPS - 1)}, ${String(PATHS - 1)}));
    vec2 f = at - vec2(low);
    float a = mix(texelFetch(paths, low, 0).r, texelFetch(paths, ivec2(high.x, low.y), 0).r, f.x);
    float c = mix(texelFetch(paths, ivec2(low.x, high.y), 0).r, texelFetch(paths, high, 0).r, f.x);
    return mix(a, c, f.y);
  }
`;

const THINGS = /* glsl */ `
  // The colour of something at a temperature, from 1,000 to 100,000 K.
  vec3 heat(float kelvin) {
    return texture2D(ramp, vec2(clamp((log(kelvin) / log(10.0) - 3.0) / 2.0, 0.0, 1.0), 0.5)).rgb;
  }
  // The gas at a place on the disc: its light, and how much of what is behind it hides. The
  // spin is how far the light came round the hole the way the gas goes; it came this far, and
  // leans this much on the disc.
  vec4 gas(vec3 at, float spin, float far_, float lean) {
    float r = length(at);
    if (r < disc.x || r > disc.y) return vec4(0.0);
    float shift = sqrt(1.0 - 1.5 / r) / (1.0 - spin * sqrt(0.5 / (r * r * r)));
    float warm = pow(disc.x / r, 0.75) * pow(max(1.0 - sqrt(disc.x / r), 0.0), 0.25);
    // Its light in the colours eyes see goes as its heat; the range is squeezed to fit a screen.
    float light = 0.85 * pow(shift * warm / 0.488, 1.25);
    // Thinned past its inner part, or it would hide everything else.
    float thick = mix(0.10, 0.97, 1.0 - smoothstep(5.0, 26.0, r));
    float edge = 1.0 - smoothstep(0.55 * disc.y, disc.y, r);
    vec3 lit = heat(shift * warm * hottest) * max(light, 0.05);
    #ifdef FLOW_DISC
      // Keep the outer disc visible as the zoom passes from the binary to the
      // ray-traced inner disc. Fade the illustrative colours into the heat ramp.
      float bands = streaksAt(at, r, far_, lean);
      float outer = smoothstep(9.0,70.0,r) * smoothstep(60.0,320.0,away);
      vec3 blue = mix(vec3(0.61,0.38,0.26),vec3(0.18,0.34,0.76),smoothstep(3.5,7.5,log(r)));
      vec3 texture_ = blue*(0.14+1.8*bands*bands);
      float glow = (1.0-smoothstep(20.0,220.0,r))*0.8;
      lit = mix(lit,texture_ + vec3(1.0,0.52,0.29)*glow,outer);
      thick = mix(thick,0.86,outer);
      light = max(light,outer);
      lit *= (0.48+1.3*bands) * mix(vec3(0.85,1.1,1.3),vec3(1.2,0.82,1.0),smoothstep(4.0,16.0,r));
    #endif
    return vec4(lit, thick * edge * smoothstep(0.0, 0.15, light + 0.05 * smoothstep(4.0, 6.0, r)));
  }
  // The star from a place, looking one way: its face, or a point of light where it is too small.
  vec4 starSeen(vec3 from, vec3 way, float pixel) {
    vec3 to = star - from;
    float far_ = length(to);
    vec3 at = to / far_;
    if (dot(at, way) <= 0.0) return vec4(0.0);
    float off = length(cross(at, way));
    float wide = min(starRadius / far_, 0.999);
    float glow = 0.55 * exp(-off / (wide * 0.35 + 5.0 * pixel)) * (off > wide ? 1.0 : 0.0);
    if (wide < 1.5 * pixel) {
      float point = exp(-pow(off / (1.6 * pixel), 2.0));
      return vec4(starColour * (1.3 * point + 0.35 * exp(-off / (4.0 * pixel))), point);
    }
    float face = 1.0 - smoothstep(wide - pixel, wide + pixel, off);
    float up = sqrt(max(1.0 - pow(off / wide, 2.0), 0.0));
    vec3 lit = starColour * (0.42 + 0.68 * up);
    return vec4(mix(starColour * glow, lit, face), face);
  }
`;

export const FRAGMENT = /* glsl */ `
  #include <common>
  #define CAPTURE ${float(CAPTURE)}
  #define REACH ${float(PATH_REACH)}
  varying vec2 vAt;
  uniform mat4 unproject;
  uniform mat3 facing;
  uniform vec3 eye;
  uniform float away;
  uniform float critical;
  uniform float pixel;
  uniform bool close_;
  uniform sampler2D turns;
  uniform sampler2D paths;
  uniform sampler2D ramp;
  uniform samplerCube sky;
  uniform vec3 star;
  uniform float starRadius;
  uniform vec3 starColour;
  uniform vec2 disc;
  uniform float hottest;
  ${STREAM}
  ${TABLES}
  ${THINGS}
  void over(inout vec3 seen, vec4 front) { seen = front.rgb * front.a + seen * (1.0 - front.a); }

  void main() {
    vec4 out_ = unproject * vec4(vAt, 0.5, 1.0);
    vec3 way = normalize(facing * (out_.xyz / out_.w));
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

    vec3 seen = vec3(0.0);
    if (!fallen) {
      vec3 sq = textureCube(sky, leaving).rgb;
      seen = sq * sq;
    }
    #ifdef FLOW_DISC
      seen = seen * vec3(0.31,0.33,0.54) + vec3(0.001,0.0018,0.005);
      vec3 systemLight = seen;
      float wide = smoothstep(0.025, 0.23, away / separation);
      if (wide > 0.0) binary(from, way, systemLight);
      if (wide >= 1.0) {
        gl_FragColor = vec4(systemLight,1.0);
        #include <colorspace_fragment>
        return;
      }
    #endif
    bool before = starRadius > 0.0 && dot(star - from, way) < nearest;
    if (starRadius > 0.0 && !fallen && !before) {
      #ifdef FLOW_DISC
        donorSeen(passing, leaving, seen);
      #else
        vec4 seenStar = starSeen(passing, leaving, max(pixel, 0.6 * length(fwidth(leaving))));
        seen = seenStar.rgb + seen * (1.0 - seenStar.a);
      #endif
    }
    if (disc.y > 0.0) {
      // Turning the way the gas goes, about the stage's y, as the light comes back to the eye.
      float spin = -cross(from, way).y / sqrt(1.0 - 1.0 / away);
      if (close_ && b < REACH && c > 0.0) {
        // Where the ray's own plane crosses the disc's: every half turn round the hole.
        float first = mod(atan(-er.y, et.y), PI);
        for (int k = 2; k >= 0; k -= 1) {
          float round_ = first + float(k) * PI;
          float u = pathAt(b, round_);
          if (u > 0.0 && u < 1.0) {
            // Bent light meets the disc more squarely than it left the camera.
            vec3 at = (cos(round_) * er + sin(round_) * et) / u;
            over(seen, gas(at, spin, length(at - from), max(0.3, abs(way.y))));
          }
          #ifdef WIND
            // Halfway between disc crossings the ray is closest in angle to
            // a pole. Composite in path order so the disc hides the far jet.
            float pole = round_ - 0.5*PI;
            if (pole > 0.0) {
              float latitude = cos(pole)*er.y + sin(pole)*et.y;
              if (abs(latitude)>0.88) {
                float inverseR = pathAt(b,pole);
                if (inverseR>0.0) {
                  float across = cross(er,et).y/inverseR;
                  // Looking nearly down the jet, fade the foreground plasma
                  // as it reaches the eye so it cannot wash out the shadow.
                  float fade = smoothstep(0.0,0.36,pole)*smoothstep(0.88,0.98,abs(latitude));
                  seen += fade*jetLight(latitude/inverseR,across,sign(latitude)*er.y,pixel*away);
                }
              }
            }
          #endif
        }
      } else {
        #ifdef WIND
          mat3 frame = turning();
          vec3 jet = jets(from*frame/separation,way*frame,1e5);
          // The disc lies in front of the far jet, behind the near one.
          bool farJet = er.y*et.y < 0.0;
          if (farJet) seen += jet;
        #endif
        float after = -passing.y / leaving.y;
        if (after > 0.0 && !fallen)
          over(seen, gas(passing + leaving * after, spin, nearest + after, leaving.y));
        float first = -from.y / way.y;
        if (first > 0.0 && first <= nearest)
          over(seen, gas(from + way * first, spin, first, way.y));
        #ifdef WIND
          if (!farJet) seen += jet;
        #endif
      }
    }
    if (before) {
      #ifdef FLOW_DISC
        donorSeen(from, way, seen);
      #else
        vec4 seenStar = starSeen(from, way, pixel);
        seen = seenStar.rgb + seen * (1.0 - seenStar.a);
      #endif
    }
    #ifdef FLOW_DISC
      seen = mix(seen,systemLight,wide);
    #endif
    gl_FragColor = vec4(seen, 1.0);
    #include <colorspace_fragment>
  }
`;
