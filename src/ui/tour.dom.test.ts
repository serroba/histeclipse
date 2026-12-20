// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createTour, leadsElsewhere, type TourStop } from './tour';
import { placeBubble } from './tourPlace';

function storage(toured = false): Storage {
  const items = new Map<string, string>(toured ? [['histeclipse.toured', 'yes']] : []);
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  } as unknown as Storage;
}

const STOPS: readonly TourStop[] = [
  { targets: ['.years'], title: 'Years', text: 'Move through time.', try: 'Drag it.' },
  { targets: ['.gone', '.tools'], title: 'Tools', text: 'Find your way in.' },
  { targets: ['.nowhere'], title: 'Missing', text: 'Never shown.' },
  { targets: ['.rail'], title: 'Rail', text: 'Zoom out.' },
];

/** A page whose controls have a size, as laid out ones do; `.gone` is folded away. */
function page(): HTMLElement {
  const root = document.createElement('div');
  for (const name of ['years', 'tools', 'rail', 'gone']) {
    const part = document.createElement('div');
    part.className = name;
    part.getBoundingClientRect = () =>
      name === 'gone' ? new DOMRect(0, 0, 0, 0) : new DOMRect(10, 10, 100, 30);
    root.append(part);
  }
  document.body.append(root);
  return root;
}

function bubble(tour: ReturnType<typeof createTour>): HTMLElement {
  const found = tour.elements.find((each) => each.classList.contains('tour'));
  if (found === undefined) throw new Error('The tour has no bubble');
  return found;
}
const titleOf = (tour: ReturnType<typeof createTour>) =>
  bubble(tour).querySelector('.tour-title')?.textContent;
const next = (tour: ReturnType<typeof createTour>) =>
  bubble(tour).querySelector<HTMLButtonElement>('.tour-next');

describe('the first visit tour', () => {
  let root: HTMLElement;
  beforeEach(() => {
    root = page();
  });
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('Given a stop with a thing to try, Then it says so, and a stop without hides the line', () => {
    const tour = createTour(root, storage(), STOPS);
    tour.start();
    const tryIt = bubble(tour).querySelector<HTMLElement>('.tour-try');
    expect(tryIt?.textContent).toBe('Try it: Drag it.');
    expect(tryIt?.hidden).toBe(false);
    next(tour)?.click();
    expect(tryIt?.hidden).toBe(true);
  });

  it('Given each stop, Then a screen reader is told where the tour is, and nothing once it ends (#1593)', () => {
    const tour = createTour(root, storage(), STOPS);
    const said = tour.elements.find((each) => each.getAttribute('aria-live') === 'polite');
    tour.start();
    expect(said?.textContent).toBe('Tour, 1 of 3: Years');
    next(tour)?.click();
    expect(said?.textContent).toBe('Tour, 2 of 3: Tools');
    tour.stop();
    expect(said?.textContent).toBe('');
  });

  it('Given a control that goes while the tour waits, Then its stop is passed over', () => {
    const tour = createTour(root, storage(), STOPS);
    tour.start();
    const tools = root.querySelector<HTMLElement>('.tools');
    if (tools === null) throw new Error('No tools');
    tools.getBoundingClientRect = () => new DOMRect(0, 0, 0, 0);
    next(tour)?.click();
    expect(titleOf(tour)).toBe('Rail');
    expect(next(tour)?.textContent).toBe('Done');
    // Counted among the stops still there, so the count and Done agree (#1593).
    expect(bubble(tour).querySelector('.tour-count')?.textContent).toBe('2 of 2');
  });

  it('Given the welcome, Then it waits while the tour runs and comes back when it ends', () => {
    const welcome = document.createElement('p');
    const tour = createTour(root, storage(), STOPS, welcome);
    tour.start();
    expect(welcome.classList.contains('tour-waiting')).toBe(true);
    bubble(tour).querySelector<HTMLButtonElement>('.tour-close')?.click();
    expect(welcome.classList.contains('tour-waiting')).toBe(false);
  });

  it('Given controls the welcome hides, Then it steps aside before the stops are counted (#1917)', () => {
    const welcome = document.createElement('p');
    const tools = root.querySelector<HTMLElement>('.tools');
    if (tools === null) throw new Error('No tools');
    // Laid out only once the welcome has stepped aside, as the header's controls are.
    tools.getBoundingClientRect = () =>
      welcome.classList.contains('tour-waiting')
        ? new DOMRect(10, 10, 100, 30)
        : new DOMRect(0, 0, 0, 0);
    const tour = createTour(root, storage(), STOPS, welcome);
    tour.start();
    expect(bubble(tour).querySelector('.tour-count')?.textContent).toBe('1 of 3');
  });

  it('Given no stop on screen, Then the welcome stays', () => {
    const welcome = document.createElement('p');
    const empty = document.createElement('div');
    const tour = createTour(empty, storage(), STOPS, welcome);
    tour.start();
    expect(welcome.classList.contains('tour-waiting')).toBe(false);
    expect(bubble(tour).hidden).toBe(true);
  });

  it('Given a press on a control elsewhere, Then the tour steps aside, the welcome kept away', () => {
    const welcome = document.createElement('p');
    const elsewhere = document.createElement('button');
    root.append(elsewhere);
    const saved = storage();
    const tour = createTour(root, saved, STOPS, welcome);
    tour.start();
    elsewhere.click();
    expect(bubble(tour).hidden).toBe(true);
    expect(welcome.classList.contains('tour-waiting')).toBe(true);
    expect(saved.getItem('histeclipse.toured')).toBe('yes');
  });

  it('Given a press on the ringed control itself, Then the tour stays to be followed', () => {
    const inRing = document.createElement('button');
    root.querySelector('.years')?.append(inRing);
    const tour = createTour(root, storage(), STOPS);
    tour.start();
    inRing.click();
    expect(bubble(tour).hidden).toBe(false);
  });

  it('Given a press on a ringed button that opens a panel or the full view, Then it steps aside', () => {
    const ringed = document.createElement('div');
    const plain = document.createElement('button');
    const panel = document.createElement('button');
    panel.setAttribute('aria-controls', 'explore-panel');
    const full = document.createElement('button');
    full.className = 'full-view';
    ringed.append(plain, panel, full);
    expect(leadsElsewhere(plain, ringed)).toBe(false);
    expect(leadsElsewhere(panel, ringed)).toBe(true);
    expect(leadsElsewhere(full, ringed)).toBe(true);
    expect(leadsElsewhere(plain, null)).toBe(true);
  });

  it('Given a first, bare visit, Then it starts at the first stop', () => {
    const tour = createTour(root, storage(), STOPS);
    tour.startIfFirstVisit(true);
    expect(bubble(tour).hidden).toBe(false);
    expect(titleOf(tour)).toBe('Years');
    expect(bubble(tour).querySelector('.tour-count')?.textContent).toBe('1 of 3');
  });

  it('Given a link to follow, or a visitor toured before, Then it stays away', () => {
    const linked = createTour(root, storage(), STOPS);
    linked.startIfFirstVisit(false);
    expect(bubble(linked).hidden).toBe(true);
    const back = createTour(root, storage(true), STOPS);
    back.startIfFirstVisit(true);
    expect(bubble(back).hidden).toBe(true);
  });

  it('Then it passes over controls not on screen, and takes the next on screen instead', () => {
    const tour = createTour(root, storage(), STOPS);
    tour.start();
    next(tour)?.click();
    expect(titleOf(tour)).toBe('Tools');
    next(tour)?.click();
    expect(titleOf(tour)).toBe('Rail');
    expect(next(tour)?.textContent).toBe('Done');
  });

  it('When Done, Then it ends and is remembered', () => {
    const kept = storage();
    const tour = createTour(root, kept, STOPS);
    tour.start();
    for (let i = 0; i < 3; i += 1) next(tour)?.click();
    expect(bubble(tour).hidden).toBe(true);
    const again = createTour(root, kept, STOPS);
    again.startIfFirstVisit(true);
    expect(bubble(again).hidden).toBe(true);
  });

  it('When closed, or Escape is pressed, Then it ends', () => {
    const tour = createTour(root, storage(), STOPS);
    tour.start();
    bubble(tour).querySelector<HTMLButtonElement>('.tour-close')?.click();
    expect(bubble(tour).hidden).toBe(true);
    tour.start();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(bubble(tour).hidden).toBe(true);
  });

  it('When Back is pressed, Then it returns a stop; the first has no Back', () => {
    const tour = createTour(root, storage(), STOPS);
    tour.start();
    const back = bubble(tour).querySelector<HTMLButtonElement>('.tour-back');
    expect(back?.hidden).toBe(true);
    next(tour)?.click();
    back?.click();
    expect(titleOf(tour)).toBe('Years');
  });

  it('When Show me around is pressed after it was seen, Then it starts again', () => {
    const tour = createTour(root, storage(true), STOPS);
    document.body.append(...tour.elements);
    tour.replay.click();
    expect(bubble(tour).hidden).toBe(false);
    expect(document.activeElement).toBe(next(tour));
  });
});

describe('where the bubble goes', () => {
  const view = { width: 400, height: 800 };
  const size = { width: 200, height: 100 };

  it('Under its control when there is room, centred on it', () => {
    expect(placeBubble({ top: 50, bottom: 80, left: 100, width: 200 }, size, view)).toEqual({
      left: 100,
      top: 92,
    });
  });

  it('Above its control near the bottom of the window', () => {
    expect(placeBubble({ top: 700, bottom: 760, left: 100, width: 200 }, size, view)).toEqual({
      left: 100,
      top: 588,
    });
  });

  it('Beside a control too tall for above or below, on the side with room (#1593)', () => {
    const wide = { width: 1400, height: 900 };
    const bubbleSize = { width: 360, height: 300 };
    const rail = { top: 100, bottom: 800, left: 1350, width: 40 };
    expect(placeBubble(rail, bubbleSize, wide)).toEqual({ left: 978, top: 300 });
    const leftRail = { top: 100, bottom: 800, left: 10, width: 40 };
    expect(placeBubble(leftRail, bubbleSize, wide)).toEqual({ left: 62, top: 300 });
  });

  it('With no room beside either, under or over it as before', () => {
    expect(placeBubble({ top: 50, bottom: 760, left: 100, width: 200 }, size, view)).toEqual({
      left: 100,
      top: 688,
    });
  });

  it('Inside the window at either side', () => {
    expect(placeBubble({ top: 50, bottom: 80, left: 380, width: 20 }, size, view).left).toBe(188);
    expect(placeBubble({ top: 50, bottom: 80, left: 0, width: 20 }, size, view).left).toBe(12);
  });
});
