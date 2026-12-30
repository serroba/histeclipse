/**
 * The wave passing (#829), drawn: the ring and the space it floats in (`spaceGrid.ts`), seen a
 * little from above and to one side so the sheets behind show, the wave coming toward the
 * reader. It plays, holds, starts again, or settles at the merger for readers who ask for less
 * motion; the reader can drag it round and zoom. Loaded the first time the wave is opened.
 */

import { type Camera, MathUtils, PerspectiveCamera, type Scene, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { waveFlight, type Explorer } from './waveFlight';
import { ORBIT_START, COALESCENCE, journeyFrameLimit, journeyParts } from './journey';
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
  readonly explorer: Explorer;
  readonly onProgress?: (ms: number) => void;
  readonly onOrigin?: () => void;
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
  readonly renderer?: () => WaveRenderer;
}

export interface WaveView {
  /** Show a chapter, from its start; the camera goes back to the story's. */
  setChapter(chapter: WaveChapter): void;
  setPlaying(playing: boolean): void;
  toggleJourney(): void;
  seek(ms: number, motion?: 'glide'): void;
  trace(): void;
  visit(away: boolean): void;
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
    const { from, target, back = 1 } = drawn.aims[chapter === 'journey' ? 'source' : chapter];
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
  // Three sets display inline. Let the journey yield the screen to the globe.
  renderer.domElement.style.removeProperty('display');
  renderer.domElement.setAttribute('data-testid', 'wave-canvas');
  host.append(renderer.domElement);
  return renderer;
}

/** Pull the 3D close-up back towards the source projected by the explorer.
 * The ordinary story camera keeps its own orbit, zoom and panel insets. */
function departure(
  host: HTMLElement,
  camera: PerspectiveCamera,
  flight: ReturnType<typeof waveFlight>,
  ms: number,
) {
  const progress = MathUtils.smoothstep(ms, COALESCENCE, 0);
  const wide = camera.clone();
  const frame = camera.view;
  const point = flight.origin;
  if (frame && point) {
    const { fullWidth: w, fullHeight: h, offsetY } = frame;
    wide.setViewOffset(
      w,
      h,
      (-point.x * w * progress) / 2,
      MathUtils.lerp(offsetY, (point.y * h) / 2, progress),
      w,
      h,
    );
  }
  wide.position.multiplyScalar(0.88 * 28 ** progress);
  wide.far = wide.position.length() + 12;
  wide.updateProjectionMatrix();
  host.style.setProperty('--departure', String(MathUtils.smoothstep(progress, 0.45, 1)));
  return wide;
}

function painter(
  host: HTMLElement,
  options: WaveViewOptions,
  drawn: WaveScene,
  flight: ReturnType<typeof waveFlight>,
  view: ReturnType<typeof storyCamera>,
  renderer: WaveRenderer,
) {
  let said = '';
  const { wave } = options;
  const { travel } = journeyParts(options.journey);

  return (chapter: WaveChapter, ms: number) => {
    const crossing = chapter === 'journey' && ms < travel;
    const opening = crossing && ms < 0;
    flight.show(chapter === 'journey' ? Math.max(0, ms) : null);
    host.classList.toggle('at-origin', opening);
    if (chapter === 'journey') options.onProgress?.(ms);
    const shown = drawn.set(wave, ms, options.atLivingston);
    if (shown.t !== null) options.onTime?.(shown.t);
    if (shown.text !== said) {
      said = shown.text;
      options.onMoment(shown.text, crossing);
    }
    if (chapter !== 'journey' || opening) {
      view.controls.update();
      renderer.render(
        drawn.scene,
        opening ? departure(host, view.camera, flight, ms) : view.camera,
      );
    }
    host.dataset['drawn'] = 'true';
  };
}

/** Draws the wave into `host`, filling it. If WebGL cannot be had, throws: the part says so. */
function prepareView(host: HTMLElement, options: WaveViewOptions) {
  const renderer = mountRenderer(host, options.renderer ?? webgl);
  const drawn = createWaveScene(options.bodies, options.journey, true);
  const view = storyCamera(host, renderer, drawn, options.stage);

  host.dataset['playing'] = String(!options.stillness);
  host.dataset['chapter'] = options.chapter;
  drawn.show(options.chapter);
  view.aim(options.chapter);
  const { travel } = journeyParts(options.journey);
  const glide = stopGlide(travel);
  let last: number | null = null;
  function elapsed(now: number, chapter: WaveChapter, ms: number) {
    const cap = chapter === 'journey' ? journeyFrameLimit(options.journey, ms) : 100;
    const dt = last === null ? 0 : Math.min(cap, now - last);
    last = now;
    return dt;
  }
  const flight = waveFlight(host, options.journey, drawn.arrival, options.explorer);
  const paint = painter(host, options, drawn, flight, view, renderer);
  function startMs(chapter: WaveChapter, previous?: WaveChapter, ended = false): number {
    if (chapter !== 'journey') return options.stillness ? drawn.stillMs(options.wave) : 0;
    // Coming from the full source chapter, pull away from the remnant
    // without repeating the orbit. An explicit chapter choice skips ahead.
    if (previous === 'source') return ended ? COALESCENCE : 0;
    return ORBIT_START;
  }
  const dispose = () => {
    release(host, renderer, [flight, view, drawn]);
  };
  return { renderer, drawn, view, flight, travel, paint, dispose, startMs, glide, elapsed };
}

/** Tapping a landmark moves the same clock as playback. A drag or a scrub
 * can take over from the exact frame on screen. */
function stopGlide(travel: number) {
  let move: ((dt: number) => number) | null = null;
  return {
    start(ms: number, time: number) {
      const start = Math.min(ms, travel);
      const duration = 450 + (2400 * Math.abs(time - start)) / travel;
      let elapsed = 0;
      move = (dt) => {
        elapsed += Math.min(dt, 150);
        if (elapsed >= duration) {
          move = null;
          return time;
        }
        return MathUtils.lerp(start, time, MathUtils.smoothstep(elapsed, 0, duration));
      };
    },
    advance(dt: number) {
      return move?.(dt);
    },
    cancel() {
      move = null;
    },
  };
}

export function mountWaveView(host: HTMLElement, options: WaveViewOptions): WaveView {
  const run = prepareView(host, options);
  const { flight, travel, startMs, glide } = run;
  let backwards = false;
  let away = false;
  let chapter = options.chapter;
  let playing = !options.stillness;
  let ms = startMs(chapter);
  let ended = false;
  function setPlaying(next: boolean): void {
    glide.cancel();
    if (next && !playing && !options.stillness && ms >= 0) flight.resume(backwards ? 0 : travel);
    playing = next;
    host.dataset['playing'] = String(next);
  }

  run.renderer.setAnimationLoop((now) => {
    const dt = run.elapsed(now, chapter, ms);
    if (away) return;
    if (playing) ms += backwards ? -dt : dt;
    else ms = glide.advance(dt) ?? ms;
    if (backwards && ms <= ORBIT_START) {
      ms = ORBIT_START;
      backwards = false;
      setPlaying(false);
      options.onOrigin?.();
    }
    run.paint(chapter, ms);
    if (playing && !ended && ms >= run.drawn.lengthMs(options.wave)) {
      ended = true;
      options.onChapterEnd?.();
    }
  });

  function seek(time: number, next: WaveChapter | null = null): void {
    glide.cancel();
    flight.reset();
    if (time === ms && chapter === 'journey') flight.show(null);
    backwards = false;
    ms = time;
    ended = false;
    run.view.aim(next);
  }

  return {
    setChapter(next) {
      if (next !== 'journey') flight.show(null);
      const start = startMs(next, chapter, ended);
      chapter = next;
      run.drawn.show(next);
      host.dataset['chapter'] = next;
      seek(start, next);
    },
    setPlaying,
    seek(time, motion) {
      if (!motion || options.stillness || time === ms) seek(time);
      else {
        backwards = ended = false;
        flight.resume(time);
        glide.start(ms, time);
      }
    },
    trace() {
      if (options.stillness) seek(ORBIT_START);
      else if (ms <= 0 || ms >= travel) seek(travel);
      backwards = !options.stillness;
      setPlaying(backwards);
    },
    visit(paused) {
      away = paused;
      if (away) flight.show(null);
    },
    toggleJourney() {
      seek(ms < travel ? (options.stillness ? run.drawn.stillMs(options.wave) : travel) : 0);
    },
    restart() {
      seek(chapter === 'journey' ? ORBIT_START : 0);
    },
    dispose: run.dispose,
  };
}

function release(host: HTMLElement, renderer: WaveRenderer, parts: { dispose(): void }[]): void {
  renderer.setAnimationLoop(null);
  for (const part of parts) part.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  host.classList.remove('at-origin');
  host.style.removeProperty('--departure');
  host.style.removeProperty('--wave-foot');
  renderer.domElement.remove();
  for (const name of ['playing', 'drawn', 'chapter']) Reflect.deleteProperty(host.dataset, name);
}
