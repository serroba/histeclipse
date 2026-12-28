/**
 * Turning and zooming the close-up: a drag turns, the wheel, a pinch or the buttons zoom, each
 * step by the same share however far in; arrow keys turn it too. `go` glides to a view, longer
 * the farther the zoom has to go, unless motion is to be kept still.
 */

import { between, held, type Limits, type View } from './views';

/** Radians a pixel dragged; zoom a wheel pixel, and an arrow key's turn. */
const DRAG = 0.006;
const WHEEL = 0.0016;
const KEY = 0.08;
const ARROWS: ReadonlyMap<string, readonly [number, number]> = new Map([
  ['ArrowLeft', [-KEY, 0]],
  ['ArrowRight', [KEY, 0]],
  ['ArrowUp', [0, KEY]],
  ['ArrowDown', [0, -KEY]],
]);

export interface Controls {
  readonly view: () => View;
  readonly track: (angle: number) => void;
  readonly go: (to: View) => void;
  /** So many times nearer, at once or gliding there. */
  readonly zoom: (factor: number, transition?: 'glide' | 'instant') => void;
  readonly farthest: () => boolean;
  readonly dispose: () => void;
}

/** What the reader's hands do to the view: turn it by angles, zoom it by a factor. */
interface Hands {
  readonly turn: (round: number, up: number) => void;
  readonly zoom: (factor: number) => void;
}

const wheelPixels = ({ deltaMode, deltaY }: WheelEvent): number =>
  deltaY * (deltaMode === 1 ? 16 : deltaMode === 2 ? 400 : 1);

/** One finger or the mouse turns; two fingers zoom. */
function pointers(canvas: HTMLCanvasElement, { turn, zoom }: Hands, signal: AbortSignal): void {
  const down = new Map<number, { x: number; y: number }>();
  const spread = () => {
    const [a, b] = [...down.values()];
    return a !== undefined && b !== undefined ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  canvas.addEventListener(
    'pointerdown',
    ({ pointerId, clientX: x, clientY: y }) => {
      turn(0, 0);
      canvas.setPointerCapture(pointerId);
      down.set(pointerId, { x, y });
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    ({ pointerId, clientX: x, clientY: y }) => {
      const was = down.get(pointerId);
      if (was === undefined) return;
      const apart = spread();
      down.set(pointerId, { x, y });
      if (down.size === 1) turn((x - was.x) * DRAG, (y - was.y) * DRAG);
      else if (apart > 0) zoom(spread() / apart);
    },
    { signal },
  );
  for (const type of ['pointerup', 'pointercancel'] as const) {
    canvas.addEventListener(type, ({ pointerId }) => down.delete(pointerId), { signal });
  }
}

function wheelAndKeys(canvas: HTMLCanvasElement, hands: Hands, signal: AbortSignal): void {
  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      hands.zoom(Math.exp(-wheelPixels(event) * WHEEL));
    },
    { signal, passive: false },
  );
  canvas.addEventListener(
    'keydown',
    ({ key }) => {
      const arrow = ARROWS.get(key);
      if (arrow !== undefined) hands.turn(...arrow);
    },
    { signal },
  );
}

/** Milliseconds to glide between two views. */
const long = (from: View, to: View): number =>
  900 + 190 * Math.min(18, Math.abs(Math.log(to.away / from.away)));

export function controls(
  canvas: HTMLCanvasElement,
  first: View,
  limits: Limits,
  changed: () => void,
): Controls {
  let now = held(first, limits);
  let phase = 0;
  let frame = 0;
  const stop = new AbortController();
  function set(next: View): void {
    now = held(next, limits);
    changed();
  }
  const still = () => {
    cancelAnimationFrame(frame);
  };
  // A hand on it takes over from a glide.
  const turn = (round: number, up: number) => {
    still();
    set({ ...now, round: now.round + round, up: now.up + up });
  };
  const zoom = (factor: number) => {
    still();
    set({ ...now, away: now.away / factor });
  };
  function go(to: View): void {
    still();
    const goal = held(to, limits);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      set(goal);
      return;
    }
    const from = now;
    const start = performance.now();
    const initial = phase;
    const whole = long(from, goal);
    const step = (time: number) => {
      const t = Math.min(1, Math.max(0, (time - start) / whole));
      const view = between(from, goal, t * t * (3 - 2 * t));
      set({ ...view, round: view.round - (phase - initial) * (view.follow ?? 0) });
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }
  pointers(canvas, { turn, zoom }, stop.signal);
  wheelAndKeys(canvas, { turn, zoom }, stop.signal);
  return {
    view: () => now,
    track(angle) {
      phase += angle;
      now = { ...now, round: now.round - angle * (now.follow ?? 0) };
    },
    zoom(factor, transition) {
      if (transition === 'glide') go({ ...now, away: now.away / factor });
      else zoom(factor);
    },
    go,
    farthest: () => now.away >= limits.farthest * 0.999,
    dispose() {
      still();
      stop.abort();
    },
  };
}
