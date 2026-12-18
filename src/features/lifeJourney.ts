import './journeyView.css';
import type { ViewOpener } from '../explore/open';
import type { ViewState } from '../state/viewState';
import type { MarkerCard } from '../ui/markerCard';
import type { Feature } from './feature';
import { element } from '../ui/dom';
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
export function startBirdJourney(): void {
  void import('./birdJourney').then(({ firstBird }) => {
    followStop(firstBird);
  });
}
export function journeyButton(): HTMLButtonElement {
  const button = element(
    'button',
    { type: 'button', class: 'journey-button', 'aria-label': 'My journey', title: 'My journey' },
    element('span', { 'aria-hidden': 'true' }, '↶'),
    element('span', {}, 'My journey'),
  );
  button.addEventListener('click', () => {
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

export function mountJourney(
  get: () => ViewState,
  opener: ViewOpener,
  features: readonly Feature[],
  pick: (id: string) => boolean,
  card?: MarkerCard,
): void {
  const log = journeyLog(() => window.sessionStorage);
  if (card) cancelPreviewOnClose(card, pick);
  const fragment = location.hash;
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
  document.addEventListener('life-visit', (e) => {
    if (!(e instanceof Visit)) return;
    let state = get();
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
    if (get().projection === 'map') query.set('projection', 'map');
    if (card && event.guide) preview(card, event, event.guide);
    restore({ ...event.stop, query: query.toString() });
  });
  function open() {
    void import('./journeyView').then(({ showJourney }) => {
      const state = get();
      const current =
        state.ma !== null && !state.lineages
          ? stopAt(state, state.finds ? 'Fossil view' : 'Earth view')
          : undefined;
      showJourney(log, incoming, restore, shared && incoming.length === 0, current);
    });
  }
  document.addEventListener('life-journey', open);
  if (shared) open();
}
