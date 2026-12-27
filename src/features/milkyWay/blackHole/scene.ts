/**
 * The close-up's 3D view: one pass that follows each pixel's ray past the black hole
 * (`shader.ts`), the star's orbit drawn over it, and a camera that turns round the hole and
 * zooms from the whole orbit down to beside its dark disc, typically two million times nearer.
 * It draws only when something changed.
 */

import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  FloatType,
  Line,
  LineBasicMaterial,
  Matrix3,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  RedFormat,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';

import { heatColor } from '../../../sky/starColor';
import { controls } from './controls';
import { criticalAngle, pathTable, PATHS, STEPS, TURNS, turnTable } from './rays';
import { FRAGMENT, VERTEX } from './shader';
import { skyRound } from './sky';
import { nearestView, type View } from './views';
import type { HoleSpace } from './space';

/** The shorter side of the screen looks this far across, radians. */
const ACROSS = 0.82;
/** Nearer than this the hole is more than a few pixels wide, and its disc's paths are bent. */
const CLOSE = 30_000;
/** What the disc's hottest gas is coloured as, kelvin. It is some ten million in an outburst,
 * where every colour would be the same blue: brought down so hotter and cooler show apart. */
const HOTTEST = 9500;

export interface Placed {
  readonly x: number;
  readonly y: number;
  readonly shown: boolean;
}

/** What the page round the view needs at each drawing. */
export interface Drawn {
  readonly view: View;
  readonly star: Placed | null;
  /** How far the star reaches from its middle, CSS px. */
  readonly starPx: number;
  readonly spot: Placed | null;
  readonly hole: Placed;
  /** How wide the dark disc is, CSS px; and how far across the screen's shorter side is, radii. */
  readonly shadowPx: number;
  readonly across: number;
}

export interface HoleScene {
  /** Put the star where it is on Julian day `jd`. */
  readonly time: (jd: number) => void;
  /** Glide to a view. */
  readonly go: (view: View) => void;
  readonly zoom: (factor: number) => void;
  /** Along the way in and out: the camera drawn back. */
  readonly pull: (t: number) => void;
  readonly farthest: () => boolean;
  readonly dispose: () => void;
}

const table = (wide: number, high: number): DataTexture => {
  const texture = new DataTexture(new Float32Array(wide * high), wide, high, RedFormat, FloatType);
  texture.needsUpdate = true;
  return texture;
};

function heatRamp(): DataTexture {
  const data = new Uint8Array(256 * 4);
  for (let k = 0; k < 256; k += 1) {
    const colour = heatColor(10 ** (3 + (2 * k) / 255), 0.85);
    data.set([...colour.map((c) => Math.round(c * 255)), 255], k * 4);
  }
  const texture = new DataTexture(data, 256, 1);
  texture.needsUpdate = true;
  return texture;
}

function rayMaterial(space: HoleSpace, sky: unknown) {
  const { star, disc, stream } = space;
  return new ShaderMaterial({
    defines: stream ? { V616: 1 } : {},
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      unproject: { value: new Matrix4() },
      facing: { value: new Matrix3() },
      eye: { value: new Vector3() },
      away: { value: 1 },
      critical: { value: 1 },
      pixel: { value: 0.001 },
      close_: { value: false },
      turns: { value: table(TURNS, 1) },
      paths: { value: table(STEPS, PATHS) },
      ramp: { value: heatRamp() },
      sky: { value: sky },
      star: { value: new Vector3() },
      starRadius: { value: star?.radius ?? 0 },
      starColour: { value: new Vector3(...heatColor(star?.kelvin ?? 5772, 0.7)) },
      disc: { value: disc === null ? new Vector2() : new Vector2(disc.inner, disc.outer) },
      hottest: { value: HOTTEST },
      ...(stream && {
        orbitLine: { value: 0 },
        mu: { value: stream.fraction },
        trail: { value: stream.path },
        when: { value: stream.when },
        surface: { value: stream.surface },
        pull: { value: stream.pull },
        pace: { value: stream.pace },
        flow: { value: 0 },
        separation: { value: space.orbit?.a },
      }),
    },
  });
}

/** The way round the orbit, in lengths of half its long axis. */
function orbitLine({ orbit }: HoleSpace): Line<BufferGeometry, LineBasicMaterial> | null {
  if (orbit === null) return null;
  const at = new Float32Array(361 * 3);
  for (let k = 0; k <= 360; k += 1) {
    at.set(
      orbit.point((k * Math.PI) / 180).map((c) => c / orbit.a),
      k * 3,
    );
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(at, 3));
  const line = new Line(
    geometry,
    new LineBasicMaterial({ color: 0x8fb6e8, transparent: true, depthTest: false }),
  );
  line.frustumCulled = false;
  return line;
}

/** Follow the rays again once the camera is 1% nearer or farther. */
function tables(material: ShaderMaterial, fed: boolean) {
  let from = 0;
  const { turns, paths } = material.uniforms as Record<string, { value: DataTexture }>;
  return (away: number) => {
    if (Math.abs(away - from) < 0.01 * from) return;
    from = away;
    if (turns !== undefined) {
      turns.value.image.data = turnTable(away);
      turns.value.needsUpdate = true;
    }
    if (fed && away < CLOSE && paths !== undefined) {
      paths.value.image.data = pathTable(away);
      paths.value.needsUpdate = true;
    }
  };
}

/** Where a place on the stage, in the camera's lengths, falls on the canvas. */
function placedAt(place: Vector3, camera: PerspectiveCamera, canvas: HTMLCanvasElement): Placed {
  const behind = place.clone().applyMatrix4(camera.matrixWorldInverse).z >= 0;
  const on = place.clone().project(camera);
  return {
    x: ((on.x + 1) / 2) * canvas.clientWidth,
    y: ((1 - on.y) / 2) * canvas.clientHeight,
    shown: !behind && Math.abs(on.x) < 1 && Math.abs(on.y) < 1,
  };
}

/** Set the camera's shape: the hole a little off the middle, clear of the words. */
function frame(camera: PerspectiveCamera, wide: number, high: number): void {
  const upright = wide <= 760;
  camera.aspect = wide / high;
  const half = Math.tan(ACROSS / 2) * Math.max(1, high / wide);
  camera.fov = (2 * Math.atan(half) * 180) / Math.PI;
  camera.setViewOffset(
    wide,
    high,
    upright ? 0 : -0.1 * wide,
    upright ? 0.13 * high : 0,
    wide,
    high,
  );
}

/** The way from the hole to the camera. */
const eyeOf = ({ round, up }: View): Vector3 =>
  new Vector3(Math.cos(up) * Math.cos(round), Math.sin(up), Math.cos(up) * Math.sin(round));

/** The orbit's line at its size from `away`, gone before the camera is well inside it. */
function fadeLine(line: Line<BufferGeometry, LineBasicMaterial>, a: number, away: number): void {
  line.scale.setScalar(a / away);
  const near = Math.min(1, Math.max(0, (away / a - 0.02) / 0.3));
  line.material.opacity = 0.5 * near;
  line.visible = near > 0;
}

/** Shift the frame towards the donor by its projected distance, easing back to centre
 * when the hole fills the screen. The orbit view stays centred throughout a turn. */
function framePair(
  camera: PerspectiveCamera,
  canvas: HTMLCanvasElement,
  at: Vector3,
  follow: number,
): void {
  const { clientWidth: w, clientHeight: h } = canvas;
  const eye = camera.position;
  const right = new Vector3(eye.z, 0, -eye.x).normalize();
  const shift = (-0.44 * at.dot(right)) / Math.max(0.5, 1 - at.dot(eye));
  const x = (follow * Math.max(-0.255, Math.min(0.255, shift))) / Math.max(1, at.length());
  camera.setViewOffset(w, h, -x * Math.min(w, h), w <= 760 ? 0.026 * h : -0.01 * h, w, h);
}

function impactPoint(star: Vector3, impact: Float32Array | undefined): Vector3 | null {
  if (!impact) return null;
  return star
    .clone()
    .multiplyScalar(impact[0] ?? 0)
    .addScaledVector(new Vector3(star.z, 0, -star.x), impact[1] ?? 0);
}

/** The pass and the orbit's line, drawn from `view` with the star at a place on the stage. */
function picture(renderer: WebGLRenderer, space: HoleSpace) {
  const canvas = renderer.domElement;
  const sky = skyRound(renderer, space, window.innerWidth <= 760 ? 1024 : 1536);
  const material = rayMaterial(space, sky.texture);
  const screen = new Mesh(new PlaneGeometry(2, 2), material);
  screen.frustumCulled = false;
  const scene = new Scene();
  scene.add(screen);
  const line = space.stream ? null : orbitLine(space);
  if (line !== null) {
    line.renderOrder = 1;
    scene.add(line);
  }
  const camera = new PerspectiveCamera(45, 1, 0.001, 1000);
  const follow = tables(material, space.disc !== null);
  const { uniforms } = material;
  const set = (values: Readonly<Record<string, unknown>>) => {
    for (const [name, value] of Object.entries(values)) {
      const uniform = uniforms[name];
      if (uniform !== undefined) uniform.value = value;
    }
  };
  const impact = space.stream?.path.slice(-2);
  function draw(view: View, star: Vector3, flow: number): Drawn {
    const { away } = view;
    const eye = eyeOf(view);
    // The camera stands one length from the hole, whatever the zoom: numbers stay small.
    camera.position.copy(eye);
    const { clientWidth: wide, clientHeight: high } = canvas;
    const at = star.clone().divideScalar(away);
    if (space.stream) framePair(camera, canvas, at, view.follow ?? 0);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    const perPixel = (2 * Math.tan(ACROSS / 2)) / Math.max(1, Math.min(wide, high));
    const critical = criticalAngle(away);
    set({
      unproject: camera.projectionMatrixInverse,
      facing: new Matrix3().setFromMatrix4(camera.matrixWorld),
      eye,
      away,
      critical,
      pixel: perPixel / renderer.getPixelRatio(),
      close_: away < CLOSE,
      flow,
      orbitLine: 1 - (view.follow ?? 0),
      star,
    });
    follow(away);
    if (line !== null && space.orbit !== null) {
      fadeLine(line, space.orbit.a, away);
    }
    renderer.render(scene, camera);
    const spot = impactPoint(at, impact);
    return {
      spot: spot && placedAt(spot, camera, canvas),
      view,
      star: space.star === null ? null : placedAt(at, camera, canvas),
      starPx: (space.star?.radius ?? 0) / away / eye.distanceTo(at) / perPixel,
      hole: placedAt(new Vector3(), camera, canvas),
      shadowPx: (2 * Math.tan(critical)) / perPixel,
      across: 2 * Math.tan(ACROSS / 2) * away,
    };
  }
  return {
    camera,
    draw,
    dispose() {
      for (const name of ['turns', 'paths', 'ramp']) {
        (uniforms[name]?.value as DataTexture | undefined)?.dispose();
      }
      sky.dispose();
      material.dispose();
      screen.geometry.dispose();
      line?.geometry.dispose();
      line?.material.dispose();
    },
  };
}

export function holeScene(
  host: HTMLElement,
  space: HoleSpace,
  first: View,
  drawn: (now: Drawn) => void,
): HoleScene {
  const renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Drag or use the arrow keys to turn the view');
  host.append(canvas);
  const shown = picture(renderer, space);
  const star = new Vector3();
  let start: number | undefined;
  let phase = 0;
  let pulled = 1;
  let asked = 0;
  function ask(): void {
    if (asked !== 0) return;
    asked = requestAnimationFrame(() => {
      asked = 0;
      const view = look.view();
      const fit = Math.min(
        1.23,
        Math.max(1, (canvas.clientWidth / Math.max(1, canvas.clientHeight)) * 0.86),
      );
      const extra = (view.follow ?? 0) * Math.min(1, view.away / (space.orbit?.a ?? 1));
      const away = (view.away * pulled) / (1 + (fit - 1) * extra);
      drawn(shown.draw({ ...view, away }, star, phase));
    });
  }
  const look = controls(canvas, first, nearestView(space), ask);
  const sizes = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = host;
    if (clientWidth === 0 || clientHeight === 0) return;
    renderer.setSize(clientWidth, clientHeight, false);
    frame(shown.camera, clientWidth, clientHeight);
    ask();
  });
  sizes.observe(host);
  return {
    time(jd) {
      if (space.orbit === null) return;
      if (space.stream) {
        start ??= jd;
        const next = ((jd - start) / space.orbit.periodDays) * 2 * Math.PI;
        look.track(next - phase);
        phase = next;
        star.set(...space.orbit.point(Math.PI + phase));
      } else star.set(...space.orbit.at(jd));
      ask();
    },
    go(view) {
      look.go({ ...view, round: view.round - (view.follow ?? 0) * phase });
    },
    zoom: look.zoom,
    pull(t) {
      pulled = 1 + 2 * (1 - t);
      ask();
    },
    farthest: look.farthest,
    dispose() {
      cancelAnimationFrame(asked);
      sizes.disconnect();
      look.dispose();
      shown.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
