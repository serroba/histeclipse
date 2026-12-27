/**
 * The zoom rail's named stops (#980): a button for each, at its place on the track, and the one
 * the view has reached marked. On a short track two stops can lie closer than a label is tall
 * ("Planets" and "Saturn" overlapped on a 390 × 664 phone), so their labels are spread apart,
 * each kept as near its own place as the room allows.
 */

import { element } from './dom';
import { REACHED } from './railScale';

/** A stop as the rail gives it: its distance and words, and its place along the track (0–1). */
export interface PlacedStop {
  readonly distance: number;
  /** Marked from here on the way out; `REACHED` of its distance unless said. */
  readonly reached?: number;
  readonly priority?: number;
  readonly label: string;
  readonly compactLabel?: string;
  readonly title: string;
  readonly at: number;
}

/**
 * Tops (px, nearest first, in order) spread so that no two are nearer than `gap`, within
 * `height`: pushed down where crowded, then back up from the bottom where that ran over.
 */
export function spreadTops(tops: readonly number[], gap: number, height: number): number[] {
  let above = -Infinity;
  const down = tops.map((top) => (above = Math.max(top, above + gap)));
  let below = height + gap;
  return down
    .reverse()
    .map((top) => (below = Math.max(0, Math.min(top, below - gap))))
    .reverse();
}

/**
 * Of places along the track (nearest first), the one between the nearest neighbours: never the
 * first or the last, which say where the track begins and ends, nor any of `keep`. -1 with none
 * between.
 */
export function mostCrowded(
  places: readonly number[],
  keep: number | readonly number[] = -1,
  priorities: readonly number[] = [],
): number {
  const kept = typeof keep === 'number' ? [keep] : keep;
  let crowded = -1;
  let narrowest = Infinity;
  for (let k = 1; k < places.length - 1; k += 1) {
    if (kept.includes(k)) continue;
    // All rail positions are fractions, so smaller priorities yield first.
    const span = (priorities[k] ?? 0) + (places[k + 1] ?? 0) - (places[k - 1] ?? 0);
    if (span < narrowest) [crowded, narrowest] = [k, span];
  }
  return crowded;
}

interface Anchor {
  rail: number;
  track: number;
}

/** The visible labels move apart on a short screen. Interpolate between their actual
 * centres, in both directions, so the thumb and a tap beside a name agree. */
function trackScale(points: Anchor[]) {
  // The two ends are fixed, including when a nearby label is pushed to the very end.
  const anchors = points.filter(
    ({ rail, track }) => rail > 0 && rail < 1 && track > 0 && track < 1,
  );
  function interpolate(value: number, from: keyof Anchor, to: keyof Anchor) {
    let left = { rail: 0, track: 0 };
    let right = { rail: 1, track: 1 };
    for (const point of anchors) {
      if (point[from] >= value) {
        right = point;
        break;
      }
      left = point;
    }
    const share = (value - left[from]) / (right[from] - left[from]);
    return left[to] + share * (right[to] - left[to]);
  }
  return {
    toTrack: (rail: number) => interpolate(rail, 'rail', 'track'),
    fromTrack: (track: number) => interpolate(track, 'track', 'rail'),
  };
}

interface StopButton {
  readonly stop: PlacedStop;
  readonly button: HTMLButtonElement;
}

/**
 * The stops whose names fit `room`: both ends, the stop the view is at and the next one out
 * (#1915), then the rest by their priority and their room. Where even those are too many, the
 * next one out gives way before the others.
 */
function thinned(shown: readonly StopButton[], room: number): StopButton[] {
  const named = [...shown];
  while (room >= 3 && named.length > room) {
    const at = named.findIndex(({ button }) => button.getAttribute('aria-pressed') === 'true');
    const places = named.map(({ stop }) => stop.at);
    const priorities = named.map(({ stop }) => stop.priority ?? 0);
    const beside = mostCrowded(places, [at, at + 1], priorities);
    const left = beside === -1 ? mostCrowded(places, at, priorities) : beside;
    if (left === -1) break;
    named.splice(left, 1);
  }
  return named;
}

function labelTops(named: StopButton[], height: number, gap: number, first: number): number[] {
  // Until the track is measured, each label sits at its share of the track.
  if (height === 0) return [];
  return spreadTops(
    named.map(({ stop }) => Math.max(first, stop.at * height)),
    gap,
    height,
  );
}

/** A name as it is drawn: its centre from the track's top and its width, px. */
export interface DrawnName {
  readonly top: number;
  readonly width: number;
}

/** Where the distance is written: px from the track's top, and from the names' edge. */
export interface ReadingPlace {
  readonly top: number;
  readonly inset: number;
}

/**
 * The distance's place for a knob `knob` px down the track (#2337): on the knob's line, beside
 * it. Where a name is within `reach` of that line the two would overlap, so the distance takes
 * the name's line, on its far side.
 */
export function readingPlace(
  knob: number,
  names: readonly DrawnName[],
  reach: number,
): ReadingPlace {
  let nearest: DrawnName | undefined;
  for (const name of names) {
    const apart = Math.abs(name.top - knob);
    if (apart <= reach && (nearest === undefined || apart < Math.abs(nearest.top - knob)))
      nearest = name;
  }
  return nearest === undefined
    ? { top: knob, inset: 0 }
    : { top: nearest.top, inset: nearest.width + 4 };
}

/** The names as placed. Measured once for the lot: nothing is read as the knob moves. */
function drawnNames(named: readonly StopButton[], tops: readonly number[]): DrawnName[] {
  return named.flatMap(({ button }, k) => {
    const top = tops.at(k);
    return top === undefined ? [] : [{ top, width: button.offsetWidth }];
  });
}

export interface ZoomStops {
  readonly scale: ReturnType<typeof trackScale>;
  /** Where the distance goes for a knob at `track`, 0–1 down the track as it is drawn. */
  reading(track: number): ReadingPlace;
  /** Draw these stops, for the body in focus. */
  place(stops: readonly PlacedStop[]): void;
  /** Mark the stop the view is at, or has passed on the way out. */
  mark(distance: number): void;
}

export function createZoomStops(
  track: HTMLElement,
  onZoom: (stop: PlacedStop) => void,
  onLayout?: () => void,
): ZoomStops {
  const touch = window.matchMedia('(pointer: coarse)');
  const compact = window.matchMedia('(max-width: 600px) and (pointer: coarse)');
  let scale = trackScale([]);
  let shown: StopButton[] = [];
  let drawn: DrawnName[] = [];
  let tall = 0;
  /** Lay the labels out for the track's height: spread where they would overlap. */
  function layOut(): void {
    const height = track.clientHeight;
    // Keep thinning the most crowded places first on short screens. Keep both ends and
    // the current stop, so the track still says where we are and how far we can go.
    // Touch targets extend beside + and −. Leave 16px at the top so the first
    // 44px button clears Inside Earth, which ends 6px above the track.
    const gap = touch.matches ? 44 : 28;
    const first = touch.matches ? 16 : 0;
    const room = touch.matches ? 1 + Math.floor((height - first) / gap) : Math.floor(height / gap);
    const named = thinned(shown, room);
    for (const entry of shown) entry.button.hidden = !named.includes(entry);
    const tops = labelTops(named, height, gap, first);
    // When the names still won't fit, keep them available to screen readers without
    // letting invisible buttons intercept taps on the scene.
    const crowded = room < named.length;
    track.toggleAttribute('data-crowded', crowded);
    const anchors: Anchor[] = [];
    for (const [k, { stop, button }] of named.entries()) {
      const top = tops.at(k);
      if (stop.compactLabel !== undefined)
        button.textContent = compact.matches ? stop.compactLabel : stop.label;
      if (!crowded && top !== undefined) {
        anchors.push({ rail: stop.at, track: top / height });
      }
      button.style.top = top === undefined ? `${String(stop.at * 100)}%` : `${String(top)}px`;
    }
    scale = trackScale(anchors);
    tall = height;
    drawn = crowded ? [] : drawnNames(named, tops);
    onLayout?.();
  }
  touch.addEventListener('change', layOut);
  compact.addEventListener('change', layOut);
  new ResizeObserver(layOut).observe(track);
  return {
    get scale() {
      return scale;
    },
    reading(trackPosition) {
      const knob = Math.max(0, Math.min(1, trackPosition)) * tall;
      // A name's box is 28px tall and the distance up to two lines: nearer than this they touch.
      return readingPlace(knob, drawn, touch.matches ? 28 : 18);
    },
    place(stops) {
      for (const { button } of shown) button.remove();
      shown = stops.map((stop) => {
        const button = element(
          'button',
          {
            type: 'button',
            class: 'zoom-stop',
            title: stop.title,
            'aria-label': `Zoom to ${stop.title}`,
          },
          stop.label,
        );
        button.addEventListener('click', () => {
          onZoom(stop);
        });
        track.append(button);
        return { stop, button };
      });
      layOut();
    },
    mark(distance) {
      const reached = shown
        .filter(({ stop }) => distance >= (stop.reached ?? stop.distance * REACHED))
        .at(-1);
      if (reached?.button.getAttribute('aria-pressed') === 'true') return;
      for (const entry of shown)
        entry.button.setAttribute('aria-pressed', String(entry === reached));
      if (shown.some(({ button }) => button.hidden === true)) layOut();
    },
  };
}
