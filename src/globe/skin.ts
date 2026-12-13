/**
 * Skins to zoom into, as games texture terrain (#1573, #1577): photographed material sets,
 * built by the pipeline into a detail texture (shading about mid-grey, by channel) and a normals
 * texture (two sets' x and y, in red-green and blue-alpha), drawn on a shell over the ground.
 * Here what each skin shares: the textures fetched once and tiled, a texture seen from three
 * sides (triplanar, so neither the poles nor the date line show a seam), its normals blended
 * onto the sphere's, how far each scale shows, and a low sun to light the relief.
 */

import {
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  TextureLoader,
  type Texture,
} from 'three';

/** A skin shell's radius, Earth radii: about 3 km up, clear of the ground's flattest facets. */
export const SKIN_RADIUS = 1.0005;
/** The ice skin's textures (snow and bare ice), as `histeclipse-pipeline ice-skin` writes them. */
export const ICE_SKIN_FILES = ['ice-skin-detail.webp', 'ice-skin-normals.webp'] as const;
/**
 * The lava skin's textures (#1577), as `histeclipse-pipeline lava-skin` writes them: the flood
 * lavas' and, its basalt, the cooling Earth's (#1730).
 */
export const LAVA_SKIN_FILES = ['lava-skin-detail.webp', 'lava-skin-normals.webp'] as const;

/** Load a skin's two textures once, as data, tiling; `ready` runs when both are in. */
export function loadSkin(
  urls: readonly [detail: string, normals: string],
  ready: () => void,
): [Texture, Texture] {
  let waiting = urls.length;
  const loader = new TextureLoader();
  const load = (url: string): Texture => {
    const texture = loader.load(url, () => {
      waiting -= 1;
      if (waiting === 0) ready();
    });
    texture.colorSpace = NoColorSpace;
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.anisotropy = 4;
    return texture;
  };
  return [load(urls[0]), load(urls[1])];
}

/**
 * GLSL: `skinSides(map, p, w)`, a texture seen from three sides, each weighted by how squarely it
 * faces the point; `skinWeights(n)`, those weights; `skinNormal(normals, p, n, w, second)`, the
 * normal maps from three sides blended onto the sphere's normal n (Golus's whiteout blend), the
 * first set's (red-green) or, by `second`, the second's (blue-alpha); `skinSun(n)`, a low sun
 * from the north-west at each point, as the vignettes are lit.
 */
export const SKIN_GLSL = /* glsl */ `
  vec3 skinWeights(vec3 n) {
    vec3 w = pow(abs(n), vec3(4.0));
    return w / (w.x + w.y + w.z);
  }

  vec4 skinSides(sampler2D map, vec3 p, vec3 w) {
    return texture2D(map, p.zy) * w.x + texture2D(map, p.xz) * w.y + texture2D(map, p.xy) * w.z;
  }

  vec3 skinNormal(sampler2D normals, vec3 p, vec3 n, vec3 w, float second) {
    vec4 x = texture2D(normals, p.zy);
    vec4 y = texture2D(normals, p.xz);
    vec4 z = texture2D(normals, p.xy);
    vec2 tx = mix(x.rg, x.ba, second) * 2.0 - 1.0;
    vec2 ty = mix(y.rg, y.ba, second) * 2.0 - 1.0;
    vec2 tz = mix(z.rg, z.ba, second) * 2.0 - 1.0;
    vec3 nx = vec3(tx + n.zy, abs(n.x));
    vec3 ny = vec3(ty + n.xz, abs(n.y));
    vec3 nz = vec3(tz + n.xy, abs(n.z));
    return normalize(nx.zyx * w.x + ny.xzy * w.y + nz.xyz * w.z);
  }

  vec3 skinSun(vec3 n) {
    vec3 east = normalize(cross(vec3(0.0, 1.0, 0.0), n) + vec3(1e-5, 0.0, 0.0));
    vec3 north = cross(n, east);
    return normalize(0.35 * n - 0.75 * east + 0.55 * north);
  }
`;

/**
 * GLSL: `lobes(p, footprint)`, smooth value noise in 3D summed over seven octaves, about ±0.5,
 * each octave fading out once finer than a few pixels (`footprint`, a pixel's size in p, from
 * `fwidth`): soft, patchy edges for ice that grows and melts (#1582), never a hard line.
 */
export const SKIN_NOISE = /* glsl */ `
  float skinHash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float skinValue(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(skinHash(i), skinHash(i + vec3(1, 0, 0)), f.x), mix(skinHash(i + vec3(0, 1, 0)), skinHash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(skinHash(i + vec3(0, 0, 1)), skinHash(i + vec3(1, 0, 1)), f.x), mix(skinHash(i + vec3(0, 1, 1)), skinHash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  // Each octave fades out once it is finer than a few pixels (\`footprint\`, a pixel in p), so
  // the edge never sparkles.
  float lobes(vec3 p, float footprint) {
    float sum = 0.0;
    float size = 0.5;
    for (int octave = 0; octave < 7; octave++) {
      sum += size * (skinValue(p) - 0.5) * (1.0 - smoothstep(0.15, 0.4, footprint));
      p *= 2.7;
      footprint *= 2.7;
      size *= 0.5;
    }
    return sum;
  }
`;
