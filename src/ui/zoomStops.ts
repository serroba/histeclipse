/**
 * The zoom rail's named stops (#980): a button for each, at its place on the track, and the one
 * the view has reached marked. On a short track two stops can lie closer than a label is tall
 * ("Planets" and "Saturn" overlapped on a 390 × 664 phone), so their labels are spread apart,
 * each kept as near its own place as the room allows.
 */

import { element } from './dom';

/** A stop as the rail gives it: its distance and words, and its place along the track (0–1). */
export interface PlacedStop {
  readonly distance: number;
  readonly label: string;
  readonly title: string;
  readonly at: number;
}

/** A label's height on the track, px: no two are nearer than this. */
const LABEL_GAP = 28;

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
 * first or the last, which say where the track begins and ends. -1 with none between.
 */
export function mostCrowded(places: readonly number[]): number {
  let crowded = -1;
  let narrowest = Infinity;
  for (let k = 1; k < places.length - 1; k += 1) {
    const span = (places[k + 1] ?? 0) - (places[k - 1] ?? 0);
    if (span < narrowest) [crowded, narrowest] = [k, span];
  }
  return crowded;
}

export interface ZoomStops {
  /** Draw these stops, for the body in focus. */
  place(stops: readonly PlacedStop[]): void;
  /** Mark the stop the view is at, or has passed on the way out. */
  mark(distance: number): void;
}

export function createZoomStops(track: HTMLElement, onZoom: (distance: number) => void): ZoomStops {
  let shown: { readonly stop: PlacedStop; readonly button: HTMLButtonElement }[] = [];
  /** Lay the labels out for the track's height: spread where they would overlap. */
  function layOut(): void {
    const height = track.clientHeight;
    // One name short of room (on a phone, or a laptop whose rail gives way to its layers'
    // icons): the name in the most crowded place is left out, so the others keep theirs, each
    // near its place, and the track's far end still says how far it goes (the Milky Way).
    const room = Math.floor(height / LABEL_GAP);
    const left = room === shown.length - 1 ? mostCrowded(shown.map(({ stop }) => stop.at)) : -1;
    const named = shown.filter((_, k) => k !== left);
    shown.forEach(({ button }, k) => {
      button.hidden = k === left;
    });
    // Unmeasured (not yet laid out), each at its share of the track.
    const tops =
      height > 0
        ? spreadTops(
            named.map(({ stop }) => stop.at * height),
            LABEL_GAP,
            height,
          )
        : [];
    // Too short a track for the names apart even so, or none at all: the names fade, still
    // there for a screen reader (on a touch screen they are labels, not targets); the buttons stay.
    track.toggleAttribute('data-crowded', height < LABEL_GAP * named.length);
    for (const [k, { stop, button }] of named.entries()) {
      const top = tops.at(k);
      button.style.top = top === undefined ? `${String(stop.at * 100)}%` : `${String(top)}px`;
    }
  }
  new ResizeObserver(layOut).observe(track);
  return {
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
          onZoom(stop.distance);
        });
        track.append(button);
        return { stop, button };
      });
      layOut();
    },
    mark(distance) {
      const reached = shown.filter(({ stop }) => distance >= stop.distance * 0.7).at(-1);
      for (const entry of shown)
        entry.button.setAttribute('aria-pressed', String(entry === reached));
    },
  };
}
