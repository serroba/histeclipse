/**
 * The wave passing (#829), drawn: the ring and the space it floats in (`spaceGrid.ts`), seen a
 * little from above and to one side so the sheets behind show, the wave coming toward the
 * reader. It plays, holds, starts again, or settles at the merger for readers who ask for less
 * motion; the reader can drag it round and zoom. Loaded the first time the wave is opened.
 */

import {
  type Camera,
  PerspectiveCamera,
  type Scene,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { journeyOverlay } from './galacticJourney';
import { journeyParts } from './journey';
import type { Bodies } from './events';
import type { Trip } from './trips';
import type { Waveform } from './strain';
import type { WaveChapter } from '../../state/slices/display';
import { createWaveScene, type WaveScene } from './waveScene';

/** What the view asks of a renderer: WebGL's, or a stand-in in the unit tests. */
export interface WaveRenderer {
  readonly domElement: HTMLCanvasElement;
  setPixelRatio(ratio: number): void;
  setSize(width: number, height: number, updateStyle?: boolean): void;
  setClearColor(colour: number): void;
  setAnimationLoop(loop: ((now: number) => void) | null): void;
  render(scene: Scene, camera: Camera): void;
  dispose(): void;
  forceContextLoss(): void;
}

export interface WaveViewOptions {
  readonly wave: Waveform;
  /** What made it: drawn in the source chapter. */
  readonly bodies: Bodies;
  /** Its journey to Earth: drawn in the journey chapter. */
  readonly journey: Trip;
  /** With less motion, hold at the merger or let the reader step from the galaxy to Earth. */
  readonly stillness: boolean;
  /** The stage below the scene. Reframe as its text or controls wrap. */
  readonly stage?: HTMLElement;
  /** Told where the wave is, in words, whenever that changes. */
  readonly onMoment: (text: string, crossing: boolean) => void;
  /** Told the wave's time, s from the merger, every frame drawn that plays the wave. */
  readonly onTime?: (t: number) => void;
  /** The chapter shown first. */
  readonly chapter: WaveChapter;
  /** When the merger's wave reached Livingston, s after 09:50:45 UTC: the journey's clock. */
  readonly atLivingston: number;
  /** Told when the chapter shown has played through once. */
  readonly onChapterEnd?: () => void;
  /** Earth's map, for the journey, fetched once the view is up. */
  readonly earthMap?: string;
  readonly renderer?: () => WaveRenderer;
}

export interface WaveView {
  /** Show a chapter, from its start; the camera goes back to the story's. */
  setChapter(chapter: WaveChapter): void;
  setPlaying(playing: boolean): void;
  toggleJourney(): void;
  restart(): void;
  dispose(): void;
}

/** Behind it all: near-black, a little blue, as the other stories. */
const NIGHT = 0x02040a;
/** How much of the space, in ring radii from its middle, the camera keeps in view. */
const FRAMED = 1.5;
const HALF_FOV = (20 * Math.PI) / 180;

/**
 * How the story frames a view `width` by `height` px whose foot is `covered` px: how far its
 * middle is lifted, px, to the middle of what is left free, and how far back the camera stands
 * for the framed space to fit both that height and the width.
 */
export function framing(
  width: number,
  height: number,
  covered: number,
): { readonly lift: number; readonly distance: number } {
  const hidden = Math.min(height * 0.6, Math.max(0, covered));
  const fits = Math.max(height / (height - hidden), height / width);
  return { lift: hidden / 2, distance: (FRAMED / Math.tan(HALF_FOV)) * fits };
}

/** The reader's hold on the camera: drag round it and zoom, not pan away from it. */
function readerControls(camera: PerspectiveCamera, canvas: HTMLCanvasElement): OrbitControls {
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 1.5;
  controls.maxDistance = 30;
  return controls;
}

function webgl(): WaveRenderer {
  return new WebGLRenderer({ antialias: true });
}

/**
 * The camera: framed above the stage as the view resizes, at the story's place for the chapter
 * until the reader takes it, and back there when aimed again (`null`: the same chapter).
 */
function storyCamera(
  host: HTMLElement,
  renderer: WaveRenderer,
  drawn: Pick<WaveScene, 'scalePoints' | 'aims'>,
  stage: HTMLElement | undefined,
): {
  readonly camera: PerspectiveCamera;
  readonly controls: OrbitControls;
  aim(chapter: WaveChapter | null): void;
  dispose(): void;
} {
  const camera = new PerspectiveCamera(40, 1, 0.05, 100);
  const controls = readerControls(camera, renderer.domElement);
  let chapter: WaveChapter = 'space';
  let distance = 6;
  let taken = false;
  controls.addEventListener('start', () => {
    taken = true;
  });
  function place(): void {
    const { from, target, back = 1 } = drawn.aims[chapter];
    camera.position
      .copy(from)
      .multiplyScalar(distance * back)
      .add(target);
    controls.target.copy(target);
    controls.update();
  }
  function fit(): void {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const pixelRatio = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, true);
    drawn.scalePoints(pixelRatio);
    camera.aspect = width / height;
    const foot = stage ? stage.offsetHeight + 24 : 0;
    host.style.setProperty('--wave-foot', `${String(foot)}px`);
    const framed = framing(width, height, foot);
    camera.setViewOffset(width, height, 0, framed.lift, width, height);
    camera.updateProjectionMatrix();
    distance = framed.distance;
    if (!taken) place();
  }
  fit();
  const watcher = new ResizeObserver(fit);
  watcher.observe(host);
  if (stage) watcher.observe(stage);
  return {
    camera,
    controls,
    aim(next) {
      chapter = next ?? chapter;
      taken = false;
      place();
    },
    dispose() {
      watcher.disconnect();
      controls.dispose();
    },
  };
}

function mountRenderer(host: HTMLElement, make: () => WaveRenderer): WaveRenderer {
  const renderer = make();
  renderer.setClearColor(NIGHT);
  renderer.domElement.setAttribute('data-testid', 'wave-canvas');
  host.append(renderer.domElement);
  return renderer;
}

function loadEarth(drawn: WaveScene, url: string | undefined): void {
  if (url === undefined) return;
  new TextureLoader().load(url, (map) => {
    map.colorSpace = SRGBColorSpace;
    drawn.dressEarth(map);
  });
}

/** Draws the wave into `host`, filling it. If WebGL cannot be had, throws: the part says so. */
export function mountWaveView(host: HTMLElement, options: WaveViewOptions): WaveView {
  const { wave } = options;
  const renderer = mountRenderer(host, options.renderer ?? webgl);
  const drawn = createWaveScene(options.bodies, options.journey);
  const view = storyCamera(host, renderer, drawn, options.stage);

  drawn.show(options.chapter);
  view.aim(options.chapter);
  loadEarth(drawn, options.earthMap);
  const { travel } = journeyParts(options.journey);
  const overview = journeyOverlay(host, options.journey, options.bodies);
  let chapter = options.chapter;
  let playing = !options.stillness;
  const startMs = (): number =>
    options.stillness && chapter !== 'journey' ? drawn.stillMs(wave) : 0;
  let ms = startMs();
  let ended = false;
  let last: number | null = null;
  let said = '';
  host.dataset['playing'] = String(playing);
  host.dataset['chapter'] = options.chapter;
  renderer.setAnimationLoop((now) => {
    const dt = last === null ? 0 : Math.min(100, now - last);
    last = now;
    if (playing) ms += dt;
    const crossing = chapter === 'journey' && ms < travel;
    overview.show(crossing ? ms / travel : null);
    const shown = drawn.set(wave, ms, options.atLivingston);
    if (shown.t !== null) options.onTime?.(shown.t);
    if (shown.text !== said) {
      said = shown.text;
      options.onMoment(shown.text, crossing);
    }
    if (!ended && ms >= drawn.lengthMs(wave)) {
      ended = true;
      options.onChapterEnd?.();
    }
    if (!crossing) {
      view.controls.update();
      renderer.render(drawn.scene, view.camera);
    }
    host.dataset['drawn'] = 'true';
  });

  function seek(time: number, next: WaveChapter | null = null): void {
    ms = time;
    ended = false;
    view.aim(next);
  }

  return {
    setChapter(next) {
      chapter = next;
      drawn.show(next);
      host.dataset['chapter'] = next;
      seek(startMs(), next);
    },
    setPlaying(next) {
      playing = next;
      host.dataset['playing'] = String(next);
    },
    toggleJourney() {
      seek(ms < travel ? (options.stillness ? drawn.stillMs(wave) : travel) : 0);
    },
    restart() {
      seek(0);
    },
    dispose() {
      renderer.setAnimationLoop(null);
      view.dispose();
      drawn.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      overview.dispose();
      host.style.removeProperty('--wave-foot');
      renderer.domElement.remove();
      for (const name of ['playing', 'drawn', 'chapter'])
        Reflect.deleteProperty(host.dataset, name);
    },
  };
}
