/**
 * The cubes on their plain, drawn (#2075): a canvas of its own over the globe, under the page's
 * panels, so the date and the list stay in reach. The reader turns round the picked cube, zooms,
 * and taps another to go to it. It draws only when something changed. Loaded the first time the
 * reader steps down.
 */

import { type Camera, Raycaster, type Scene, Vector2, WebGLRenderer } from 'three';

import type { MetalId } from '../../../../data/metals';
import { floatingNames } from '../../pieces';
import type { Minerals } from '../model';
import { cubeCamera } from './cubeCamera';
import { createCubeScene } from './cubeScene';
import type { Room } from './stand';

/** What the view asks of a renderer: WebGL's, or a stand-in in the unit tests. */
export interface CubeRenderer {
  readonly domElement: HTMLCanvasElement;
  setPixelRatio(ratio: number): void;
  setSize(width: number, height: number, updateStyle?: boolean): void;
  render(scene: Scene, camera: Camera): void;
  dispose(): void;
  forceContextLoss(): void;
}

export interface CubeViewOptions {
  readonly minerals: Minerals;
  /** The view, and what the page's panels cover of it, now. */
  readonly room: () => Room;
  readonly pick: (id: MetalId) => void;
  /** Whether the reader asked for less motion: then the camera is there at once. */
  readonly still: boolean;
  readonly renderer?: () => CubeRenderer;
}

export interface CubeView {
  readonly show: (id: MetalId, year: number) => void;
  /** The panels moved: stand where the cube fits again, unless the reader has moved. */
  readonly fit: () => void;
  readonly dispose: () => void;
}

/** The most a finger or mouse moves in a tap, pixels. */
const TAP = 6;

function webgl(): CubeRenderer {
  return new WebGLRenderer({ antialias: true });
}

/** Frames only when asked for, or while `draw` says something still moves. */
function onDemand(draw: (now: number) => boolean) {
  let frame: number | null = null;
  const step = (now: number): void => {
    frame = null;
    if (draw(now)) ask();
  };
  const ask = (): void => {
    frame ??= requestAnimationFrame(step);
  };
  const stop = (): void => {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  };
  return { ask, stop };
}

/** Tells a tap from a drag, and where on the canvas it was, from −1 to 1 across and up. */
function onTap(canvas: HTMLCanvasElement, tapped: (at: Vector2) => void): void {
  const start = new Vector2();
  canvas.addEventListener('pointerdown', ({ offsetX, offsetY }) => {
    start.set(offsetX, offsetY);
  });
  canvas.addEventListener('click', ({ offsetX, offsetY }) => {
    if (Math.hypot(offsetX - start.x, offsetY - start.y) > TAP) return;
    const { clientWidth, clientHeight } = canvas;
    tapped(new Vector2((offsetX / clientWidth) * 2 - 1, 1 - (offsetY / clientHeight) * 2));
  });
}

interface Sized {
  readonly canvas: HTMLCanvasElement;
  /** Fits it to the room; whether that changed its size, and so left it blank until drawn again. */
  readonly resized: (room: Room) => boolean;
}

/** The renderer, on a canvas the keyboard reaches, drawn no larger than it has to be. */
function canvasIn(root: HTMLElement, made: CubeRenderer): Sized {
  const canvas = made.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    'Cubes of metal on a plain. Arrow keys turn the view, plus and minus zoom.',
  );
  root.append(canvas);
  let size = '';
  return {
    canvas,
    resized({ width, height }: Room): boolean {
      const ratio = Math.min(window.devicePixelRatio, 2);
      const wanted = [width, height, ratio].join(' ');
      if (wanted === size) return false;
      size = wanted;
      made.setPixelRatio(ratio);
      made.setSize(width, height, true);
      return true;
    },
  };
}

/** Draws the cubes into `root`, filling it. Throws if WebGL cannot be had: the layer says so. */
export function mountCubeView(root: HTMLElement, options: CubeViewOptions): CubeView {
  const renderer = (options.renderer ?? webgl)();
  const { canvas, resized } = canvasIn(root, renderer);
  const cubes = createCubeScene(options.minerals);
  const places: (() => void)[] = [];
  const frames = onDemand(draw);
  const stand = cubeCamera(canvas, options.still, frames.ask);
  const { camera, target } = stand;
  let panels: Room['panels'] = [];
  let shown: { readonly id: MetalId; readonly year: number } | null = null;
  const names = floatingNames(
    {
      container: root,
      camera,
      afterRender: (place) => {
        places.push(place);
      },
      requestRender: frames.ask,
    },
    'is-cubes',
    // No Earth here for a name to be behind.
    () => ({ centre: target, radius: 0 }),
    () => panels,
  );

  function draw(now: number): boolean {
    const moving = stand.step(now);
    cubes.sky.position.set(camera.position.x, 0, camera.position.z);
    renderer.render(cubes.scene, camera);
    for (const place of places) place();
    return moving;
  }

  function fit(): void {
    const room = options.room();
    if (room.width === 0 || room.height === 0) return;
    panels = room.panels;
    stand.fit(room);
    // Drawn at once, as a canvas of another size is blank until then.
    if (resized(room) && shown !== null) draw(performance.now());
  }

  // The graphics card was taken away, as phones do in the background, and given back.
  canvas.addEventListener('webglcontextrestored', frames.ask);
  onTap(canvas, (at) => {
    const ray = new Raycaster();
    ray.setFromCamera(at, camera);
    const id = cubes.hit(ray);
    if (id !== null && id !== shown?.id) options.pick(id);
  });
  const watcher = new ResizeObserver(fit);
  watcher.observe(root);
  fit();

  return {
    show(id, year) {
      if (shown?.id === id && shown.year === year) return;
      if (shown?.id !== id) stand.visit(cubes.plotOf(id), options.room());
      shown = { id, year };
      cubes.size(year);
      names.set(cubes.names(id, year));
    },
    fit,
    dispose() {
      watcher.disconnect();
      frames.stop();
      names.dispose();
      stand.dispose();
      cubes.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
