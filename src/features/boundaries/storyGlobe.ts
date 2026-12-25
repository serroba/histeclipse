/**
 * The Holocene chapter borrowing the globe (#475): as the chart draws, the globe goes to the
 * year its line has reached; on leaving the chapter, the reader's view and camera come back.
 * From 1850 the Temperature layer shows the measured warming of the chart's year (#485, #1538),
 * which the story lends deep time with its date.
 *
 * One owner of the moment at a time (#845): moving deep time's bar while the story has the
 * globe holds the chart there, paused, and the bar keeps the moment until the chart moves of
 * itself again (`timeOwner.ts`).
 *
 * Moved out of the part so it can be tested: the part lends it the store, the globe and the
 * sheet's chart.
 */

import { yearOfMa } from '../../data/iceSheets';
import type { Globe } from '../../globe/globe';
import type { Store } from '../../state/store';
import type { GlobeCamera, ViewState } from '../../state/viewState';
import {
  borrowedOf,
  FACING,
  FACING_DISTANCE,
  givenBack,
  globeAt,
  type Borrowed,
} from './holoceneGlobe';
import { createTimeOwner } from './timeOwner';
import { PRESENT_YEAR } from '../../time/present';

export interface StoryGlobeContext {
  readonly store: Pick<Store<ViewState>, 'get' | 'set'>;
  readonly globe: Pick<Globe, 'flyTo' | 'zoomTo'>;
  /** The globe beside the sheet, laid out again as the story takes or gives it back. */
  readonly besideGlobe: () => void;
  /** Hold the chart at a year, paused: the year it shows, or null if it is not shown. */
  readonly holdAt: (year: number) => number | null;
  /**
   * Deep time drawn again with the year the story lends (#1538): through the last thousand
   * years the moment is today whatever the year, so the view alone would not redraw it.
   */
  readonly deepAgain: () => void;
}

export interface StoryGlobe {
  /** The globe to the chart's year; or, with null, back to the reader. */
  follow(year: number | null): void;
  /** The view drawn: deep time's bar moved by the reader holds the chart there (#845). */
  viewed(state: ViewState): void;
  /** Whether the story has the globe. */
  borrowing(): boolean;
  /** Where the reader's camera was, while the story has the globe: where it goes back to. */
  camera(): GlobeCamera | null;
  /** The chart's year, while the story has the globe and the chart the moment. */
  year(): number | null;
}

export function createStoryGlobe(context: StoryGlobeContext): StoryGlobe {
  const { store, globe } = context;
  // What the story took from the reader's view, and where the reader's camera was.
  let borrowed: Borrowed | null = null;
  let cameraBefore: GlobeCamera | null = null;
  let storyYear: number | null = null;
  const owner = createTimeOwner();

  function giveBack(): void {
    if (borrowed === null) return;
    const back = borrowed;
    borrowed = null;
    storyYear = null;
    owner.gave(null);
    store.set((state) => givenBack(state, back));
    if (cameraBefore !== null) {
      globe.flyTo(cameraBefore.target);
      globe.zoomTo(cameraBefore.distance);
    }
    context.besideGlobe();
  }

  return {
    follow(year) {
      if (year === null) {
        giveBack();
        return;
      }
      if (!owner.follows(year)) return;
      const from = borrowed ?? borrowedOf(store.get());
      // Before the view changes: deep time reads it as it draws.
      storyYear = year;
      const was = store.get().ma;
      store.set((state) => {
        const next = globeAt(state, from, year);
        owner.gave(next.ma); // before the page redraws, not to be taken for the reader's
        return next;
      });
      if (borrowed !== null) {
        if (store.get().ma === was) context.deepAgain();
        return;
      }
      borrowed = from;
      cameraBefore = store.get().camera;
      globe.flyTo(FACING);
      globe.zoomTo(FACING_DISTANCE);
      context.besideGlobe();
    },
    viewed(state) {
      if (borrowed === null || state.ma === null || !owner.movedByReader(state.ma)) return;
      // Today is the chart's end, not 1950, from which deep time counts its years ago (#1541).
      owner.held(context.holdAt(state.ma === 0 ? PRESENT_YEAR : yearOfMa(state.ma)));
      storyYear = null;
    },
    borrowing: () => borrowed !== null,
    camera: () => (borrowed === null ? null : cameraBefore),
    year: () => storyYear,
  };
}
