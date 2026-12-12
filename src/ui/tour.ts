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
import './tour.css';

const KEY = 'histeclipse.toured';

/**
 * One pointer: the first of its targets on screen, a question a newcomer might have, and how
 * this control answers it, in everyday words rather than the site's or a field's own terms.
 */
export interface TourStop {
  /** Selectors, in order of preference; a stop with none on screen is passed over. */
  readonly targets: readonly string[];
  /** A question the control answers, as a visitor would ask it. */
  readonly title: string;
  /** How to get the answer, naming the buttons as they read on screen. */
  readonly text: string;
  /** One thing to do now, to see it work. */
  readonly try?: string;
}

/** Dates first, then the top's tools and views, then the rail at the side. */
const TOUR_STOPS: readonly TourStop[] = [
  {
    targets: ['.time-scale'],
    title: 'How far back in time can I go?',
    text:
      'All the way to the birth of the Earth. These buttons set how much of the past the bar ' +
      'below covers: Industrial era is the last 270 years; Holocene the 11,700 years since the ' +
      'last ice age ended; Ice ages the last 2.6 million years; 540 Myr (million years) the age ' +
      'of animals; and 4.6 Gyr (billion years) the whole life of the planet. That far back, ' +
      'the bar counts years ago, and Ma means a million years ago.',
    try:
      'After the tour, tap Ice ages and drag the bar to near its right end, about 20,000 ' +
      'years ago, then turn the globe to the north: ice covered much of North America and Europe.',
  },
  {
    targets: ['.history-track:not(.cycle-track)'],
    title: 'What did the world look like back then?',
    text:
      'Drag along this bar to move through time: the globe and the notes beside it change to ' +
      'show that moment. ▶ lets the years run by themselves. − shows more time on the bar and ' +
      '+ less, for a closer look at a few years.',
    try: 'Press ▶ and watch the years go by.',
  },
  {
    targets: ['.timeline'],
    title: 'What happened in a particular year?',
    text:
      'Type a year in the box and press Enter. ‹ and › step one year back or forward, and ⇅ ' +
      'opens a wheel to spin to a year. Beside it, CE (the same as AD) switches to BCE for the ' +
      'years before year 1, also called BC.',
    try: 'Type 1900 and press Enter, then press ▶ to watch the world change since then.',
  },
  {
    targets: ['.hud-tools'],
    title: 'Where do I start?',
    text:
      'Explore lists ready-made places to visit, grouped by subject (space, the Earth, life, ' +
      'people) with the questions each one answers. Layers picks what is drawn on the globe, ' +
      'such as temperatures, ocean currents, volcanoes or empires. Animals follows an animal’s ' +
      'family back through time. Search finds a place, an event or a word.',
    try:
      'Open Explore: each place in it lists the questions it answers, such as “What did an ' +
      'ancient eclipse look like?”',
  },
  {
    targets: ['.viewpoints'],
    title: 'What would I see from somewhere else?',
    text:
      'Orbit lets you spin the Earth freely, as from space. Moon from Earth shows the Moon as ' +
      'it looked from the ground that day. Earth from Moon and Earthrise put you on the Moon, ' +
      'looking back home. Sky shows the sky above you at that moment, day or night, with the ' +
      'stars where people saw them then.',
    try: 'Tap Sky and drag to look around. By day the stars are faint, as they are outside.',
  },
  {
    targets: ['.zoom-parts'],
    title: 'How big is our corner of space?',
    text:
      'Slide to move away from the Earth: past the Moon, out to the planets circling the Sun, ' +
      'and on beyond Neptune to the icy belt at the edge. The names jump straight to each ' +
      'distance; + and − move in or out a step.',
    try: 'Tap Planets to see where the Earth is among its neighbours.',
  },
  {
    targets: ['.rail-icons'],
    title: 'What else can I show?',
    text:
      'Each icon here adds something to the view: spacecraft, eclipses, volcanoes, empires, ' +
      'warming, ocean currents and more. Tap one to switch it on, and again to switch it off; ' +
      'rest the pointer on an icon, or open the last one, All layers, to read the names. Why ' +
      'here? tells you what is at any spot ' +
      'you tap on the globe, and where that information comes from.',
    try: 'Switch on Eclipses: the year’s eclipses appear on the bar; pick one to see where the Moon’s shadow fell.',
  },
];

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

const MARGIN = 12;
/** How long a stop follows its control after it is shown. */
const SETTLE_MS = 1000;
const GAP = 12;

/**
 * Where the bubble goes beside `target`: under it when there is room, else above it, and
 * kept inside the window either way.
 */
export function placeBubble(
  target: { top: number; bottom: number; left: number; width: number },
  bubble: { width: number; height: number },
  view: { width: number; height: number },
): { left: number; top: number } {
  const below = target.bottom + GAP;
  const above = target.top - GAP - bubble.height;
  const fitsBelow = below + bubble.height <= view.height - MARGIN;
  const top =
    fitsBelow || above < MARGIN ? Math.min(below, view.height - MARGIN - bubble.height) : above;
  const centred = target.left + target.width / 2 - bubble.width / 2;
  const left = Math.min(Math.max(centred, MARGIN), view.width - MARGIN - bubble.width);
  return { left: Math.max(left, MARGIN), top: Math.max(top, MARGIN) };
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
  return { root, title, text, tryIt, count, back, next, close };
}

/** Put what `stop` says in the bubble. */
function say(bubble: Bubble, stop: TourStop): void {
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

export function createTour(
  within: ParentNode,
  storage: Storage | null = localStorageOrNull(),
  stops: readonly TourStop[] = TOUR_STOPS,
): Tour {
  const ring = element('div', { class: 'tour-ring', 'aria-hidden': 'true' });
  ring.hidden = true;
  const bubble = bubbleParts();
  const replay = element('button', { type: 'button', class: 'tour-replay' }, 'Show me around');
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
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') stop();
  };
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
    say(bubble, current);
    bubble.count.textContent = `${String(index + 1)} of ${String(shown.length)}`;
    bubble.back.hidden = nextOnScreen(index - 1, -1) === -1;
    bubble.next.textContent = nextOnScreen(index + 1, 1) === -1 ? 'Done' : 'Next';
    if (target !== null) watch.observe(target);
    place();
    settling.follow();
  }

  function start(focus = false): void {
    shown = stops.filter((each) => onScreen(within, each.targets) !== null);
    if (shown.length === 0) return;
    bubble.root.hidden = false;
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', place);
    show(0);
    if (focus) bubble.next.focus();
  }

  function stop(): void {
    if (!open()) return;
    bubble.root.hidden = true;
    ring.hidden = true;
    watch.disconnect();
    settling.cancel();
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', place);
    remember(storage);
  }

  bubble.next.addEventListener('click', () => {
    show(at + 1);
  });
  bubble.back.addEventListener('click', () => {
    show(at - 1, -1);
  });
  bubble.close.addEventListener('click', stop);
  replay.addEventListener('click', () => {
    start(true);
  });

  return {
    elements: [ring, bubble.root],
    replay,
    start,
    stop,
    startIfFirstVisit: (firstVisit) => {
      if (firstVisit && !seenBefore(storage)) start();
    },
  };
}

/**
 * Put the tour on the page under `root`, its replay button in `line`, and start it on a first,
 * bare visit once the page has loaded and drawn: the rail and the bottom bar come in after the
 * page is laid out, and a stop measured before then would ring the wrong place, or be passed over.
 */
export function mountTour(root: HTMLElement, line: HTMLElement, firstVisit: boolean): Tour {
  const tour = createTour(root);
  root.append(...tour.elements);
  line.append(tour.replay);
  const begin = (): void => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        tour.startIfFirstVisit(firstVisit);
      });
    });
  };
  if (document.readyState === 'complete') begin();
  else window.addEventListener('load', begin, { once: true });
  return tour;
}
