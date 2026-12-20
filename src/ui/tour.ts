/**
 * A first visit's tour: a few pointers, one at a time, to the controls a newcomer needs
 * first — the years along the bottom, the tools and views along the top, and the rail at the
 * right. Each asks a question a newcomer might have and says, in everyday words, how that control
 * answers it, with one thing to try (#1568). It never blocks the page: each pointer rings its
 * control, and the visitor can try it while the tour waits.
 *
 * That it has been seen is remembered in this browser's own storage (as the welcome is,
 * #724), never in a cookie: nothing is sent anywhere, and it says nothing about who visited.
 * Without storage (private windows) it shows again on each bare visit.
 */

import { element } from './dom';
import { uiIcon } from './icons';
import './tour.css';
import { placeBubble } from './tourPlace';
import { TOUR_STOPS, type TourStop } from './tourStops';

export type { TourStop } from './tourStops';

const KEY = 'histeclipse.toured';

function seenBefore(storage: Storage | null): boolean {
  try {
    return storage?.getItem(KEY) === 'yes';
  } catch {
    return false;
  }
}

function remember(storage: Storage | null): void {
  try {
    storage?.setItem(KEY, 'yes');
  } catch {
    // Storage blocked: the tour offers itself again next time, which is harmless.
  }
}

function localStorageOrNull(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The first of `selectors` on screen under `within`, or null. */
function onScreen(within: ParentNode, selectors: readonly string[]): HTMLElement | null {
  for (const selector of selectors) {
    for (const found of within.querySelectorAll<HTMLElement>(selector)) {
      const box = found.getBoundingClientRect();
      if (box.width > 0 && box.height > 0) return found;
    }
  }
  return null;
}

/** The first of `stops` from `index`, going by `step`, whose control is on screen now; or -1. */
function firstOnScreen(
  within: ParentNode,
  stops: readonly TourStop[],
  index: number,
  step: 1 | -1,
): number {
  for (let found = index; found >= 0 && found < stops.length; found += step) {
    const stop = stops[found];
    if (stop !== undefined && onScreen(within, stop.targets) !== null) return found;
  }
  return -1;
}

/** How long a stop follows its control after it is shown. */
const SETTLE_MS = 1000;

/**
 * The stops whose controls are on screen. The welcome steps aside first, or the controls it
 * hides would not count (#1917); with none to show, it stays.
 */
function onScreenStops(
  within: ParentNode,
  stops: readonly TourStop[],
  welcome: HTMLElement | null,
): TourStop[] {
  welcome?.classList.add('tour-waiting');
  const shown = stops.filter((each) => onScreen(within, each.targets) !== null);
  if (shown.length === 0) welcome?.classList.remove('tour-waiting');
  return shown;
}

/** "2 of 5": where `index` stands among the stops whose control is on screen now (#1593). */
function countOf(within: ParentNode, stops: readonly TourStop[], index: number): string {
  const here = stops.filter((each, at) => at === index || onScreen(within, each.targets) !== null);
  const stop = stops[index];
  return `${String(stop === undefined ? 0 : here.indexOf(stop) + 1)} of ${String(here.length)}`;
}

export interface Tour {
  /** The ring and the bubble, to put on the page once. */
  readonly elements: readonly HTMLElement[];
  /** A button that takes the tour again. */
  readonly replay: HTMLButtonElement;
  /** Begin at the first stop; `focus` moves the keyboard to it (when asked for, not on arrival). */
  start(focus?: boolean): void;
  /** End it, remembering it has been seen. */
  stop(): void;
  /** Start it if this is a first, bare visit never toured before. */
  startIfFirstVisit(firstVisit: boolean): void;
}

/** The bubble's parts: what it says, and its buttons. */
interface Bubble {
  readonly root: HTMLElement;
  readonly title: HTMLElement;
  readonly text: HTMLElement;
  readonly tryIt: HTMLElement;
  readonly count: HTMLElement;
  readonly back: HTMLButtonElement;
  readonly next: HTMLButtonElement;
  readonly close: HTMLButtonElement;
  /** Said to a screen reader at each stop, as the bubble opens without taking the focus (#1593). */
  readonly said: HTMLElement;
}

function bubbleParts(): Bubble {
  const title = element('h2', { class: 'tour-title', id: 'tour-title' });
  const text = element('p', { class: 'tour-text' });
  const tryIt = element('p', { class: 'tour-try' });
  const count = element('span', { class: 'tour-count' });
  const back = element('button', { type: 'button', class: 'tour-back' }, 'Back');
  const next = element('button', { type: 'button', class: 'tour-next' }, 'Next');
  const close = element(
    'button',
    { type: 'button', class: 'tour-close', 'aria-label': 'End the tour' },
    '×',
  );
  const root = element(
    'section',
    {
      class: 'tour',
      role: 'dialog',
      'aria-modal': 'false',
      'aria-labelledby': 'tour-title',
      'data-testid': 'tour',
    },
    close,
    title,
    text,
    tryIt,
    element('div', { class: 'tour-actions' }, count, back, next),
  );
  root.hidden = true;
  // A polite live region, not a status: the page's notices are its one status.
  const said = element('p', { class: 'visually-hidden', 'aria-live': 'polite' });
  return { root, title, text, tryIt, count, back, next, close, said };
}

/** Put what `stop` says in the bubble, `count` where it stands, and say it. */
function say(bubble: Bubble, stop: TourStop, count: string): void {
  bubble.count.textContent = count;
  bubble.said.textContent = `Tour, ${count}: ${stop.title}`;
  bubble.title.textContent = stop.title;
  bubble.text.textContent = stop.text;
  bubble.tryIt.textContent = stop.try === undefined ? '' : `Try it: ${stop.try}`;
  bubble.tryIt.hidden = stop.try === undefined;
}

const px = (value: number): string => `${String(value)}px`;

/** Ring `target`, and put the bubble beside it. */
function pointAt(target: HTMLElement, ring: HTMLElement, bubble: HTMLElement): void {
  const box = target.getBoundingClientRect();
  ring.hidden = box.width === 0 && box.height === 0;
  // A little round the control, but kept inside the window, as a control at its edge is.
  const left = Math.max(box.left - 4, 2);
  const top = Math.max(box.top - 4, 2);
  ring.style.left = px(left);
  ring.style.top = px(top);
  ring.style.width = px(Math.min(box.right + 4, window.innerWidth - 2) - left);
  ring.style.height = px(Math.min(box.bottom + 4, window.innerHeight - 2) - top);
  const spot = placeBubble(
    box,
    { width: bubble.offsetWidth, height: bubble.offsetHeight },
    { width: window.innerWidth, height: window.innerHeight },
  );
  bubble.style.left = px(spot.left);
  bubble.style.top = px(spot.top);
}

/**
 * For a moment after each stop, `place` again each frame while `open`: the control may still be
 * moving as the page settles (a bar sliding in), which no resize tells of.
 */
function follower(place: () => void, open: () => boolean): { follow(): void; cancel(): void } {
  let frame = 0;
  const cancel = (): void => {
    cancelAnimationFrame(frame);
  };
  return {
    follow: () => {
      const until = performance.now() + SETTLE_MS;
      const step = (): void => {
        place();
        if (open() && performance.now() < until) frame = requestAnimationFrame(step);
      };
      cancel();
      frame = requestAnimationFrame(step);
    },
    cancel,
  };
}

/** The bubble's buttons, and the replay, to what they do: `at`, the stop shown. */
function wire(
  bubble: Bubble,
  replay: HTMLButtonElement,
  tour: {
    readonly at: () => number;
    readonly show: (index: number, step?: 1 | -1) => void;
    readonly stop: () => void;
    readonly start: (focus?: boolean) => void;
  },
): void {
  bubble.next.addEventListener('click', () => {
    tour.show(tour.at() + 1);
  });
  bubble.back.addEventListener('click', () => {
    tour.show(tour.at() - 1, -1);
  });
  bubble.close.addEventListener('click', tour.stop);
  replay.addEventListener('click', () => {
    tour.start(true);
  });
}

/** What a visitor can press. */
export const CONTROLS = 'button, a[href], input, select, summary, [role="button"]';

/**
 * Whether pressing `control` takes the visitor somewhere of their own (#1593): anything but the
 * control the tour rings, or one of its buttons that opens a panel or the full view over it. The
 * tour then steps aside rather than cover what they opened.
 */
export function leadsElsewhere(control: Element, ringed: Element | null): boolean {
  if (ringed?.contains(control) !== true) return true;
  return (
    control.hasAttribute('aria-controls') ||
    control.hasAttribute('aria-haspopup') ||
    control.classList.contains('full-view')
  );
}

/**
 * The page-wide listeners an open tour keeps, added and taken away together: Escape, a resize,
 * and a press on any control outside the bubble.
 */
function pageListeners(
  bubble: HTMLElement,
  on: {
    readonly escape: () => void;
    readonly resize: () => void;
    readonly press: (control: Element) => void;
  },
): { on(): void; off(): void } {
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') on.escape();
  };
  const onResize = (): void => {
    on.resize();
  };
  const onPress = (event: Event): void => {
    const pressed = event.target instanceof Element ? event.target.closest(CONTROLS) : null;
    if (pressed !== null && !bubble.contains(pressed)) on.press(pressed);
  };
  return {
    on: () => {
      document.addEventListener('keydown', onKey);
      window.addEventListener('resize', onResize);
      // Before the press acts, so the tour is gone before a panel opens under it.
      document.addEventListener('click', onPress, true);
    },
    off: () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('click', onPress, true);
    },
  };
}

/**
 * "Show me around", to take the tour again. On the narrowest phones its words would wrap onto a
 * line of their own under Sources and About here: there a ringed question mark stands for them,
 * the words kept as its name (#1636).
 */
function replayButton(): HTMLButtonElement {
  return element(
    'button',
    { type: 'button', class: 'tour-replay', title: 'Show me around' },
    uiIcon('tour', 14),
    element('span', { class: 'tour-replay-words' }, 'Show me around'),
  );
}

/**
 * The tour; `welcome`, the first visit's welcome line, waits while it runs and comes back when the
 * visitor ends it (#1593), rather than two "start here"s at once.
 */
export function createTour(
  within: ParentNode,
  storage: Storage | null = localStorageOrNull(),
  stops: readonly TourStop[] = TOUR_STOPS,
  welcome: HTMLElement | null = null,
): Tour {
  const ring = element('div', { class: 'tour-ring', 'aria-hidden': 'true' });
  ring.hidden = true;
  const bubble = bubbleParts();
  const replay = replayButton();
  const open = (): boolean => bubble.root.hidden === false;

  // The stops on screen at the start; the page may change as the visitor tries things (another
  // span hides the date box and the views), so each finds its control again, or is passed over.
  let shown: readonly TourStop[] = [];
  let at = 0;
  let target: HTMLElement | null = null;
  const place = (): void => {
    if (target !== null && open()) pointAt(target, ring, bubble.root);
  };
  const settling = follower(place, open);
  const watch = new ResizeObserver(place);
  const listeners = pageListeners(bubble.root, {
    escape: stop,
    resize: place,
    press: (control) => {
      // Its own control pressed (a Try it) may move it, as the bar does when ▶ adds its notes.
      if (leadsElsewhere(control, target)) end(false);
      else settling.follow();
    },
  });
  const nextOnScreen = (index: number, step: 1 | -1): number =>
    firstOnScreen(within, shown, index, step);

  function show(wanted: number, step: 1 | -1 = 1): void {
    const index = nextOnScreen(wanted, step);
    const current = shown[index];
    if (current === undefined) {
      if (step === 1) stop();
      return;
    }
    watch.disconnect();
    at = index;
    target = onScreen(within, current.targets);
    say(bubble, current, countOf(within, shown, index));
    bubble.back.hidden = nextOnScreen(index - 1, -1) === -1;
    bubble.next.textContent = nextOnScreen(index + 1, 1) === -1 ? 'Done' : 'Next';
    if (target !== null) watch.observe(target);
    place();
    settling.follow();
  }

  function start(focus = false): void {
    shown = onScreenStops(within, stops, welcome);
    if (shown.length === 0) return;
    bubble.root.hidden = false;
    listeners.on();
    show(0);
    if (focus) bubble.next.focus();
  }

  /** End it, remembered; `welcomeBack` when the visitor ended it, not when they went elsewhere. */
  function end(welcomeBack: boolean): void {
    if (!open()) return;
    bubble.root.hidden = true;
    ring.hidden = true;
    bubble.said.textContent = '';
    watch.disconnect();
    settling.cancel();
    listeners.off();
    if (welcomeBack) welcome?.classList.remove('tour-waiting');
    remember(storage);
  }
  function stop(): void {
    end(true);
  }

  wire(bubble, replay, { at: () => at, show, stop, start });

  return {
    elements: [ring, bubble.root, bubble.said],
    replay,
    start,
    stop,
    startIfFirstVisit: (firstVisit) => {
      if (firstVisit && !seenBefore(storage)) start();
    },
  };
}
