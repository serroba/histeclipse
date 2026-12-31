/**
 * The close-up's 3D view: one pass that follows each pixel's ray past the black hole
 * (`shader.ts`), the star's orbit drawn over it, and a camera that turns round the hole and
 * zooms from the whole orbit down to beside its dark disc, typically two million times nearer.
 * It draws only when something changed.
 */

import {
  BufferAttribute,
  BufferGeometry,
  type DataTexture,
  Line,
  LineBasicMaterial,
  Matrix3,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';

import { heatColor } from '../../../sky/starColor';
import { controls, type Controls } from './controls';
import { criticalAngle, PATHS, STEPS, TURNS } from './rays';
import { FRAGMENT, VERTEX } from './shader';
import { skyRound } from './sky';
import { CLOSE, heatRamp, ringTable, table, tables, turnRings } from './tables';
import { clockSpeed } from './turning';
import { ACROSS, nearestView, type View } from './views';
import { windLight } from './windLight';
import type { HoleSpace } from './space';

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
  readonly focused: boolean;
  readonly view: View;
  readonly star: Placed | null;
  /** How far the star reaches from its middle, CSS px. */
  readonly starPx: number;
  readonly spot: Placed | null;
  readonly hole: Placed;
  /** How wide the dark disc is, CSS px; and how far the screen reaches from side to side, radii. */
  readonly shadowPx: number;
  readonly across: number;
  /** Seconds a clock slowed to follow the gas runs in one watched. */
  readonly speed: number;
}

export interface HoleScene {
  readonly focusWind: (focused: boolean) => void;
  /** Put the star where it is on Julian day `jd`. */
  readonly time: (jd: number) => void;
  /** Turn the pair, and the gas between, by orbits since the clock began. */
  readonly turn: (turns: number, watched: number) => void;
  /** Glide to a view. */
  readonly go: (view: View) => void;
  readonly zoom: Controls['zoom'];
  /** Along the way in and out: the camera drawn back. */
  readonly pull: (t: number) => void;
  readonly farthest: () => boolean;
  readonly dispose: () => void;
}

function effects({ stream, wind, outburst }: HoleSpace) {
  return {
    ...((stream ?? wind ?? outburst) && { FLOW_DISC: 1 }),
    ...(stream && { OVERFLOW: 1 }),
    ...(wind && { WIND: 1 }),
    ...(outburst && { OUTBURST: 1 }),
  };
}

function rayMaterial(space: HoleSpace, sky: unknown) {
  const { star, disc, stream, wind, outburst } = space;
  return new ShaderMaterial({
    defines: effects(space),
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
      ...((wind ?? outburst) && { watched: { value: 0 } }),
      ...(stream && {
        mu: { value: stream.fraction },
        trail: { value: stream.path },
        when: { value: stream.when },
        surface: { value: stream.surface },
        pull: { value: stream.pull },
      }),
      ...((stream ?? wind ?? outburst) && {
        orbitLine: { value: 0 },
        flow: { value: 0 },
        haste: { value: 0 },
        turned: { value: ringTable() },
        separation: { value: space.orbit?.a },
      }),
    },
  });
}

/** The way round the orbit, in lengths of half its long axis. */
function orbitLine(
  scene: Scene,
  { orbit }: HoleSpace,
): Line<BufferGeometry, LineBasicMaterial> | null {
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
  line.renderOrder = 1;
  scene.add(line);
  return line;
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

function put(uniforms: ShaderMaterial['uniforms'], values: Readonly<Record<string, unknown>>) {
  for (const [name, value] of Object.entries(values)) {
    const uniform = uniforms[name];
    if (uniform !== undefined) uniform.value = value;
  }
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
  const binary = space.stream ?? space.wind ?? space.outburst;
  const wind = space.wind && windLight(space.wind);
  if (wind) scene.add(wind.mesh);
  const line = binary ? null : orbitLine(scene, space);
  const camera = new PerspectiveCamera(45, 1, 0.001, 1000);
  const follow = tables(material, space.disc !== null);
  const { uniforms } = material;
  const impact = space.stream?.path.slice(-2);
  function draw(view: View, star: Vector3, flow: number, watched: number, focused: boolean): Drawn {
    const { away } = view;
    const eye = eyeOf(view);
    // The camera stands one length from the hole, whatever the zoom: numbers stay small.
    camera.position.copy(eye);
    const { clientWidth: wide, clientHeight: high } = canvas;
    const at = star.clone().divideScalar(away);
    if (binary) framePair(camera, canvas, at, view.follow ?? 0);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    const perPixel = (2 * Math.tan(ACROSS / 2)) / Math.max(1, Math.min(wide, high));
    const critical = criticalAngle(away);
    const speed = clockSpeed(space, away);
    if (binary) turnRings(material, binary.pace, flow);
    wind?.draw(at, eye, flow, focused);
    put(uniforms, {
      unproject: camera.projectionMatrixInverse,
      facing: new Matrix3().setFromMatrix4(camera.matrixWorld),
      eye,
      away,
      critical,
      pixel: perPixel / renderer.getPixelRatio(),
      close_: away < CLOSE,
      flow,
      watched,
      haste: (speed * 2 * Math.PI) / ((space.orbit?.periodDays ?? 1) * 86_400),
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
      focused,
      spot: spot && placedAt(spot, camera, canvas),
      view,
      star: space.star === null ? null : placedAt(at, camera, canvas),
      starPx: (space.star?.radius ?? 0) / away / eye.distanceTo(at) / perPixel,
      hole: placedAt(new Vector3(), camera, canvas),
      shadowPx: (2 * Math.tan(critical)) / perPixel,
      across: perPixel * wide * away,
      speed,
    };
  }
  return {
    camera,
    draw,
    dispose() {
      for (const name of ['turns', 'paths', 'ramp', 'turned']) {
        (uniforms[name]?.value as DataTexture | undefined)?.dispose();
      }
      wind?.dispose();
      sky.dispose();
      material.dispose();
      screen.geometry.dispose();
      line?.geometry.dispose();
      line?.material.dispose();
    },
  };
}

/** Fill a wide canvas with the pair, easing back to the true scale inside the orbit. */
function pairFit(canvas: HTMLCanvasElement, view: View, space: HoleSpace): number {
  const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
  const fit = Math.min(1.23, Math.max(1, aspect * 0.86));
  const extra = (view.follow ?? 0) * Math.min(1, view.away / (space.orbit?.a ?? 1));
  return 1 + (fit - 1) * extra;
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
  let phase = 0;
  let watched = 0;
  let focused = false;
  let approach = 0;
  let asked = 0;
  function ask(): void {
    if (asked !== 0) return;
    asked = requestAnimationFrame(() => {
      asked = 0;
      const view = look.view();
      // Move around the pair while drawing nearer. Its orbit grows against
      // the distant sky, which turns with the camera but stays at infinity.
      const away = (view.away * 36 ** approach) / pairFit(canvas, view, space);
      const round = view.round - 0.65 * approach;
      drawn(shown.draw({ ...view, round, away }, star, phase, watched, focused));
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
    focusWind(value) {
      focused = value;
      ask();
    },
    time(jd) {
      if (space.orbit === null) return;
      star.set(...space.orbit.at(jd));
      ask();
    },
    turn(turns, elapsed) {
      watched = elapsed;
      if (space.orbit === null) return;
      const next = turns * 2 * Math.PI;
      look.track(next - phase);
      phase = next;
      star.set(...space.orbit.point(Math.PI + phase));
      ask();
    },
    go(view) {
      look.go({ ...view, round: view.round - (view.follow ?? 0) * phase });
    },
    zoom: look.zoom,
    pull(t) {
      approach = (1 - t) ** 2 * (1 + 2 * t);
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
