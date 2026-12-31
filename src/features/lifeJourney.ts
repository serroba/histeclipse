import './journeyView.css';
import type { ViewOpener } from '../explore/open';
import type { Store } from '../state/store';
import type { ViewState } from '../state/viewState';
import type { MarkerCard } from '../ui/markerCard';
import type { Feature } from './feature';
import { element } from '../ui/dom';
import { strikeMoment } from '../deepTime/strikeClock';
import { journeyTrail } from './journeyTrail';
import { journeyLog, readStops, shareLimit, stopAt, type Stop } from './journeyStops';

class Follow extends Event {
  readonly stop: Stop;
  readonly from: string;
  readonly guide: HTMLElement[] | undefined;
  constructor(stop: Stop, from: string, guide?: HTMLElement[]) {
    super('life-follow');
    this.stop = stop;
    this.from = from;
    this.guide = guide;
  }
}
export function followStop(stop: Stop, from = '', guide?: HTMLElement[]): void {
  document.dispatchEvent(new Follow(stop, from, guide));
}

class Visit extends Event {
  readonly title: string;
  readonly find: string;
  readonly age: number | undefined;
  constructor(title: string, find: string, age?: number) {
    super('life-visit');
    this.title = title;
    this.find = find;
    this.age = age;
  }
}
export function visitLife(title: string, find = '', age?: number): void {
  document.dispatchEvent(new Visit(title, find, age));
}
// Opening a question must make its history step before Search or Explore checks for it.
export const firstBird: Stop = {
  title: 'Chicken · Today',
  find: '',
  query: 'ma=0&scale=all&layers=&life=birds:39340:99150&cam=15,103,2.4',
};

export function startBirdJourney(): void {
  followStop(firstBird);
}
export function journeyButton(beforeOpen?: () => void): HTMLButtonElement {
  const button = element(
    'button',
    { type: 'button', class: 'journey-button', 'aria-label': 'My journey', title: 'My journey' },
    element('span', { 'aria-hidden': 'true' }, '↶'),
    element('span', {}, 'My journey'),
  );
  button.addEventListener('click', () => {
    beforeOpen?.();
    document.dispatchEvent(new Event('life-journey'));
  });
  return button;
}
// Show the next question immediately. The layer replaces the loading message
// with its real evidence in this same reader when its data arrives.
function preview(card: MarkerCard, event: Follow, guide: HTMLElement[]) {
  const status = element('p', { role: 'status', class: 'journey-loading' }, 'Loading evidence…');
  card.show({
    title: event.stop.title,
    // A study's date can differ from the cursor. Let the record supply it.
    fossilAge: 'Fossil evidence',
    facts: [],
    links: [],
    guide: [...guide, status],
  });
}

function cancelPreviewOnClose(card: MarkerCard, pick: (id: string) => boolean) {
  card.dialog.addEventListener('close', () => {
    // An empty pick clears pending layer requests without selecting a new marker.
    if (!card.dialog.open && card.dialog.querySelector('.journey-loading')) pick('');
  });
}

function sharedStops() {
  const fragment = location.hash;
  if (fragment.startsWith('#life-evidence=')) {
    const key = fragment.slice('#life-evidence='.length);
    history.replaceState(history.state, '', location.pathname + location.search);
    void import('../ui/sydneyFossils').then(({ openSawfly }) => {
      openSawfly(import.meta.env.BASE_URL, key);
    });
  }
  const shared = fragment.startsWith('#life-trip=');
  let incoming: Stop[] = [];
  if (shared) {
    try {
      incoming = readStops(decodeURIComponent(fragment.slice('#life-trip='.length)), shareLimit);
    } catch {
      /* Invalid links show an explanation. */
    }
    history.replaceState(history.state, '', location.pathname + location.search);
  }
  return { incoming, shared };
}

export function mountJourney(
  store: Pick<Store<ViewState>, 'get' | 'subscribe'>,
  opener: ViewOpener,
  features: readonly Feature[],
  pick: (id: string) => boolean,
  card?: MarkerCard,
): void {
  const log = journeyLog(() => window.sessionStorage);
  const trail = journeyTrail(log.record);
  window.addEventListener('pagehide', trail.flush);
  document.addEventListener('life-impact-end', trail.endImpact);
  document.addEventListener('life-impact', (event) => {
    if (event instanceof CustomEvent && strikeMoment(event.detail))
      trail.pauseImpact(store.get(), event.detail);
  });
  if (card) cancelPreviewOnClose(card, pick);
  const { incoming, shared } = sharedStops();
  document.addEventListener('life-visit', (e) => {
    if (!(e instanceof Visit)) return;
    trail.flush();
    let state = store.get();
    if (e.age !== undefined && state.lineages)
      state = { ...state, lineages: { ...state.lineages, at: e.age } };
    if (state.ma !== null || state.lineages) log.record(stopAt(state, e.title, e.find));
  });
  function restore(stop: Stop) {
    const [layer, id] = stop.find.split(':');
    const prefix = features.find((feature) => feature.id === layer)?.picks;
    if (
      stop.find !== '' &&
      (prefix === undefined ||
        id === undefined ||
        new URLSearchParams(stop.query)
          .get('layers')
          ?.split(',')
          .includes(layer ?? '') !== true)
    )
      return false;
    document.querySelector<HTMLDialogElement>('.life-finder[open]')?.close();
    opener.query(() => stop.query);
    if (stop.strike !== undefined) return pick('extinction:paused:' + String(stop.strike));
    if (prefix !== undefined && id !== undefined) {
      history.replaceState({ ...history.state, storyFind: prefix + ':' + id }, '');
      return pick(prefix + ':chart:' + id);
    }
    return true;
  }
  document.addEventListener('life-follow', (event) => {
    if (!(event instanceof Follow)) return;
    const [layer, id] = event.from.split(':');
    const prefix = features.find((feature) => feature.id === layer)?.picks;
    if (prefix !== undefined && id !== undefined)
      history.replaceState({ ...history.state, storyFind: prefix + ':' + id }, '');
    const query = new URLSearchParams(event.stop.query);
    if (store.get().projection === 'map') query.set('projection', 'map');
    if (card && event.guide) preview(card, event, event.guide);
    restore({ ...event.stop, query: query.toString() });
  });
  function open() {
    void import('./journeyView').then(({ showJourney }) => {
      if (document.querySelector('.journey-page[open]')) return;
      trail.flush();
      showJourney(
        log,
        incoming,
        restore,
        shared && incoming.length === 0,
        trail.current(store.get()),
      );
    });
  }
  document.addEventListener('life-journey', open);
  if (shared) open();
  trail.track(store.get());
  store.subscribe(trail.track);
}
