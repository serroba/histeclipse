/**
 * The GPU's half of a body in 3D (#2038): each pixel's ray stepped through each body's light and
 * dust as `closeUp/volume.ts` steps it on the CPU, so the tests that check one check both. Each
 * body keeps its own slot, and only the maps it has are declared, as phones allow 16 in all; they
 * are laid over each other farthest first, each dimmed by the dust of those in front of it.
 */

/** Steps along each ray through each body. */
export const STEPS = 144;

/** Which maps a body has. */
export interface BodyMaps {
  readonly disc: boolean;
  readonly young: boolean;
  readonly round: boolean;
  readonly density: boolean;
}

/** The uniforms of body `index`, named as `volumePass.ts` sets them. */
function bodyUniforms(maps: BodyMaps, index: number): string {
  const n = String(index);
  return `
${maps.density ? `uniform highp sampler3D density${n};` : ''}
${maps.disc ? `uniform sampler2D disc${n};` : ''}
${maps.young ? `uniform sampler2D young${n};` : ''}
${maps.round ? `uniform sampler2D round${n};` : ''}
uniform float strength${n};
uniform vec3 eye${String(index)};
uniform mat3 turn${String(index)};
uniform vec3 box${String(index)};
uniform float focus${String(index)};
uniform float hasGrid${String(index)};
uniform float extent${String(index)};
uniform float hasDisc${String(index)};
uniform vec2 roundReach${String(index)};
uniform float hasRound${String(index)};
uniform float fadeRadius${String(index)};
uniform float edgeLight${String(index)};
uniform vec4 layers${String(index)};
uniform vec3 reddening${String(index)};
`;
}

/** Traces body `index`: its own light, and how much gets through it from behind. */
function bodyTrace(maps: BodyMaps, index: number): string {
  const n = String(index);
  const map = (name: 'disc' | 'young' | 'round') => (maps[name] ? name + n : 'noMap');
  return `
  own[${n}] = vec3(0.0);
  through[${n}] = vec3(1.0);
  if (strength${n} > 0.0) {
    Body body = Body(eye${String(index)}, normalize(turn${String(index)} * vec3(ndc, 1.0)), box${String(index)}, focus${String(index)},
      extent${String(index)}, hasDisc${String(index)}, roundReach${String(index)}, hasRound${String(index)}, layers${String(index)},
      reddening${String(index)},fadeRadius${String(index)},hasGrid${String(index)},edgeLight${String(index)});
    vec3 past = vec3(1.0);
    own[${n}] = strength${n} * trace(body, ${maps.density ? `density${n}` : 'noGrid'}, ${map('disc')}, ${map('young')}, ${map('round')}, past);
    through[${n}] = mix(vec3(1.0), past, strength${n});
  }`;
}

const common = /* glsl */ `
precision highp float;
varying vec2 ndc;
uniform float fade;
uniform int raySteps;
uniform sampler2D noMap;
uniform highp sampler3D noGrid;

struct Body {
  vec3 eye;
  vec3 direction;
  vec3 box;
  float focus;
  float extent;
  float hasDisc;
  vec2 roundReach;
  float hasRound;
  vec4 layers;
  vec3 reddening;
  float fadeRadius;
  float hasGrid;
  float edgeLight;
};

// How much of a layer lies below height z: an exponential of height 'size', or a slab that thick.
float below(float z, float size, float slab) {
  if (slab > 0.5) return clamp(z / size + 0.5, 0.0, 1.0);
  float fall = 0.5 * exp(-abs(z) / size);
  return z < 0.0 ? fall : 1.0 - fall;
}

float layerAt(float z, float size, float slab) {
  if (slab > 0.5) return abs(z) <= 0.5 * size ? 1.0 / size : 0.0;
  return exp(-abs(z) / size) / (2.0 * size);
}

// How much of a layer a piece of ray from height z0 to z1, len long, passes through: exact for
// any slope, so a layer thinner than a step is not missed.
float crossed(float z0, float z1, float len, float size, float slab) {
  float rise = z1 - z0;
  if (abs(rise) < 1e-4 * size) return layerAt(0.5 * (z0 + z1), size, slab) * len;
  return (below(z1, size, slab) - below(z0, size, slab)) / rise * len;
}

vec2 inBox(vec3 box, vec3 eye, vec3 direction) {
  vec3 safe = mix(direction, vec3(1e-9), vec3(lessThan(abs(direction), vec3(1e-9))));
  vec3 a = (-box - eye) / safe;
  vec3 b = (box - eye) / safe;
  vec3 low = min(a, b);
  vec3 high = max(a, b);
  return vec2(max(max(low.x, low.y), max(low.z, 0.0)), min(min(high.x, high.y), high.z));
}

vec4 readMap(sampler2D map, vec2 place, float extent, float level) {
  vec2 uv = (place + extent) / (2.0 * extent);
  float inside = step(0.0, uv.x) * step(0.0, uv.y) * step(uv.x, 1.0) * step(uv.y, 1.0);
  return textureLod(map, uv, level) * inside;
}

vec3 roundLight(sampler2D table, vec3 point, vec2 reach) {
  vec2 uv = sqrt(vec2(length(point.xy), abs(point.z)) / reach);
  if (uv.x >= 1.0 || uv.y >= 1.0) return vec3(0.0);
  return exp(texture2D(table, uv).rgb);
}

vec3 trace(Body body, highp sampler3D density, sampler2D disc, sampler2D young, sampler2D table, inout vec3 through) {
  vec2 span = inBox(body.box, body.eye, body.direction);
  vec3 light = vec3(0.0);
  if (span.y <= span.x) return light;
  float middle = clamp(-dot(body.eye, body.direction), span.x, span.y);
  float from = asinh((span.x - middle) / body.focus);
  float to = asinh((span.y - middle) / body.focus);
  // A little different along each pixel's ray, so steps do not show as bands.
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  // For long, grazing rays low-pass the maps over a fraction of each step.
  // Otherwise a single dark texel can eclipse an entire piece of the arm.
  float footprint = (span.y-span.x) * length(body.direction.xy) / float(raySteps);
  float level = body.layers.w > 0.5 ? 0.0 : clamp(log2(max(1.0, footprint * 7.0)),0.0,2.0);
  float t0 = span.x;
  for (int index = 0; index < ${String(STEPS)}; index++) {
    if (index >= raySteps) break;
    float t1 = index == raySteps - 1 ? span.y
      : middle + body.focus * sinh(from + (to - from) * float(index + 1) / float(raySteps));
    float len = t1 - t0;
    float at = t0 + fract(jitter + 0.618034 * float(index)) * len;
    float z0 = body.eye.z + body.direction.z * t0;
    float z1 = body.eye.z + body.direction.z * t1;
    vec3 emitted = vec3(0.0);
    float depth = 0.0;
    if (body.hasGrid > 0.5 && raySteps <= 48) {
      // Decode the worker's voxel averages in linear light, per kpc.
      vec3 uvw = 0.5 + 0.5 * (body.eye + body.direction * at) / body.box;
      vec4 voxel = texture(density, uvw);
      emitted = 4.0 * voxel.rgb * voxel.rgb * len;
      depth = 32.0 * voxel.a * voxel.a * len;
    } else if (body.hasDisc > 0.5) {
      // Only the Sombrero’s very thin slab needs a plane crossing.
      float onDisc = body.layers.w < 0.5 || abs(z1 - z0) < 1e-3 ? at : clamp(-body.eye.z / body.direction.z, t0, t1);
      vec2 place = body.eye.xy + body.direction.xy * onDisc;
      vec4 old = readMap(disc, place, body.extent,level);
      vec4 fresh = readMap(young, place, body.extent,level);
      float bend = fresh.a;
      emitted += old.rgb * crossed(z0 - 0.5*bend, z1 - 0.5*bend, len, body.layers.x, 0.0)
        + fresh.rgb * crossed(z0 - bend, z1 - bend, len, body.layers.y, 0.0);
      depth = old.a * crossed(z0 - bend, z1 - bend, len, body.layers.z, body.layers.w);
    }
    if (body.hasRound > 0.5) emitted += roundLight(table, body.eye + body.direction * at, body.roundReach) * len;
    if (body.fadeRadius > 0.0) {
      emitted *= 1.0-smoothstep(body.fadeRadius-3.0,body.fadeRadius,length(body.eye+body.direction*at));
    }
    vec3 tau = depth * body.reddening;
    // Light given off through the piece, each bit dimmed by the dust after it in the piece.
    vec3 escape = mix(1.0 - 0.5 * tau, (1.0 - exp(-tau)) / max(tau, vec3(1e-6)), step(vec3(1e-6), tau));
    light += through * emitted * escape;
    through *= exp(-tau);
    t0 = t1;
  }
  // Keep detail in the core as longer paths through a disc increase its surface brightness.
  light *= mix(body.edgeLight, 1.0, smoothstep(0.0, 0.74, abs(body.direction.z)));
  return light;
}

// Picture units, as they are up to 0.8 and softly to 1 above it, encoded as the canvas's sRGB.
vec3 encode(vec3 value) {
  vec3 soft = mix(value, 0.8 + 0.2 * (1.0 - exp(-(value - 0.8) / 0.2)), step(0.8, value));
  vec3 v = clamp(soft, 0.0, 1.0);
  return mix(12.92 * v, 1.055 * pow(v, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, v));
}
`;

export const vertexShader = /* glsl */ `
varying vec2 ndc;
void main() {
  ndc = position.xy;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** The fragment shader for `bodies`, each with the maps it has. */
export function fragmentShader(bodies: readonly BodyMaps[]): string {
  const count = String(bodies.length);
  return `${bodies.map(bodyUniforms).join('')}
${common}
uniform int order[${count}];
void main() {
  vec3 own[${count}];
  vec3 through[${count}];
  ${bodies.map(bodyTrace).join('')}
  vec3 light = vec3(0.0);
  for (int place = 0; place < ${count}; place++) {
    int body = order[place];
    light = own[body] + through[body] * light;
  }
  vec3 shown = encode(light) * fade;
  gl_FragColor = vec4(shown, max(shown.r, max(shown.g, shown.b)));
}
`;
}

/** Draws the volume's picture over the frame, its light added. */
export const compositeShader = /* glsl */ `
uniform sampler2D image;
varying vec2 ndc;
void main() {
  gl_FragColor = texture2D(image, ndc * 0.5 + 0.5);
}
`;
