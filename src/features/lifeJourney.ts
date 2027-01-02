import './journeyView.css';
import type { ViewOpener } from '../explore/open';
import type { Store } from '../state/store';
import type { ViewState } from '../state/viewState';
import type { Finds } from './findsTold';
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
  finds?: Finds,
): void {
  const log = journeyLog(() => window.sessionStorage);
  const trail = journeyTrail(log.record);
  window.addEventListener('pagehide', trail.flush);
  document.addEventListener('life-impact-end', trail.endImpact);
  document.addEventListener('life-impact', (event) => {
    if (event instanceof CustomEvent && strikeMoment(event.detail))
      trail.pauseImpact(store.get(), event.detail);
  });
  const { incoming, shared } = sharedStops();
  document.addEventListener('life-visit', (e) => {
    if (!(e instanceof Visit)) return;
    trail.flush();
    let state = store.get();
    if (e.age !== undefined && state.lineages)
      state = { ...state, lineages: { ...state.lineages, at: e.age } };
    if (state.ma !== null || state.lineages) log.record(stopAt(state, e.title, e.find));
  });
  function restore(stop: Stop, guide?: readonly HTMLElement[]) {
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
      // Show the next question immediately. The layer replaces the loading message with its
      // evidence in the same corner when its data arrives.
      finds?.wait(stop.find, stop.title, guide);
      return pick(prefix + ':chart:' + id);
    }
    finds?.leave();
    return true;
  }
  document.addEventListener('life-follow', (event) => {
    if (!(event instanceof Follow)) return;
    const query = new URLSearchParams(event.stop.query);
    if (store.get().projection === 'map') query.set('projection', 'map');
    restore({ ...event.stop, query: query.toString() }, event.guide);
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
