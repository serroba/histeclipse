/**
 * The sky all round a black hole, for its light to bend: the Milky Way as the Galaxy's model
 * (`astro/galaxyModel.ts`) looks from the black hole's own place in it, its points gathered into
 * a soft glow, with single stars strewn where the model has most. The glow is modelled; the
 * single stars are not real ones. Drawn once into a cube, its light kept as a square root, so
 * the faint glow does not break into bands.
 */

import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CubeCamera,
  DataTexture,
  FloatType,
  LinearFilter,
  Matrix4,
  Mesh,
  Points,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  WebGLCubeRenderTarget,
  type WebGLRenderer,
} from 'three';

import { galaxyModel } from '../../../astro/galaxyModel';
import { heatColor } from '../../../sky/starColor';
import type { HoleSpace } from './space';

/** The glow's grid, round the sky and from pole to pole. */
const ROUND = 256;
const DOWN = 128;
/** Points nearer than this, kpc, count as this near: one must not outshine the rest. */
const NEAR = 1.2;
/** How far the glow is smoothed at each pass, cells: some 3°. */
const BLUR = 2;
/** One of the model's points in this many is shown as a star; and stars strewn evenly. */
const ONE_IN = 37;
const EVENLY = 2600;

/** Numbers in (0, 1), the same each time: the sky must not change between visits. */
function numbers(): () => number {
  let state = 7919;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

/** Each cell the mean of those within `reach` of it round its row, which closes on itself. */
function acrossRow(from: Float32Array, to: Float32Array, row: number, reach: number): void {
  const at = (col: number) => from[row * ROUND + ((col + 2 * ROUND) % ROUND)] ?? 0;
  let total = 0;
  for (let k = -reach; k <= reach; k += 1) total += at(k);
  for (let col = 0; col < ROUND; col += 1) {
    to[row * ROUND + col] = total / (2 * reach + 1);
    total += at(col + reach + 1) - at(col - reach);
  }
}

/** The same from pole to pole, going on past a pole down the sky's other side. */
function downColumns(from: Float32Array, to: Float32Array, reach: number): void {
  for (let row = 0; row < DOWN; row += 1) {
    for (let col = 0; col < ROUND; col += 1) {
      let total = 0;
      for (let k = -reach; k <= reach; k += 1) {
        const y = row + k;
        const over = y < 0 || y >= DOWN;
        const line = y < 0 ? -1 - y : y >= DOWN ? 2 * DOWN - 1 - y : y;
        total += from[line * ROUND + ((col + (over ? ROUND / 2 : 0)) % ROUND)] ?? 0;
      }
      to[row * ROUND + col] = total / (2 * reach + 1);
    }
  }
}

/** Smooth the grid three times over, by about the same angle everywhere on the sky. */
function smooth(grid: Float32Array): Float32Array {
  let light = grid;
  for (let pass = 0; pass < 3; pass += 1) {
    const flat = new Float32Array(light.length);
    for (let row = 0; row < DOWN; row += 1) {
      const wide = BLUR / Math.sin(((row + 0.5) / DOWN) * Math.PI);
      acrossRow(light, flat, row, Math.min(ROUND / 2 - 1, Math.round(wide)));
    }
    light = new Float32Array(light.length);
    downColumns(flat, light, BLUR);
  }
  return light;
}

/** The model's points seen from `place`, kpc: their glow over the sky, and those shown as stars. */
export function skyFrom(place: readonly [number, number, number]): {
  readonly glow: Float32Array;
  readonly stars: Float32Array;
} {
  const next = numbers();
  const glow = new Float32Array(ROUND * DOWN);
  const stars: number[] = [];
  galaxyModel().points.forEach(({ radius, azimuth, height }, index) => {
    const x = radius * Math.sin(azimuth) - place[0];
    const y = radius * Math.cos(azimuth) - place[1];
    const z = height - place[2];
    const far = Math.hypot(x, y, z);
    if (far === 0) return;
    const col = Math.floor(((Math.atan2(y, x) / (2 * Math.PI) + 1) % 1) * ROUND);
    const down = Math.acos(z / far) / Math.PI;
    const row = Math.min(DOWN - 1, Math.floor(down * DOWN));
    // Cells shrink towards the poles.
    const cell = Math.sin(((row + 0.5) / DOWN) * Math.PI);
    glow[row * ROUND + col] = (glow[row * ROUND + col] ?? 0) + 1 / (far * far + NEAR * NEAR) / cell;
    if (index % ONE_IN === 0) stars.push(x / far, y / far, z / far);
  });
  for (let k = 0; k < EVENLY; k += 1) {
    const z = 2 * next() - 1;
    const turn = 2 * Math.PI * next();
    const flat = Math.sqrt(1 - z * z);
    stars.push(flat * Math.cos(turn), flat * Math.sin(turn), z);
  }
  const soft = smooth(glow);
  const bright = [...soft].sort((a, b) => a - b)[Math.floor(soft.length * 0.985)] ?? 1;
  return { glow: soft.map((light) => light / bright), stars: Float32Array.from(stars) };
}

function glowMesh(glow: Float32Array): Mesh {
  const map = new DataTexture(
    Float32Array.from({ length: glow.length * 4 }, (_, k) =>
      k % 4 === 3 ? 1 : (glow[k >> 2] ?? 0),
    ),
    ROUND,
    DOWN,
  );
  map.type = FloatType;
  map.wrapS = RepeatWrapping;
  map.needsUpdate = true;
  return new Mesh(
    new SphereGeometry(10, 32, 16),
    new ShaderMaterial({
      side: BackSide,
      depthTest: false,
      uniforms: { map: { value: map } },
      vertexShader: /* glsl */ `
        varying vec3 way;
        void main() {
          way = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      // Smoothed here: not every phone smooths a texture of floats itself.
      fragmentShader: /* glsl */ `
        varying vec3 way;
        uniform sampler2D map;
        float cell(ivec2 at) {
          return texelFetch(map, ivec2((at.x + ${String(ROUND)}) % ${String(ROUND)}, clamp(at.y, 0, ${String(DOWN - 1)})), 0).r;
        }
        void main() {
          vec3 at = normalize(way);
          vec2 uv = vec2(fract(atan(at.y, at.x) / 6.283185307 + 1.0) * ${ROUND.toFixed(1)}, acos(clamp(at.z, -1.0, 1.0)) / 3.141592654 * ${DOWN.toFixed(1)}) - 0.5;
          ivec2 low = ivec2(floor(uv));
          vec2 f = fract(uv);
          float light = mix(mix(cell(low), cell(low + ivec2(1, 0)), f.x), mix(cell(low + ivec2(0, 1)), cell(low + ivec2(1, 1)), f.x), f.y);
          light = 0.13 * light / (1.0 + 0.45 * light);
          vec3 colour = mix(vec3(0.55, 0.66, 1.0), vec3(1.0, 0.86, 0.68), smoothstep(0.01, 0.12, light));
          gl_FragColor = vec4(sqrt(colour * light), 1.0);
        }`,
    }),
  );
}

function starPoints(ways: Float32Array): Points {
  const next = numbers();
  const count = ways.length / 3;
  const colours = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  for (let k = 0; k < count; k += 1) {
    // Few bright, many faint, as stars are.
    const light = Math.min(1, 0.09 / next() ** 0.62);
    const colour = heatColor(3200 + 9000 * next() ** 2);
    for (let j = 0; j < 3; j += 1) colours[k * 3 + j] = Math.sqrt((colour[j] ?? 1) * light);
    sizes[k] = 1.6 + 2.2 * light;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(ways, 3));
  geometry.setAttribute('colour', new BufferAttribute(colours, 3));
  geometry.setAttribute('size', new BufferAttribute(sizes, 1));
  const points = new Points(
    geometry,
    new ShaderMaterial({
      depthTest: false,
      transparent: true,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 colour;
        attribute float size;
        varying vec3 tint;
        void main() {
          tint = colour;
          gl_PointSize = size;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position * 5.0, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 tint;
        void main() {
          float out_ = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(tint * (1.0 - smoothstep(0.4, 1.0, out_)), 1.0);
        }`,
    }),
  );
  points.frustumCulled = false;
  return points;
}

/** The sky round `space`'s black hole, `side` pixels a face; dispose of it when done. */
export function skyRound(
  renderer: WebGLRenderer,
  space: HoleSpace,
  side: number,
): WebGLCubeRenderTarget {
  const { glow, stars } = skyFrom(space.inGalaxy);
  const scene = new Scene();
  const things = [glowMesh(glow), starPoints(stars)];
  const [x, y, z] = space.galaxyAxes;
  for (const thing of things) {
    thing.matrixAutoUpdate = false;
    thing.matrix = new Matrix4().makeBasis(new Vector3(...x), new Vector3(...y), new Vector3(...z));
    scene.add(thing);
  }
  const target = new WebGLCubeRenderTarget(side, {
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
  });
  new CubeCamera(0.1, 20, target).update(renderer, scene);
  for (const thing of things) {
    thing.geometry.dispose();
    const material = thing.material as ShaderMaterial;
    (material.uniforms['map']?.value as DataTexture | undefined)?.dispose();
    material.dispose();
  }
  return target;
}
