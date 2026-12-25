/**
 * "About here" (#391): what is written about where the reader looks, at the moment shown, and the
 * periods named for that place (#2245). Folded until opened; the texts load once, when it first
 * is. The Named periods layer draws nothing on the globe: turned on, from a link, Explore or
 * Search, it opens About here, and folding About here turns it off again.
 */

import { scaleOf } from '../../state/viewScale';
import { awayFromEarth, layerTurned, type ViewState } from '../../state/viewState';
import { anchorLabel } from '../../text/anchors';
import { inView, nearby, type Here } from '../../text/nearby';
import type { Anchor, Passage } from '../../text/passages';
import { element } from '../../ui/dom';
import { uiIcon } from '../../ui/icons';
import type { PartContext } from '../part';
import { mountPeriodsHere, type PlaceInTime } from '../periods';

export interface HereContext extends Pick<
  PartContext,
  'base' | 'fetchJson' | 'notify' | 'why' | 'store'
> {
  readonly passages: () => Promise<readonly Passage[]>;
  /** Open a passage's anchor: its view laid over the reader's. */
  openAnchor: (anchor: Anchor) => void;
}

export interface HerePart {
  readonly root: HTMLDetailsElement;
  /** What there is about here, while open. */
  readonly show: (state: ViewState) => void;
}

/** What "About here" says when the texts did not load, with a way to ask again. */
export function failedNotice(retry: () => void): HTMLElement {
  const again = element('button', { type: 'button', class: 'here-retry' }, 'Try again');
  again.addEventListener('click', retry);
  return element('li', { class: 'here-empty' }, 'Could not load the texts. ', again);
}

/** Where the reader looks, and when: under the camera, or where they stand to see the sky. */
function hereOf(state: ViewState): Here {
  const sky = state.mode === 'sky';
  return {
    body: sky ? 'earth' : state.focus,
    target: sky ? (state.location ?? state.camera.target) : state.camera.target,
    distance: sky ? 3 : state.camera.distance,
    year: state.ma === null ? state.time.date.year : null,
  };
}

/**
 * Whose periods About here says: the place picked while it is in view, else the middle of the
 * view. None in deep time, away from Earth, or too far off to tell a country.
 */
export function periodsPlace(state: ViewState): PlaceInTime | null {
  const here = hereOf(state);
  if (here.year === null || here.body !== 'earth' || scaleOf(state, 1) !== 'surface') return null;
  const picked = state.location;
  const place = picked !== null && inView(picked, here) ? picked : here.target;
  return { place, year: here.year };
}

/** Whether the Named periods layer is on, where it has something to say. */
function periodsOn(state: ViewState): boolean {
  return state.layers.has('periods') && state.ma === null && !awayFromEarth(state);
}

export function mountHere(context: HereContext): HerePart {
  const { store } = context;
  const list = element('ul', { class: 'here-list', 'data-testid': 'here-list' });
  const periods = mountPeriodsHere(context);
  const root = element(
    'details',
    { class: 'here-text' },
    element('summary', {}, uiIcon('place', 14), 'About here'),
    // First: they are of this very place and year, the texts of those near it.
    periods.root,
    list,
  );
  let texts: readonly Passage[] | null = null;
  let shown: string | null = null;
  let on = false;

  /** Load the texts; a failure says so and offers to try again. */
  function load(): void {
    list.replaceChildren(element('li', { class: 'here-empty' }, 'Loading…'));
    context.passages().then(
      (loaded) => {
        texts = loaded;
        showTexts(store.get());
      },
      () => {
        list.replaceChildren(failedNotice(load));
      },
    );
  }

  /** The passages anchored where the reader looks, when. */
  function showTexts(state: ViewState): void {
    if (!root.open || texts === null) return;
    const found = nearby(texts, hereOf(state));
    const key = found.map(({ passage }) => passage.id).join(' ');
    if (key === shown) return;
    shown = key;
    if (found.length === 0) {
      list.replaceChildren(
        element('li', { class: 'here-empty' }, 'Nothing written about here yet. Try Search.'),
      );
      return;
    }
    list.replaceChildren(
      ...found.map(({ passage, anchor }) => {
        const open = element(
          'button',
          { type: 'button', class: 'here-item' },
          element('span', { class: 'here-title' }, passage.title),
          element('span', { class: 'here-meta' }, anchorLabel(anchor)),
        );
        open.addEventListener('click', () => {
          context.openAnchor(anchor);
        });
        return element('li', { 'data-passage': passage.id }, open);
      }),
    );
  }

  function showAll(state: ViewState): void {
    if (!root.open) return;
    showTexts(state);
    periods.show(periodsPlace(state));
  }

  root.addEventListener('toggle', () => {
    if (root.open) {
      if (texts === null) load();
      showAll(store.get());
      // Opened for the periods, in a date panel that scrolls: they are what was asked for.
      if (on) periods.root.scrollIntoView({ block: 'nearest' });
    } else if (periodsOn(store.get())) {
      store.set((state) => layerTurned(state, 'periods', false));
    }
  });

  return {
    root,
    show(state) {
      const now = periodsOn(state);
      // As the layer goes on or off only: About here stays the reader's to open and fold.
      if (now !== on) {
        on = now;
        root.open = now;
      }
      showAll(state);
    },
  };
}
