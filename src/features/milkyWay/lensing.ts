/**
 * Light bent by the black hole: what is seen near it, worked out ray by ray (Schwarzschild, no
 * spin). Each ray from the camera is followed on its way out past the black hole, its path the
 * orbit equation of light about a mass, d²u/dφ² = −u + 3/2 r_s u² (u = 1/r, φ the angle round the
 * hole, r_s its horizon's radius), stepped with Runge–Kutta, finer near the hole, until it leaves
 * (u = 0) or falls in (r ≤ r_s). The way it leaves is looked up in a picture of the
 * sky all round the black hole, taken from where it is (a cube map): the stars and orbits behind
 * it are seen bent into arcs and rings, and every ray that passes within √27/2 r_s of it falls in,
 * the black shadow. Light from hot gas just outside, which the Event Horizon Telescope sees as its
 * ring, is drawn as a glow brightest at the shadow's edge.
 *
 * A ray's bending hangs only on how far the camera is from the black hole and how near the ray
 * passes it (its impact parameter), so the rays are followed here, once for each distance the
 * camera stands at, a table of 2,048 of each (going in towards the hole, and going out), and the
 * shader looks each pixel's ray up in it.
 */

import {
  BackSide,
  type Camera,
  DataTexture,
  FloatType,
  type Matrix4,
  NearestFilter,
  RedFormat,
  ShaderMaterial,
  type Texture,
  Vector3,
} from 'three';

/** Angle steps along a ray's path, radians: long far out, where it runs nearly straight, short
 * near the photon sphere (u = 2/3); and the most steps, after which it is held fallen in (it has
 * wound round so often near the photon sphere that no light of it is left to see). */
const FAR_STEP = 0.08;
const NEAR_STEP = 0.02;
const MOST = 700;

/** The step at `u`. */
const stepAt = (u: number): number => {
  const t = Math.min(1, Math.max(0, u / 0.4));
  return FAR_STEP + (NEAR_STEP - FAR_STEP) * t * t * (3 - 2 * t);
};

/** The impact parameter, in r_s, inside which light falls in: √27 / 2. */
export const CAPTURE = Math.sqrt(27) / 2;

/**
 * Follow a ray from `r0` (in r_s) from the black hole, leaving at angle `psi` from the way to it,
 * out to where it leaves for good: the angle round the black hole, from the camera's side, it
 * leaves at, or null if it falls in. Straight lines sweep π − psi.
 */
export function bend(r0: number, psi: number): number | null {
  // The impact parameter, as a camera at rest there measures the angle.
  const b = (r0 * Math.sin(psi)) / Math.sqrt(1 - 1 / r0);
  const u0 = 1 / r0;
  const radial = 1 / (b * b) - u0 * u0 * (1 - u0);
  let u = u0;
  let w = (Math.cos(psi) > 0 ? 1 : -1) * Math.sqrt(Math.max(0, radial));
  const slope = (uu: number) => -uu + 1.5 * uu * uu;
  let swept = 0;
  for (let k = 0; k < MOST; k += 1) {
    const h = stepAt(u);
    // Heading out so steeply it would be gone within the step: gone, nearly straight.
    if (w < 0 && u + h * w <= 0) return swept + Math.atan2(u, -w);
    const [k1u, k1w] = [w, slope(u)];
    const [k2u, k2w] = [w + (h / 2) * k1w, slope(u + (h / 2) * k1u)];
    const [k3u, k3w] = [w + (h / 2) * k2w, slope(u + (h / 2) * k2u)];
    const [k4u, k4w] = [w + h * k3w, slope(u + h * k3u)];
    const nextU = u + (h / 6) * (k1u + 2 * k2u + 2 * k3u + k4u);
    const nextW = w + (h / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
    if (nextU >= 1) return null;
    if (nextU <= 0) return swept + (h * u) / (u - nextU);
    swept += h;
    u = nextU;
    w = nextW;
  }
  return null;
}

/** Rays in the table, each way. */
const SIZE = 2048;

/**
 * The table of rays from `r0` (in r_s): for impact parameters from 0 to `top`, evenly, the angle
 * each leaves at (−1 for falling in); the first row going in towards the hole, the second out.
 */
export function sweepTable(r0: number, top: number): Float32Array {
  const table = new Float32Array(SIZE * 2);
  const most = r0 / Math.sqrt(1 - 1 / r0);
  for (let k = 0; k < SIZE; k += 1) {
    const b = (top * k) / (SIZE - 1);
    // The angle from the way to the hole that gives `b`, going in; going out, its supplement.
    const psi = Math.asin(Math.min(1, b / most));
    table[k] = bend(r0, psi) ?? -1;
    table[SIZE + k] = bend(r0, Math.PI - psi) ?? -1;
  }
  return table;
}

/** The largest impact parameter worth a table from `r0`: as far as the sphere reaches, or as far
 * as any ray from there can pass. */
export const tableTop = (r0: number, reach: number): number =>
  Math.min(reach, r0 / Math.sqrt(1 - 1 / r0));

// The numbers the shader is written with, as GLSL writes them.
const GLSL_SIZE = SIZE.toFixed(1);
const GLSL_LAST = (SIZE - 1).toFixed(1);
const GLSL_CAPTURE = CAPTURE.toFixed(6);

// Worked in the camera's space, not the scene's: the black hole is some 4 × 10¹³ Earth radii
// from the scene's middle, where single precision cannot tell apart places 170 AU apart; its
// place from the camera is worked out in double precision, before each frame (`placeLens`).
const VERTEX = /* glsl */ `
  varying vec3 vView;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vView = view.xyz;
    gl_Position = projectionMatrix * view;
    #include <logdepthbuf_vertex>
  }
`;

const FRAGMENT = /* glsl */ `
  uniform samplerCube sky;
  uniform sampler2D table;
  uniform float top;
  uniform vec3 hole;
  uniform float horizon;
  uniform float reach;
  varying vec3 vView;
  #include <common>
  #include <logdepthbuf_pars_fragment>

  float swept(float k, float row) {
    return texture2D(table, vec2((k + 0.5) / ${GLSL_SIZE}, row)).r;
  }

  void main() {
    #include <logdepthbuf_fragment>
    vec3 ray = normalize(vView);
    vec3 out_ = -hole / horizon;
    float r0 = max(length(out_), 1.05);
    vec3 er = normalize(out_);
    float c = dot(ray, -er);
    vec3 side = ray - dot(ray, er) * er;
    float s = length(side);
    vec3 et = s > 1e-6 ? side / s : vec3(0.0);
    float b = r0 * s / sqrt(1.0 - 1.0 / r0);
    // Faded out at the edge of the sphere it is drawn on, where the light is barely bent.
    float alpha = 1.0 - smoothstep(0.7 * reach, reach, b);
    if (alpha <= 0.0) discard;
    // The ray looked up in the table, between its two nearest; at the shadow's edge, the nearer.
    float at = clamp(b / top, 0.0, 1.0) * ${GLSL_LAST};
    float row = c > 0.0 ? 0.25 : 0.75;
    float k = floor(at);
    float f = at - k;
    float s0 = swept(k, row);
    float s1 = swept(min(k + 1.0, ${GLSL_LAST}), row);
    float sweep = (s0 < 0.0 || s1 < 0.0) ? (f < 0.5 ? s0 : s1) : mix(s0, s1, f);
    // The glow of hot gas round the shadow, brightest at its edge: as the telescope's ring.
    float edge = b - ${GLSL_CAPTURE};
    float glow = edge < 0.0
      ? exp(-pow(edge / 0.12, 2.0))
      : exp(-pow(edge / 0.35, 2.0)) + 0.35 * exp(-edge * 1.2);
    vec3 light = vec3(1.0, 0.62, 0.28) * glow * 0.9;
    vec3 seen = vec3(0.0);
    // The way out, back from the camera's space to the scene's, where the sky was taken.
    vec3 leaving = (vec4(cos(sweep) * er + sin(sweep) * et, 0.0) * viewMatrix).xyz;
    if (sweep >= 0.0) seen = textureCube(sky, leaving).rgb;
    gl_FragColor = vec4(seen + light, alpha);
  }
`;

/**
 * The material that draws the bent light on a sphere round the black hole, `reach` r_s in
 * radius: drawn on its far side, so from outside or in it covers what the black hole bends.
 */
export function lensMaterial(sky: Texture, reach: number): ShaderMaterial {
  const table = new DataTexture(new Float32Array(SIZE * 2), SIZE, 2, RedFormat, FloatType);
  table.magFilter = NearestFilter;
  table.minFilter = NearestFilter;
  return new ShaderMaterial({
    uniforms: {
      sky: { value: sky },
      table: { value: table },
      top: { value: 1 },
      hole: { value: new Vector3() },
      horizon: { value: 1 },
      reach: { value: reach },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: BackSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
}

/**
 * Tell the material where the black hole is from `camera`, as the frame is drawn, `matrix`
 * carrying AU at it to the scene; and its horizon's radius there. The table of rays is followed
 * again when the camera's distance has changed by more than 1%.
 */
export function placeLens(
  material: ShaderMaterial,
  matrix: Matrix4,
  horizonAu: number,
  camera: Camera,
): void {
  const uniforms = material.uniforms;
  const hole = uniforms['hole']?.value as Vector3 | undefined;
  if (hole === undefined) return;
  hole.setFromMatrixPosition(matrix).applyMatrix4(camera.matrixWorldInverse);
  const au = new Vector3().setFromMatrixColumn(matrix, 0).length();
  const horizon = horizonAu * au;
  const r0 = Math.max(hole.length() / horizon, 1.05);
  const reach = uniforms['reach']?.value as number;
  const tableOf = uniforms['table']?.value as DataTexture;
  const top = uniforms['top'];
  if (top === undefined) return;
  (uniforms['horizon'] ?? { value: 0 }).value = horizon;
  const r0Then = tableOf.userData['r0'] as number | undefined;
  if (r0Then !== undefined && Math.abs(r0Then - r0) < 0.01 * r0) return;
  tableOf.image.data = sweepTable(r0, tableTop(r0, reach));
  tableOf.userData['r0'] = r0;
  tableOf.needsUpdate = true;
  top.value = tableTop(r0, reach);
}
