/**
 * A thing gone to or picked among the planets, or a place on Earth, told of in the corner of the
 * view: a craft, a telescope, where a Voyager crossed the Sun's edge. Nothing opens over the
 * scene. The corner itself is loaded with the first thing told of.
 */

import type { MarkerCardContent } from '../markerCard';

interface Told {
  /** The same thing told of again keeps what is open in its story. */
  readonly key: string;
  /** The camera is on it: put away, its name stays, to open it again. Else it goes. */
  readonly stays?: boolean;
  /** It was put away for good. */
  readonly away?: () => void;
}

/** What is told: a card's content, or a list of its own under a title. */
export type Thing = Told &
  (
    | { readonly card: MarkerCardContent }
    | { readonly title: string; readonly body: readonly HTMLElement[] }
  );

/** Tells of `by`'s thing, or of none. The latest told of is the one shown. */
export type Tell = (by: string, thing: Thing | null) => void;

export function mountThings(container: HTMLElement): Tell {
  const told = new Map<string, Thing>();
  let show: ((thing: Thing | null) => void) | null = null;
  let asked = false;
  const latest = (): Thing | null => [...told.values()].at(-1) ?? null;
  return (by, thing) => {
    if (thing === null) {
      if (!told.delete(by)) return;
    } else {
      // A new thing comes last, and so shows. One told again keeps its turn.
      const again = told.get(by)?.key === thing.key;
      if (!again) told.delete(by);
      told.set(by, thing);
      // One that was only tapped gives way to a new one, and does not come back after it.
      const before = again
        ? []
        : [...told].filter(([each, { stays }]) => each !== by && stays !== true);
      for (const [each, { away }] of before) {
        told.delete(each);
        away?.();
      }
    }
    if (show !== null) {
      show(latest());
      return;
    }
    if (asked || thing === null) return;
    asked = true;
    void import('./thingCorner').then(
      ({ thingCorner }) => {
        show = thingCorner(container, (gone) => {
          for (const [each, { key }] of told) if (key === gone.key) told.delete(each);
          gone.away?.();
          show?.(latest());
        });
        show(latest());
      },
      () => {
        // Asked for again with the next thing.
        asked = false;
      },
    );
  };
}
