/**
 * Life's finds, told of in the corner of the view with nothing over the scene, one at a time and
 * whichever story each is of. A tap flies to where the find lay, at a moment near its own, on an
 * entry of history of its own: Back goes find by find. An entry remembers the find told on it, and
 * forgets it once it is put away.
 */

import { roundMa } from '../deepTime/scale';
import type { Store } from '../state/store';
import type { DeepScale, GeoPoint, GlobeCamera, ViewState } from '../state/viewState';
import { element } from '../ui/dom';
import type { MarkerCardContent } from '../ui/markerCard';
import type { Tell } from '../ui/told/things';
import type { Feature } from './feature';

/** How near the camera comes to a find, in Earth's radii from its centre. */
export const AT_FIND = 1.7;

/** Where and when a find is gone to. Its place is null where the plates have none for it. */
export interface FindView {
  readonly ma: number;
  /** The spans that reach it. The one shown is kept if it does. */
  readonly scales: readonly DeepScale[];
  readonly point: GeoPoint | null;
}

/** A find by its story's layer and its id: `feathers:confuciusornis`. */
type FindKey = string;

export interface Finds {
  /** The find told of now, or waited for. */
  readonly told: () => FindKey | null;
  /** Fly to it: a step of the reader's own unless `own` is false, as when a link leads there. */
  readonly go: (view: FindView, own?: boolean) => void;
  readonly tell: (find: FindKey, card: MarkerCardContent) => void;
  /** Say that a find is on its way, with what leads to it, until its story tells of it. */
  readonly wait: (find: FindKey, title: string, guide?: readonly HTMLElement[]) => void;
  /** Say that a find Back goes to is on its way. */
  readonly restore: (find: Remembered) => void;
  /** Put away the one told of, unless another is told of next. */
  readonly leave: () => void;
}

interface Remembered {
  /** As it is picked: `feather:confuciusornis`. */
  readonly pick: string;
  readonly title: string;
}

/** The find an entry of history remembers, if any. */
export function rememberedFind(state: unknown): Remembered | null {
  if (typeof state !== 'object' || state === null || !('storyFind' in state)) return null;
  const { storyFind: pick } = state;
  if (typeof pick !== 'string') return null;
  const title =
    'storyTitle' in state && typeof state.storyTitle === 'string' ? state.storyTitle : '';
  return { pick, title };
}

/** A find told where another was, on a view just the same, still gets an entry of its own. */
function remember(history: History, find: Remembered, url: string): void {
  const before = rememberedFind(history.state);
  if (before?.pick === find.pick && before.title === find.title) return;
  const now: unknown = history.state;
  const state = { ...(now as object | null), storyFind: find.pick, storyTitle: find.title };
  if (before !== null && before.pick !== find.pick) history.pushState(state, '', url);
  else history.replaceState(state, '');
}

function forget(history: History, pick: string): void {
  if (rememberedFind(history.state)?.pick !== pick) return;
  const rest = new Map(Object.entries(history.state as object));
  rest.delete('storyFind');
  rest.delete('storyTitle');
  history.replaceState(Object.fromEntries(rest), '');
}

/** The view a find is seen in: nearer than the reader was, or as near as they were. */
function viewAt(state: ViewState, { ma: age, scales, point }: FindView): ViewState {
  const ma = roundMa(age);
  const { deepScale, deepWindow, camera } = state;
  const shown = deepWindow === null || (ma <= deepWindow.oldest && ma >= deepWindow.youngest);
  return {
    ...state,
    ma,
    deepScale: scales.includes(deepScale) ? deepScale : (scales[0] ?? deepScale),
    deepWindow: shown ? deepWindow : null,
    camera:
      point === null ? camera : { target: point, distance: Math.min(camera.distance, AT_FIND) },
  };
}

function sameView(a: ViewState, b: ViewState): boolean {
  return (
    a.ma === b.ma &&
    a.deepScale === b.deepScale &&
    a.camera.distance === b.camera.distance &&
    a.camera.target.latitude === b.camera.target.latitude &&
    a.camera.target.longitude === b.camera.target.longitude
  );
}

interface FindsParts {
  readonly host: Pick<Window, 'history' | 'location'>;
  readonly store: Pick<Store<ViewState>, 'get' | 'set'>;
  /** Makes the next change of the view a step Back undoes. */
  readonly step: () => void;
  readonly globe: { setCamera(camera: GlobeCamera): void };
  readonly tell: Tell;
  readonly features: readonly Pick<Feature, 'id' | 'picks'>[];
  /** An empty pick clears a find still waited for. */
  readonly pick: (key: string) => boolean;
}

/** How a story's finds are picked: `feathers:x` as `feather:x`. */
function pickOf(features: FindsParts['features'], find: FindKey): string {
  const at = find.indexOf(':');
  const layer = find.slice(0, at);
  return (features.find(({ id }) => id === layer)?.picks ?? layer) + find.slice(at);
}

/** And back: the story's layer of a pick. */
function findOf(features: FindsParts['features'], pick: string): FindKey {
  const at = pick.indexOf(':');
  const kind = pick.slice(0, at);
  return (features.find(({ picks }) => picks === kind)?.id ?? kind) + pick.slice(at);
}

export function mountFinds(parts: FindsParts): Finds {
  const { host, store, step, globe, features } = parts;
  let told: FindKey | null = null;
  /** Counts what is told, for a find put away to tell whether another took its place. */
  let turn = 0;

  function gone(): void {
    if (told !== null) forget(host.history, pickOf(features, told));
    told = null;
    turn += 1;
  }

  function tell(find: FindKey, card: MarkerCardContent): void {
    told = find;
    turn += 1;
    // From the fossil explorer's own reader on to another find: it is told of on the globe.
    document.querySelector<HTMLDialogElement>('.atlas-sheet[open]')?.close();
    remember(host.history, { pick: pickOf(features, find), title: card.title }, host.location.href);
    parts.tell('find', {
      key: find,
      card,
      away: () => {
        gone();
        // One still on its way does not come after it is put away.
        parts.pick('');
      },
    });
  }

  function wait(find: FindKey, title: string, guide: readonly HTMLElement[] = []): void {
    const layer = find.slice(0, find.indexOf(':'));
    const status = element(
      'p',
      { role: 'status', class: 'journey-loading', 'data-layer': layer },
      'Loading evidence…',
    );
    tell(find, { title, facts: [], links: [], guide: [...guide, status] });
  }

  return {
    told: () => told,
    go(view, own = true) {
      const state = store.get();
      const next = viewAt(state, view);
      if (sameView(state, next)) return;
      if (own) step();
      store.set(() => next);
      globe.setCamera(next.camera);
    },
    tell,
    wait,
    restore({ pick, title }) {
      wait(findOf(features, pick), title);
    },
    leave() {
      const before = turn;
      queueMicrotask(() => {
        // The way to another find: that one is told of in the same corner, and the entry of
        // history left behind remembers this one.
        if (told === null || turn !== before) return;
        gone();
        parts.tell('find', null);
      });
    },
  };
}
