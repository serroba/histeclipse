/** Shared Schwarzschild light paths for the stellar remnant and the Galaxy close-up.
 * Distances are in horizon radii. The orbit equation for u = 1/r is
 * d²u/dφ² = −u + 1.5 u². Sample each path more finely near the capture limit. */
/** The impact parameter, in r_s, inside which light falls in: √27 / 2. */
export const CAPTURE = Math.sqrt(27) / 2;

/** Rays, and steps round the hole, in the table of paths; and how far round it goes, radians. */
export const PATHS = 192;
export const STEPS = 256;
export const ROUND = 3 * Math.PI;
/** The table of paths holds rays that would pass this near; past it light runs nearly straight. */
export const PATH_REACH = 60;

/** How near ray `index` of the table of paths would pass, crowded about the ones that wind. */
export function pathAim(index: number): number {
  const x = (2 * index) / (PATHS - 1) - 1;
  return x < 0 ? CAPTURE * (1 + x ** 3) : CAPTURE + (PATH_REACH - CAPTURE) * x ** 3;
}

/**
 * One over the distance from the hole, along each ray from `r0` at each angle round it from the
 * camera's side: below 0 once the ray has gone for good, 2 once it has fallen in.
 */
export function pathTable(r0: number): Float32Array {
  const table = new Float32Array(PATHS * STEPS);
  const h = ROUND / (STEPS - 1);
  const slope = (u: number) => -u + 1.5 * u * u;
  for (let ray = 0; ray < PATHS; ray += 1) {
    const b = Math.max(pathAim(ray), 1e-6);
    let u = 1 / r0;
    let w = Math.sqrt(Math.max(0, 1 / (b * b) - u * u * (1 - u)));
    for (let step = 0; step < STEPS; step += 1) {
      table[ray * STEPS + step] = u;
      if (u >= 1) {
        table.fill(2, ray * STEPS + step + 1, (ray + 1) * STEPS);
        break;
      }
      // Gone for good: straight on down, so where it went can be read between two steps.
      if (u <= 0) {
        u += h * w;
        continue;
      }
      // Two halves of Runge–Kutta a step: the rays that fall in steepen fast.
      for (let half = 0; half < 2 && u > 0 && u < 1; half += 1) {
        const d = h / 2;
        const [k1u, k1w] = [w, slope(u)];
        const [k2u, k2w] = [w + (d / 2) * k1w, slope(u + (d / 2) * k1u)];
        const [k3u, k3w] = [w + (d / 2) * k2w, slope(u + (d / 2) * k2u)];
        const [k4u, k4w] = [w + d * k3w, slope(u + d * k3u)];
        u += (d / 6) * (k1u + 2 * k2u + 2 * k3u + k4u);
        w += (d / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
      }
      u = Math.min(2, u);
    }
  }
  return table;
}

const float = (value: number): string => value.toFixed(9);

/** Read the table in a fragment shader with a sampler2D called paths. */
export const pathLookup = /* glsl */ `
  #define CAPTURE ${float(CAPTURE)}
  #define REACH ${float(PATH_REACH)}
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
