/** Draws a giant black hole's model over the globe's frame (`giantShader.ts`), and what goes round
 * it, as a picture in space is (`../heart/nestPass.ts`). */

import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  Camera,
  CustomBlending,
  DataTexture,
  LinearFilter,
  Matrix3,
  Matrix4,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  Points,
  RedFormat,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
} from 'three';
import { seeded } from '../../../astro/galaxyModel';
import type { LayerHost } from '../../../globe/layerHost';
import { criticalAngle, PATHS, STEPS, TURNS } from '../blackHole/rays';
import { VERTEX } from '../blackHole/shader';
import { CLOSE, heatRamp, table, tables } from '../blackHole/tables';
import { type Giant, horizonRadius, hottestKelvin, INNER_EDGE, shown } from './giants';
import { GIANT_FRAGMENT, SWARM_FRAGMENT, SWARM_VERTEX } from './giantShader';
import type { GiantSight } from './giantSight';
import { swarm } from './swarm';

/** Its own light over what is behind it, and the canvas opaque only as far as it is bright. */
const OVER = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: CustomBlending,
  blendEquation: AddEquation,
  blendSrc: OneFactor,
  blendDst: OneMinusSrcAlphaFactor,
  blendSrcAlpha: OneFactor,
  blendDstAlpha: OneMinusSrcAlphaFactor,
} as const;

/** The disc is drawn out to here, in radii of the horizon: how far it goes is not known. */
const OUTER_EDGE = 95;
/** What the hottest gas of `gas` in the shader shines at, as a share of its `hottest`. */
const HOTTEST_SEEN = 0.488;

const GRAIN = 128;
/** Cloudiness that meets itself at every edge, drawn out round the hole. */
export function grain(size = GRAIN): Uint8Array {
  const random = seeded(618);
  let pixels = new Float32Array(size * size);
  const layers = [
    { across: 8, up: 16, much: 0.5 },
    { across: 16, up: 32, much: 0.3 },
    { across: 32, up: 64, much: 0.2 },
  ];
  const ease = (t: number) => t * t * (3 - 2 * t);
  for (const { across, up, much } of layers) {
    const knots = Float32Array.from({ length: across * up }, random);
    const knot = (x: number, y: number) => knots[(y % up) * across + (x % across)] ?? 0;
    pixels = pixels.map((was, k) => {
      const [x, y] = [((k % size) / size) * across, (Math.floor(k / size) / size) * up];
      const [left, low] = [Math.floor(x), Math.floor(y)];
      const [fx, fy] = [ease(x - left), ease(y - low)];
      const under = knot(left, low) * (1 - fx) + knot(left + 1, low) * fx;
      const over = knot(left, low + 1) * (1 - fx) + knot(left + 1, low + 1) * fx;
      return was + much * (under * (1 - fy) + over * fy);
    });
  }
  return Uint8Array.from(pixels, (value) => Math.round(255 * value));
}

function grainTexture(): DataTexture {
  const texture = new DataTexture(grain(), GRAIN, GRAIN, RedFormat);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** The light of its galaxy's stars, and how far out it falls to half, in radii of the horizon. */
function galaxyLight({ galaxy }: Giant, wide: number, horizon: number): Vector4 {
  if (galaxy === null) return new Vector4(0, 0, 0, 1);
  const much = galaxy.bright * (1 - shown(wide, galaxy.gone));
  const [red, green, blue] = galaxy.colour;
  return new Vector4(red * much, green * much, blue * much, galaxy.half / horizon);
}

function holeMaterial({ disc, haze, jets }: Giant, cloudy: DataTexture) {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: GIANT_FRAGMENT,
    uniforms: {
      rays: { value: new Matrix3() },
      eye: { value: new Vector3() },
      away: { value: 1 },
      critical: { value: 1 },
      pixel: { value: 0.001 },
      close_: { value: false },
      turns: { value: table(TURNS, 1) },
      paths: { value: table(STEPS, PATHS) },
      ramp: { value: heatRamp() },
      grain: { value: cloudy },
      disc: { value: disc === null ? new Vector2() : new Vector2(INNER_EDGE, OUTER_EDGE) },
      hottest: { value: 1 },
      shine: { value: disc?.shine ?? 0 },
      haze: { value: haze },
      stars: { value: 0 },
      dusty: { value: 0 },
      jetLight: { value: new Vector2(...jets.light) },
      jetLong: { value: 1 },
      jetSpread: { value: jets.spread },
      bubbles: { value: 0 },
      jetColour: { value: new Vector3(...jets.colour) },
      glare: { value: new Vector3() },
      galaxy: { value: new Vector4(0, 0, 0, 1) },
      turned: { value: 0 },
      blown: { value: 0 },
      cover: { value: 0 },
    },
    ...OVER,
  });
}

function swarmPoints({ swarm: of }: Giant, cloudy: DataTexture) {
  const made = swarm(of, of.count);
  const geometry = new BufferGeometry();
  const places = new BufferAttribute(made.at, 3);
  const tints = new BufferAttribute(made.colour, 3);
  geometry.setAttribute('position', places);
  geometry.setAttribute('tint', tints);
  geometry.setAttribute('size', new BufferAttribute(made.size, 1));
  const material = new ShaderMaterial({
    vertexShader: SWARM_VERTEX,
    fragmentShader: SWARM_FRAGMENT,
    uniforms: {
      onScreen: { value: new Matrix4() },
      unit: { value: 1 },
      side: { value: 1 },
      smoke: { value: of.look === 'smoke' ? 1 : 0 },
      bright: { value: 0 },
      grain: { value: cloudy },
    },
    ...OVER,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 1;
  return {
    points,
    move(years: number, horizon: number, eye: Vector3) {
      made.step(years, horizon, [eye.x, eye.y, eye.z]);
      places.needsUpdate = true;
      tints.needsUpdate = true;
    },
  };
}

/** What is drawn of it now. */
export interface GiantNow {
  readonly sight: GiantSight;
  /** Billions of Suns. */
  readonly billion: number;
  /** How wide the view is, light-years across its narrower side, and that side in CSS pixels. */
  readonly wide: number;
  readonly side: number;
  /** Years gone by since it was last drawn. */
  readonly years: number;
  /** How far the disc's inner edge has turned, radians, and how far the jets have blown. */
  readonly turned: number;
  readonly blown: number;
}

export interface GiantPass {
  /** Draws it; how much it hides of what is behind it, 0 to 1. */
  draw(now: GiantNow): number;
  dispose(): void;
}

type Uniforms = ShaderMaterial['uniforms'];

function set(uniforms: Uniforms, values: Readonly<Record<string, unknown>>): void {
  for (const [name, value] of Object.entries(values)) {
    const uniform = uniforms[name];
    if (uniform !== undefined) uniform.value = value;
  }
}

export function giantPass(host: Pick<LayerHost, 'drawOver'>, giant: Giant): GiantPass {
  const scene = new Scene();
  const camera = new Camera();
  const cloudy = grainTexture();
  const hole = new Mesh(new PlaneGeometry(2, 2), holeMaterial(giant, cloudy));
  hole.frustumCulled = false;
  const round = swarmPoints(giant, cloudy);
  scene.add(hole, round.points);
  const follow = tables(hole.material, true);
  const ratio = () => Math.min(globalThis.devicePixelRatio || 1, 2);

  function light({ sight, billion, wide, turned, blown }: GiantNow, cover: number): void {
    const horizon = horizonRadius(billion);
    const away = sight.away / horizon;
    follow(away);
    const point = giant.glare.colour.map((c) => c * (1 - shown(wide, giant.glare.gone)));
    const heat = giant.disc === null ? 0 : hottestKelvin(billion, giant.disc.sunsAYear);
    set(hole.material.uniforms, {
      rays: sight.rays,
      eye: sight.eye,
      pixel: sight.pixel,
      away,
      critical: criticalAngle(away),
      close_: away < CLOSE,
      hottest: heat / HOTTEST_SEEN,
      stars: giant.stars.bright * shown(wide, giant.stars.shows),
      dusty: giant.dusty === null ? 0 : shown(wide, giant.dusty),
      galaxy: galaxyLight(giant, wide, horizon),
      jetLight: new Vector2(...giant.jets.light).multiplyScalar(1 - shown(wide, giant.jets.gone)),
      jetLong: giant.jets.long / horizon,
      bubbles: giant.jets.bubbles / horizon,
      glare: new Vector3().fromArray(point),
      turned,
      blown,
      cover,
    });
  }

  return {
    draw(now) {
      const cover = shown(now.wide, giant.takesOver);
      if (cover <= 0) return 0;
      light(now, cover);
      const { shows, gone, bright } = giant.swarm;
      const seen = shown(now.wide, shows) * (1 - shown(now.wide, gone));
      round.points.visible = seen > 0;
      if (seen > 0) {
        const { away, eye, onScreen } = now.sight;
        round.move(now.years, horizonRadius(now.billion), eye.clone().multiplyScalar(away));
        set(round.points.material.uniforms, {
          onScreen,
          unit: (now.side / now.wide) * ratio(),
          side: now.side * ratio(),
          bright: bright * seen,
        });
      }
      host.drawOver(scene, camera);
      return cover;
    },
    dispose() {
      const { turns, paths, ramp } = hole.material.uniforms;
      for (const held of [turns, paths, ramp]) (held?.value as DataTexture).dispose();
      cloudy.dispose();
      for (const made of [hole, round.points]) {
        made.geometry.dispose();
        made.material.dispose();
      }
      scene.clear();
    },
  };
}
