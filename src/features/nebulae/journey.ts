/**
 * The way into a nebula and back out as one zoom, not a page laid on top of the map (#1919).
 * Progress runs from 0, the place it is entered from, to 1, inside. A tap on a marker flies the
 * whole way; past the farthest orbit, scrolling or pinching out keeps zooming out along the same
 * way, and in again comes back. Let go part way and it settles at the nearer end.
 */

import { keepAsking } from '../../ui/closeStep';

/** Where the way is drawn: the Galaxy and the stage, for any progress. */
export interface Way {
  /** Show the way at `t`, 0 to 1; at 1 the stage is simply open. */
  at(t: number): void;
  /** The way is over: put everything back. */
  end(): void;
}

/** How a caller with a place to come from draws the way. */
export type Passage = (dialog: HTMLDialogElement, field: HTMLElement) => Way;

/** What the 3D view does along the way: pulls the camera back, and says whether it can go. */
export interface Approach {
  at: (t: number) => void;
  /** Whether the camera is at its farthest orbit, so zooming further out starts the way back. */
  farthest: () => boolean;
}

export interface Journey {
  /** The dialog is open: fly in once `ready`. */
  arrive(ready: Promise<void>): void;
  leave(): void;
}

function ease(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

/** Without a marker to come from (Explore): grow out of the middle of the stage. */
export function centred(dialog: HTMLDialogElement, field: HTMLElement): Way {
  return {
    at(t) {
      if (t >= 1) {
        field.style.removeProperty('transform');
        return;
      }
      field.style.transform = 'scale(' + String(0.03 + 0.97 * ease(t * t * (2 - t))) + ')';
      dialog.style.setProperty('--neb-sky', String(ease((t - 0.35) / 0.57)));
      dialog.style.setProperty('--neb-ui', String(ease((t - 0.7) / 0.3)));
    },
    end() {
      field.style.removeProperty('transform');
    },
  };
}

/** Milliseconds the whole way takes when flown: in, and the quicker way back. */
const ARRIVE = 1650;
const DEPART = 1100;
/** How long after the last wheel step or pinch the way settles, ms. */
const SETTLE = 450;
/** Let go below this and the way carries on out; above it, back in. */
const TURN = 0.7;
/** Progress per wheel pixel, and per unit of log pinch spread. */
const WHEEL = 0.0012;
const PINCH = 1.1;

function wheelPixels(event: WheelEvent) {
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
  return event.deltaY * unit;
}

/** Track two touching fingers; report how far apart they are, or 0. */
function fingers() {
  const down = new Map<number, { x: number; y: number }>();
  const spread = () => {
    if (down.size !== 2) return 0;
    const [a, b] = [...down.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  return {
    set(event: PointerEvent) {
      if (event.pointerType === 'touch')
        down.set(event.pointerId, { x: event.clientX, y: event.clientY });
    },
    drop(event: PointerEvent) {
      down.delete(event.pointerId);
    },
    has: (event: PointerEvent) => down.has(event.pointerId),
    spread,
  };
}

// The journey owns the progress and every input that moves it; split it no further.
// eslint-disable-next-line max-lines-per-function
export function journey(
  dialog: HTMLDialogElement,
  way: Way,
  view: () => Approach | undefined,
): Journey {
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t = 1,
    frame = 0,
    idle = 0,
    flying = false,
    // A flight that settles after a pause; a further wheel step or pinch takes over from it.
    settling = false;
  function show(next: number) {
    t = Math.max(0, Math.min(1, next));
    dialog.classList.toggle('neb-passage', t < 1);
    dialog.style.setProperty('--neb-open', String(ease((t - 0.25) / 0.75)));
    way.at(t);
    view()?.at(t);
  }
  function close() {
    cancelAnimationFrame(frame);
    clearTimeout(idle);
    if (dialog.open) dialog.close();
  }
  function fly(goal: number, whole: number, settle = false) {
    cancelAnimationFrame(frame);
    clearTimeout(idle);
    settling = settle;
    if (still()) {
      show(goal);
      if (goal <= 0) close();
      return;
    }
    flying = true;
    dialog.classList.add('neb-flying');
    const from = t,
      start = performance.now();
    const length = Math.max(1, Math.abs(goal - from) * whole);
    function step(now: number) {
      if (!dialog.open) return;
      const u = Math.min(1, (now - start) / length);
      show(from + (goal - from) * u);
      if (u < 1) {
        frame = requestAnimationFrame(step);
        return;
      }
      land();
      if (goal <= 0) close();
    }
    frame = requestAnimationFrame(step);
  }
  function land() {
    flying = settling = false;
    dialog.classList.remove('neb-flying');
  }
  /** Zoom along the way by `by`, taking over from a settling flight. */
  function steer(by: number) {
    if (flying && settling) {
      cancelAnimationFrame(frame);
      land();
    }
    if (!flying) scrub(by);
  }
  function scrub(by: number) {
    show(t + by);
    if (t <= 0) {
      close();
      return;
    }
    clearTimeout(idle);
    if (t < 1)
      idle = window.setTimeout(() => {
        fly(t < TURN ? 0 : 1, t < TURN ? DEPART : ARRIVE, true);
      }, SETTLE);
  }
  function leave() {
    // Still at the place it is entered from, while it loads: there is nothing to fly out of.
    if (t > 0) fly(0, DEPART);
    else close();
  }
  /** Whether a zoom by `out` (positive is out) moves along the way rather than the orbit. */
  function along(out: number) {
    if (dialog.classList.contains('neb-filming')) return false;
    if (flying) return true;
    return t < 1 || (out > 0 && view()?.farthest() !== false);
  }
  dialog.addEventListener(
    'wheel',
    (event) => {
      const out = wheelPixels(event);
      if (!along(out)) return;
      event.preventDefault();
      event.stopPropagation();
      steer(-out * WHEEL);
    },
    { capture: true, passive: false },
  );
  const touch = fingers();
  let apart = 0;
  dialog.addEventListener(
    'pointerdown',
    (event) => {
      touch.set(event);
      apart = touch.spread();
    },
    { capture: true },
  );
  dialog.addEventListener(
    'pointermove',
    (event) => {
      if (!touch.has(event)) return;
      touch.set(event);
      const now = touch.spread();
      if (!apart || !now) {
        apart = now;
        return;
      }
      // Fingers closing together zoom out.
      const out = Math.log(apart / now);
      apart = now;
      if (!along(out)) return;
      event.stopPropagation();
      steer(-out * PINCH);
    },
    { capture: true },
  );
  for (const type of ['pointerup', 'pointercancel'] as const)
    dialog.addEventListener(
      type,
      (event) => {
        touch.drop(event);
        apart = touch.spread();
      },
      { capture: true },
    );
  dialog.addEventListener('cancel', (event) => {
    if (event.defaultPrevented) return;
    event.preventDefault();
    leave();
  });
  dialog.addEventListener(
    'close',
    () => {
      cancelAnimationFrame(frame);
      clearTimeout(idle);
      way.end();
    },
    { once: true },
  );
  return {
    arrive(ready) {
      keepAsking(dialog);
      if (still()) return;
      show(0);
      dialog.classList.add('neb-flying');
      void ready.then(
        () => {
          if (dialog.open) fly(1, ARRIVE);
        },
        () => {
          if (dialog.open) show(1);
        },
      );
    },
    leave,
  };
}
