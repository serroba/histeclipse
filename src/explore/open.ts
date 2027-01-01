/**
 * Opening a view from a link's worth of it (#726): a search anchor's or a destination's, laid
 * over the reader's view as `anchorQuery` says, or the reader's link changed, as fitting a
 * subject's time does (#729); each a step that Back undoes.
 */

import { litAfter } from '../state/slices/display';
import { parseViewState, serializeViewState } from '../state/url';
import type { Store } from '../state/store';
import type { GlobeCamera, ViewState } from '../state/viewState';
import { anchorQuery } from '../text/anchors';
import type { Anchor } from '../text/passages';

/** Ways to open a view: an anchor's, or any change to the reader's link. */
export interface ViewOpener {
  readonly anchor: (anchor: Anchor) => void;
  /** Open the link `change` makes of the reader's. */
  readonly query: (change: (current: string) => string) => void;
  /** Hear the marker an opened anchor names, to open its card (#1233). */
  readonly onPick: (listener: (key: string) => void) => void;
}

export function viewOpener(options: {
  readonly store: Pick<Store<ViewState>, 'get' | 'set'>;
  /** Deep time's player: stopped, or it would carry the view on from where it was. */
  readonly deepTime: { stopPlay(): void };
  /** The link's writer, once there is one: the change is a step of its own in history. */
  readonly sync: () => { step(): void };
  /**
   * The globe's camera, which follows the store only when told (#942): a view that names a
   * camera of its own glides there, as Back and Forward do.
   */
  readonly globe: { setCamera(camera: GlobeCamera): void };
}): ViewOpener {
  const { store, deepTime, sync, globe } = options;
  const query = (change: (current: string) => string): void => {
    const before = store.get();
    // Galaxy links request a present-day orbit. Only apply that choice when the new
    // destination explicitly names it, or it would override a new age or body.
    const seed: ViewState =
      before.cosmos === null
        ? before
        : {
            ...before,
            cosmos: null,
            ageGyr: null,
            cosmicScale: 'physical',
            galaxies: litAfter(before),
          };
    const next = parseViewState(change(serializeViewState(seed)), new Date());
    deepTime.stopPlay();
    sync().step();
    store.set(() => next.state);
    if (!sameCamera(before.camera, next.state.camera)) globe.setCamera(next.state.camera);
  };
  const picks: ((key: string) => void)[] = [];
  return {
    anchor: (anchor) => {
      query((current) => anchorQuery(anchor, current));
      const { pick } = anchor;
      if (pick !== undefined) for (const listener of picks) listener(pick);
    },
    query,
    onPick: (listener) => {
      picks.push(listener);
    },
  };
}

function sameCamera(a: GlobeCamera, b: GlobeCamera): boolean {
  return (
    a.distance === b.distance &&
    a.target.latitude === b.target.latitude &&
    a.target.longitude === b.target.longitude
  );
}
