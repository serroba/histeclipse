/**
 * Contextual text (#391): the passages anchored where the reader is looking, at the moment
 * shown. A passage counts on the body in view, inside the disc the camera sees, nearer the
 * middle of the view and nearer the moment the better; one tied to the body alone (a moon's
 * story) counts as if halfway out. One two thousand years from the moment is not here. The
 * whys are left to the Sources list, which already has them. A mission counts only where its
 * craft came down (#716): tied to the Sun or Earth alone, a mission would crowd every view.
 */

import type { Anchor, Passage } from './passages';

/** Where the reader looks: the body, the point under the camera, how far off, and when. */
export interface Here {
  readonly body: string;
  readonly target: { readonly latitude: number; readonly longitude: number };
  /** The camera's distance from the body's centre, in its radii. */
  readonly distance: number;
  /** The astronomical year shown; null in deep time, which no passage reaches yet. */
  readonly year: number | null;
}

export interface Near {
  readonly passage: Passage;
  /** The anchor that brought it here. */
  readonly anchor: Anchor;
  readonly score: number;
}

/** Years a moment can be from a passage's own and still count half. */
const HALF_YEARS = 100;
/** Less than this and it is not here: some 1,900 years off at the middle of the view; 900 for
 * a passage tied to the body alone. */
const LEAST_FIT = 0.05;

const RADIANS = Math.PI / 180;

/** The angle between two points on a sphere, degrees. */
function apart(
  [lat, lon]: readonly [number, number],
  { latitude, longitude }: Here['target'],
): number {
  const cos =
    Math.sin(lat * RADIANS) * Math.sin(latitude * RADIANS) +
    Math.cos(lat * RADIANS) * Math.cos(latitude * RADIANS) * Math.cos((lon - longitude) * RADIANS);
  return Math.acos(Math.min(1, Math.max(-1, cos))) / RADIANS;
}

/** How far round the disc the camera sees reaches from the point under it, degrees. */
function seenFrom(here: Here): number {
  return Math.acos(1 / Math.max(1.0001, here.distance)) / RADIANS;
}

/** Whether a place on the body lies in the disc the camera sees. */
export function inView(place: Here['target'], here: Here): boolean {
  return apart([place.latitude, place.longitude], here.target) < seenFrom(here);
}

/** How well an anchor fits where and when the reader is: 0 (not here) to 1. */
function fit(anchor: Anchor, here: Here): number {
  if (anchor.body !== here.body) return 0;
  const seen = seenFrom(here);
  let place = 0.5;
  if (anchor.at !== undefined) {
    const off = apart(anchor.at, here.target);
    if (off >= seen) return 0;
    place = 1 - off / seen;
  }
  if (anchor.when === undefined) return place;
  if (here.year === null) return 0;
  const [from, to] = anchor.when;
  const gap = Math.max(0, from - here.year, here.year - to);
  return place / (1 + gap / HALF_YEARS);
}

/** The passages anchored here, best first, each by its best-fitting anchor. */
export function nearby(passages: readonly Passage[], here: Here, limit = 6): Near[] {
  return (
    passages
      // Nor the extinctions: their places are where the plates had them millions of years ago,
      // and this knows only years (#1210); nor the stories' fossil finds, placed as their rocks lay
      // (#1599), nor the human finds, shown on the ice ages' clock. Nor the animals, which are of no one place (#1436), nor the famous objects beyond
      // the Galaxy, which are of none on Earth (#1938).
      .filter(
        (passage) =>
          passage.kind !== 'why' &&
          passage.kind !== 'extinction' &&
          passage.kind !== 'animal' &&
          passage.kind !== 'find' &&
          passage.kind !== 'human-find' &&
          passage.kind !== 'deep-sky',
      )
      .flatMap((passage) => {
        const anchors =
          passage.kind === 'mission'
            ? passage.anchors.filter((anchor) => anchor.at !== undefined)
            : passage.anchors;
        const [best] = anchors
          .map((anchor) => ({ anchor, score: fit(anchor, here) }))
          .filter(({ score }) => score >= LEAST_FIT)
          .sort((a, b) => b.score - a.score);
        return best === undefined ? [] : [{ passage, ...best }];
      })
      .sort((a, b) => b.score - a.score || a.passage.id.localeCompare(b.passage.id))
      .slice(0, limit)
  );
}
