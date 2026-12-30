/**
 * The wave passing (#829), drawn: the ring and the space it floats in (`spaceGrid.ts`), seen a
 * little from above and to one side so the sheets behind show, the wave coming toward the
 * reader. It plays, holds, starts again, or settles at the merger for readers who ask for less
 * motion; the reader can drag it round and zoom. Loaded the first time the wave is opened.
 */

import { type Camera, MathUtils, PerspectiveCamera, type Scene, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { departure, waveFlight, type Explorer } from './waveFlight';
import { atMerger, mergerChapter } from './kilonova';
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
  readonly onGlow?: (ms: number) => void;
  readonly onProgress?: (ms: number) => void;
  readonly onOrigin?: () => void;
  readonly bodies: Bodies;
  /** Its journey to Earth: drawn in the journey chapter. */
  readonly journey: Trip;
  /** With less motion, hold at the merger or let the reader step from the galaxy to Earth. */
  readonly stillness: boolean;
  readonly stage?: HTMLElement;
  /** Told where the wave is, in words, whenever that changes. */
  readonly onMoment: (text: string, crossing: boolean) => void;
  /** Told the wave's time, s from the merger, every frame drawn that plays the wave. */
  readonly onTime?: (t: number) => void;
  readonly chapter: WaveChapter;
  /** When the merger's wave reached Livingston, s after 09:50:45 UTC: the journey's clock. */
  readonly atLivingston: number;
  /** Told when the chapter shown has played through once. */
  readonly onChapterEnd?: () => void;
  readonly renderer?: () => WaveRenderer;
}

export interface WaveView {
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
) {
  const camera = new PerspectiveCamera(40, 1, 0.05, 100);
  const controls = readerControls(camera, renderer.domElement);
  let chapter: WaveChapter = 'space';
  let distance = 6;
  let taken = false;
  let lastGlow: number | undefined;
  controls.addEventListener('change', () => {
    lastGlow = undefined;
  });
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
    lastGlow = undefined;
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
    // A paused kilonova is static until the camera, clock or framing changes.
    update(ms: number) {
      controls.update();
      if (chapter !== 'kilonova' && chapter !== 'source') return true;
      if (lastGlow === ms) return false;
      lastGlow = ms;
      return true;
    },
    aim(next: WaveChapter | null) {
      lastGlow = undefined;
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

  return (chapter: WaveChapter, ms: number, leaveAt?: number) => {
    const crossing = chapter === 'journey' && ms < travel;
    const opening = crossing && ms < 0;
    flight.show(chapter === 'journey' ? Math.max(0, ms) : null, leaveAt !== undefined);
    host.classList.toggle('at-origin', opening);
    if (chapter === 'journey') options.onProgress?.(ms);
    if (atMerger(options.bodies, chapter)) options.onGlow?.(ms);
    const shown = drawn.set(wave, ms, options.atLivingston, leaveAt);
    if (shown.t !== null) options.onTime?.(shown.t);
    if (shown.text !== said) {
      said = shown.text;
      options.onMoment(shown.text, crossing);
    }
    if ((chapter !== 'journey' || opening) && view.update(ms)) {
      renderer.render(
        drawn.scene,
        opening ? departure(host, view.camera, flight, ms, leaveAt !== undefined) : view.camera,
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
  function enter(next: WaveChapter, keepAngle = false) {
    host.dataset['chapter'] = next;
    drawn.show(next);
    if (!keepAngle) view.aim(next);
  }
  enter(options.chapter);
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
    if (atMerger(options.bodies, chapter)) {
      if (chapter === 'source') return ORBIT_START;
      return options.stillness ? drawn.stillMs(options.wave) : COALESCENCE;
    }
    if (chapter !== 'journey') return options.stillness ? drawn.stillMs(options.wave) : 0;
    // Coming from the full source chapter, pull away from the remnant
    // without repeating the orbit. An explicit chapter choice skips ahead.
    if (previous === 'kilonova') return 0;
    if (previous === 'source') return ended ? COALESCENCE : 0;
    return ORBIT_START;
  }
  function turn(
    next: WaveChapter,
    current: WaveChapter,
    ms: number,
    ended: boolean,
    playing: boolean,
  ) {
    if (next !== 'journey') flight.show(null);
    const shared = atMerger(options.bodies, current) && atMerger(options.bodies, next);
    const leaving = current === 'kilonova' && next === 'journey' && playing;
    enter(next, shared || leaving);
    // When the clock itself crossed the bookmark, keep its exact position.
    if (shared && mergerChapter(ms) === next) return { time: ms };
    if (leaving) return { time: COALESCENCE, from: ms };
    return { time: startMs(next, current, ended) };
  }
  const dispose = () => {
    release(host, renderer, [flight, view, drawn]);
  };
  return { renderer, drawn, view, flight, travel, paint, dispose, startMs, turn, glide, elapsed };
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
  let leaveAt: number | undefined;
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
    if (ms >= 0) leaveAt = undefined;
    run.paint(chapter, ms, leaveAt);
    if (playing && !ended && ms >= run.drawn.lengthMs(options.wave)) {
      ended = true;
      options.onChapterEnd?.();
    }
  });

  function seek(time: number, reset = !atMerger(options.bodies, chapter)): void {
    leaveAt = undefined;
    glide.cancel();
    flight.reset();
    if (time === ms && chapter === 'journey') flight.show(null);
    backwards = false;
    ms = time;
    ended = false;
    if (reset) run.view.aim(chapter);
  }

  return {
    setChapter(next) {
      const change = run.turn(next, chapter, ms, ended, playing);
      chapter = next;
      seek(change.time, false);
      leaveAt = change.from;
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
      seek(chapter === 'journey' || atMerger(options.bodies, chapter) ? ORBIT_START : 0);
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
