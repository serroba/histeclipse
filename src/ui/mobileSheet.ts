import { element } from './dom';
import './mobileSheet.css';

const positions = ['map', 'half', 'full'] as const;
export type SheetPosition = (typeof positions)[number];
type Heights = Record<SheetPosition, number>;
const phone = '(max-width: 760px), (max-height: 500px) and (max-width: 1024px)';

/** Whether cards open as a sheet over the globe's lower half, as on phones, not beside it. */
export function cardsAreSheets(): boolean {
  return window.matchMedia(phone).matches;
}

/** Switch only at a breakpoint. Rotating a phone keeps its position and scroll offset. */
export function responsiveSheet(mount: (mobile: boolean) => () => void): void {
  const media = window.matchMedia(phone);
  let unmount = mount(media.matches);
  media.addEventListener('change', () => {
    unmount();
    unmount = mount(media.matches);
  });
}

function step(at: SheetPosition, up: boolean): SheetPosition {
  const index = positions.indexOf(at) + (up ? 1 : -1);
  return positions[index] ?? at;
}

export function snap(
  at: SheetPosition,
  heights: Heights,
  height: number,
  speed: number,
): SheetPosition {
  const nearest = positions.reduce((a, b) =>
    Math.abs(heights[a] - height) < Math.abs(heights[b] - height) ? a : b,
  );
  // A flick advances at least one stop. A long pull can cross both.
  if (Math.abs(speed) <= 0.5) return nearest;
  const next = step(at, speed < 0);
  if (speed < 0 ? heights[nearest] > heights[next] : heights[nearest] < heights[next])
    return nearest;
  return next;
}

interface Sheet {
  root: HTMLElement;
  handle: HTMLElement;
  /** No stops when the same controls sit outside a sheet on wide screens. */
  heights: () => Heights | null;
  position: () => SheetPosition;
  settle: (where: SheetPosition) => void;
  /**
   * The handle holds buttons of its own (the Galaxy's row of topics): the pointer is held only
   * once it has moved, so a tap still reaches the button under it.
   */
  late?: boolean;
}

/** Pull a sheet by its handle between its three heights. */
export function dragSheet({ root, handle, heights, position, settle, late = false }: Sheet): void {
  let start: { y: number; t: number; height: number; stops: Heights; id: number } | undefined;
  let moved = false;
  let skipClick = false;
  let last = { y: 0, t: 0, speed: 0 };
  handle.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    const stops = heights();
    if (!stops) return;
    moved = false;
    skipClick = false;
    const y = e.clientY,
      t = e.timeStamp;
    start = {
      y,
      t,
      height: root.getBoundingClientRect().height,
      stops,
      id: e.pointerId,
    };
    last = { y, t, speed: 0 };
    if (!late) handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('pointermove', (e) => {
    if (start?.id !== e.pointerId) return;
    const dy = e.clientY - start.y;
    if (!moved && Math.abs(dy) < 7) return;
    if (!moved && late) handle.setPointerCapture(e.pointerId);
    moved = true;
    const { map, full } = start.stops;
    root.dataset['sheet'] = 'dragging';
    root.style.height = String(Math.max(map, Math.min(full, start.height - dy))) + 'px';
    const dt = e.timeStamp - last.t;
    if (dt > 0) last = { y: e.clientY, t: e.timeStamp, speed: (e.clientY - last.y) / dt };
  });
  handle.addEventListener('pointerup', (e) => {
    if (start?.id !== e.pointerId) return;
    if (moved) {
      const elapsed = e.timeStamp - start.t;
      const speed =
        elapsed < 250
          ? (last.y - start.y) / Math.max(1, elapsed)
          : e.timeStamp - last.t > 100
            ? 0
            : last.speed;
      settle(snap(position(), start.stops, start.height + start.y - last.y, speed));
      skipClick = true;
    } else if (e.pointerType === 'touch') {
      // A browser may suppress the compatibility click on a tap just after a flick.
      // Activate on release, ignoring a subsequent click from that same finger.
      const button = late && e.target instanceof Element ? e.target.closest('button') : handle;
      button?.click();
      skipClick = true;
    }
    start = undefined;
  });
  // The handle can move on release. Suppress the touch's native click before
  // it reaches a control now under the finger, such as Back to 2050 (#2461).
  handle.addEventListener(
    'touchend',
    (event) => {
      if (skipClick && event.cancelable) event.preventDefault();
    },
    { passive: false },
  );
  // The browser took the gesture for itself: a row scrolled sideways.
  handle.addEventListener('pointercancel', (e) => {
    if (start?.id !== e.pointerId) return;
    if (moved) settle(position());
    start = undefined;
  });
  handle.addEventListener('lostpointercapture', (e) => {
    // A touch starts captured by the button under the finger. When its parent takes
    // over the drag, the button's loss of capture bubbles up to the new handle.
    if (e.target !== handle || start?.id !== e.pointerId) return;
    if (moved) settle(position());
    start = undefined;
  });
  handle.addEventListener(
    'click',
    (e) => {
      if (skipClick && e.detail) e.stopImmediatePropagation();
      skipClick = false;
    },
    true,
  );
}

interface Options {
  root: HTMLElement;
  body: HTMLElement;
  clock: boolean;
  initial: SheetPosition;
  /** A named subject above the clock. Keep its name on the grip even in map view. */
  subject?: HTMLElement;
  card?: {
    header: HTMLElement;
    close: HTMLElement;
    expanded: (full: boolean) => void;
  };
  /**
   * What the sheet has to say while it is put away, if anything (#2403): its strip says that,
   * with where a tap leads under it, in place of its usual words.
   */
  line?: () => string | null;
}

/** Under a line on the strip: what a tap on it opens. */
const MORE = 'More about here ↑';

function stored(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function sizes(root: HTMLElement, clock: boolean): Heights {
  const map = clock ? 108 : 50;
  const style = getComputedStyle(root);
  const max = parseFloat(style.maxHeight);
  const ratio = parseFloat(style.getPropertyValue('--sheet-half')) || 0.48;
  const half =
    parseFloat(style.getPropertyValue('--sheet-half-height')) || window.innerHeight * ratio;
  const full = Math.max(map, Math.min(window.innerHeight * 0.85, max || Infinity));
  return { map, half: Math.max(map, Math.min(half, full)), full };
}

function controls(options: Options) {
  const { root, body, clock, card, subject } = options;
  const label = element('span', { class: 'sheet-label' });
  const handle = element(
    'button',
    {
      type: 'button',
      class: clock && !subject ? 'sheet-toggle deep-handle' : 'sheet-toggle',
      'aria-controls': body.id,
    },
    element('span', { class: 'sheet-grip', 'aria-hidden': 'true' }),
    label,
  );
  const size = element('button', { type: 'button', class: 'sheet-size', 'aria-controls': body.id });
  const head = element('div', { class: 'science-head' }, handle, size);
  if (subject) body.before(head);
  else root.prepend(head);
  const title = element('div', { class: 'sheet-title' });
  if (card) {
    head.append(card.close);
    head.after(title);
    title.append(card.header);
  }
  const folded = card ? 'Show evidence ↑' : clock ? 'Time and layers ↑' : 'Show panels ↑';
  const relabel = (position: SheetPosition): void => {
    const open = position !== 'map';
    if (subject) {
      label.replaceChildren(subject, open ? ' ↓' : ' ↑');
      handle.setAttribute(
        'aria-label',
        `${subject.textContent}: ${open ? 'Show map' : 'Show details'}`,
      );
      return;
    }
    says(handle, label, open ? 'Show map ↓' : folded, open ? null : (options.line?.() ?? null));
  };
  return { head, handle, size, title, labelPosition: relabel };
}

/** The strip's words: what a tap on it does, or the sheet's line with where a tap leads. */
function says(handle: HTMLElement, label: HTMLElement, words: string, line: string | null): void {
  handle.classList.toggle('says-line', line !== null);
  if (line === null) label.textContent = words;
  else if (line.includes('\n')) {
    // A comparison uses the second line for both values, keeping the same grip height.
    const [subject, ...values] = line.split('\n');
    label.replaceChildren(
      element('span', {}, subject ?? '', ' ↑ '),
      element(
        'span',
        { class: 'sheet-says' },
        ...values.map((value) => element('span', {}, value + ' ')),
      ),
    );
  } else label.replaceChildren(element('span', { class: 'sheet-says' }, line), MORE);
}

function preferenceKey(clock: boolean) {
  return clock ? 'histeclipse.mobile.time' : 'histeclipse.mobile.panels';
}

/** Keep the same chart nodes mounted in every position. Reading content keeps native scrolling. */
export function mobileSheet(options: Options): {
  dispose(): void;
  offerChart(): void;
  show(where: SheetPosition): void;
  /** The line the strip says has changed. */
  relabel(): void;
} {
  const { root, clock, initial, card, subject } = options;
  const key = subject ? 'histeclipse.mobile.bodies' : preferenceKey(clock);
  const saved = card ? null : stored(key);
  let chosen = saved !== null;
  let position = positions.find((p) => p === saved) ?? initial;
  let previous: SheetPosition = !card && stored(key + '.last') === 'full' ? 'full' : 'half';
  const { head, handle, size, title, labelPosition } = controls(options);
  const heights = () => sizes(root, clock);
  const relabel = () => {
    labelPosition(position);
  };
  function show(where: SheetPosition) {
    position = where;
    if (where !== 'map') previous = where;
    const open = where !== 'map';
    // Animate taps. After direct manipulation, leave the grip at its stop immediately
    // so a second swipe cannot start on chart content moving under the finger.
    root.toggleAttribute(
      'data-animate',
      root.hasAttribute('data-position') && root.dataset['sheet'] !== 'dragging',
    );
    root.dataset['position'] = where;
    root.dataset['sheet'] = open ? 'open' : 'folded';
    root.style.removeProperty('height');
    handle.setAttribute('aria-expanded', String(open));
    relabel();
    card?.expanded(where === 'full');
    size.textContent = where === 'full' ? 'Half view' : 'Expand';
    size.hidden = !open;
  }
  function settle(where: SheetPosition) {
    chosen = true;
    show(where);
    if (card) return;
    try {
      localStorage.setItem(key, where);
      localStorage.setItem(key + '.last', previous);
    } catch {
      // The session still remembers the position.
    }
  }
  show(position);
  const sheet = { root, handle, heights, position: () => position, settle };
  dragSheet({ ...sheet, handle: subject ? head : handle, late: !!subject });
  if (card) dragSheet({ ...sheet, handle: title });
  handle.addEventListener('click', () => {
    settle(position === 'map' ? previous : 'map');
  });
  size.addEventListener('click', () => {
    settle(position === 'full' ? 'half' : 'full');
  });
  handle.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    e.stopPropagation();
    settle(step(position, e.key === 'ArrowUp'));
  });
  return {
    show,
    relabel,
    offerChart() {
      if (!chosen && position === 'map') show('half');
    },
    dispose() {
      if (subject) options.body.prepend(subject);
      if (card) {
        title.replaceWith(card.header);
        card.header.append(card.close);
      }
      head.remove();
      root.removeAttribute('data-animate');
      delete root.dataset['position'];
      delete root.dataset['sheet'];
      root.style.removeProperty('height');
    },
  };
}
