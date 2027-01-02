// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { keepCentred } from './layout';

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

function boxed(element: Element, box: Box): void {
  const rect = {
    ...box,
    right: box.left + box.width,
    bottom: box.top + box.height,
    x: box.left,
    y: box.top,
  };
  element.getBoundingClientRect = () => ({ ...rect, toJSON: () => rect });
}

let observed: (() => void) | null = null;

beforeEach(() => {
  observed = null;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        observed = callback;
      }
      observe = vi.fn();
    },
  );
  Object.defineProperty(window, 'innerWidth', { value: 1440, configurable: true });
  Object.defineProperty(window, 'innerHeight', { value: 900, configurable: true });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** A page: the date panel at the top left, and the bottom's cards. */
function page(options: { hud: Box; natural: number; cards: { box: Box; deep?: boolean }[] }) {
  const root = document.createElement('div');
  const top = document.createElement('div');
  const bottom = document.createElement('div');
  const zoomRail = document.createElement('div');
  boxed(top, options.hud);
  Object.defineProperty(top, 'scrollHeight', { value: options.natural });
  const lowest = Math.min(...options.cards.map(({ box }) => box.top), 900);
  boxed(bottom, { top: lowest, left: 0, width: 1440, height: 900 - lowest });
  for (const { box, deep } of options.cards) {
    const card = document.createElement('div');
    if (deep === true) card.className = 'deep-time';
    boxed(card, box);
    bottom.append(card);
  }
  const why = document.createElement('dialog');
  why.className = 'why-dialog';
  root.append(why);
  const onInsets = vi.fn();
  keepCentred({ root, top, bottom, zoomRail, onInsets });
  observed?.();
  return { root, top, bottom, zoomRail, onInsets, why };
}

const HUD = { top: 16, left: 16, width: 540, height: 700 };
const CARD = { top: 360, left: 340, width: 760, height: 540 };

describe('keeping the globe centred, and the panels clear of each other', () => {
  it('Given the date panel, Then it gets its fold, for a short phone to keep the globe in view (#975)', () => {
    const { top } = page({ hud: HUD, natural: 700, cards: [] });
    expect(top.dataset['fold']).toBe('folded');
    expect(top.querySelector('.hud-fold')).not.toBeNull();
  });

  it('Given a date panel taller than the room above the eclipse card in its columns, Then it stops short of the card and scrolls (#943)', () => {
    const { root } = page({ hud: HUD, natural: 700, cards: [{ box: CARD }] });
    expect(root.hasAttribute('data-hud-capped')).toBe(true);
    expect(root.style.getPropertyValue('--hud-max')).toBe(`${String(360 - 16 - 8)}px`);
  });

  it.each([
    ['a light followed', 'sky-notes', 'data-follows-light', 300],
    ['a thing gone to', 'thing-notes', 'data-open', 300],
    ['a picture grown in it', 'sky-notes', 'data-around', 300],
    ['one beside the globe', 'sky-notes', 'data-follows-light', 0],
  ])('Given the story of %s, Then it takes the foot of a phone only', (_, name, mark, taken) => {
    const { root, onInsets } = page({ hud: HUD, natural: 300, cards: [] });
    const story = document.createElement('div');
    story.className = name;
    story.setAttribute(mark, '');
    boxed(story, { top: 600, left: 8, width: taken === 0 ? 324 : 1400, height: 290 });
    root.append(story);
    story.dispatchEvent(new Event('science-resize', { bubbles: true }));
    expect(onInsets.mock.lastCall?.[1]).toBe(taken);
  });

  it('Given a date panel that fits above the card, Then it keeps its height', () => {
    const { root } = page({ hud: { ...HUD, height: 300 }, natural: 300, cards: [{ box: CARD }] });
    expect(root.hasAttribute('data-hud-capped')).toBe(false);
    expect(root.style.getPropertyValue('--hud-max')).toBe('none');
  });

  it('Given cards only beside the date panel, Then nothing caps it', () => {
    const { root } = page({
      hud: HUD,
      natural: 700,
      cards: [{ box: { ...CARD, left: 700 } }],
    });
    expect(root.hasAttribute('data-hud-capped')).toBe(false);
  });

  it('Given deep time’s sheet under the date panel, Then the sheet gives way to it, not the panel to the sheet', () => {
    const { root } = page({
      hud: { ...HUD, height: 400 },
      natural: 700,
      cards: [{ box: CARD, deep: true }],
    });
    expect(root.style.getPropertyValue('--hud-clear')).toBe(`${String(16 + 400 + 8)}px`);
    expect(root.hasAttribute('data-hud-capped')).toBe(false);
  });

  it('Given a short, narrow date panel, Then only the bottom panel takes from the globe’s space', () => {
    const { root, onInsets, zoomRail } = page({
      hud: { ...HUD, height: 100 },
      natural: 100,
      cards: [{ box: CARD }],
    });
    expect(onInsets).toHaveBeenCalledWith(0, 540, 0);
    expect(root.style.getPropertyValue('--free-bottom')).toBe('540px');
    expect(root.style.getPropertyValue('--hud-bottom')).toBe('116px');
    // What stands at the top goes beside it.
    expect(root.style.getPropertyValue('--hud-beside')).toBe('556px');
    expect(zoomRail.classList.contains('is-cramped')).toBe(false);
  });

  it('Given a date panel across the width (a phone), Then it takes from the top too, and a cramped rail says so', () => {
    const { root, onInsets, zoomRail } = page({
      hud: { top: 16, left: 16, width: 1400, height: 300 },
      natural: 300,
      cards: [{ box: { ...CARD, top: 500, height: 400 } }],
    });
    expect(onInsets).toHaveBeenCalledWith(316, 400, 0);
    // What stands at the top goes under it, with the whole width.
    expect(root.style.getPropertyValue('--hud-beside')).toBe('0px');
    expect(zoomRail.classList.contains('is-cramped')).toBe(false);
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true });
    window.dispatchEvent(new Event('resize'));
    expect(zoomRail.classList.contains('is-cramped')).toBe(true);
  });

  it('keeps the lunar echo clear of the date panel until the flight ends', () => {
    const { root, onInsets } = page({
      hud: { ...HUD, height: 180 },
      natural: 180,
      cards: [{ box: { ...CARD, top: 500, height: 400 } }],
    });
    const flight = document.createElement('div');
    flight.className = 'flare-arrival';
    root.append(flight);
    root.dispatchEvent(new Event('science-resize'));
    expect(onInsets).toHaveBeenLastCalledWith(0, 400, 446);
    flight.remove();
    root.dispatchEvent(new Event('science-resize'));
    expect(onInsets).toHaveBeenLastCalledWith(0, 400, 0);
  });

  it('keeps a fitted planet clear of the lower corner of the Life controls', () => {
    const { top, onInsets } = page({
      hud: { ...HUD, height: 180 },
      natural: 180,
      cards: [{ box: { ...CARD, top: 500, height: 400 } }],
    });
    const switcher = document.createElement('div');
    switcher.className = 'earth-life';
    top.append(switcher);
    observed?.();
    const left = Number(onInsets.mock.calls.at(-1)?.[2]);
    const centre = (1440 + left) / 2;
    expect(Math.hypot(centre - 556, 250 - 196)).toBeCloseTo(250);
    switcher.hidden = true;
    observed?.();
    expect(onInsets).toHaveBeenLastCalledWith(0, 400, 0);
  });

  it('Given a narrow date panel reaching past the middle of the free height, Then the globe moves over to its right (#946)', () => {
    const { root, onInsets } = page({
      hud: { ...HUD, height: 300 },
      natural: 300,
      cards: [{ box: { ...CARD, top: 560, height: 340 } }],
    });
    // Free height 0–560, its middle 280; the panel reaches 316.
    expect(onInsets).toHaveBeenCalledWith(0, 340, 16 + 540);
    expect(root.style.getPropertyValue('--free-left')).toBe('556px');
  });
});

it('reserves the visible science sheet while keeping its clock anchor fixed', () => {
  const { root } = page({ hud: { ...HUD, height: 100 }, natural: 100, cards: [{ box: CARD }] });
  const column = document.createElement('div');
  column.className = 'globe-panels';
  column.dataset['position'] = 'half';
  boxed(column, { top: 170, left: 12, width: 360, height: 180 });
  root.append(column);
  // What fits itself to the free space hears of each change (the Galaxy's stop, #2331).
  const heard = vi.fn();
  root.addEventListener('free-space', heard);
  column.dispatchEvent(new Event('science-resize', { bubbles: true }));
  root.removeEventListener('free-space', heard);
  expect(heard).toHaveBeenCalledTimes(1);
  expect(root.style.getPropertyValue('--free-bottom')).toBe('730px');
  expect(root.style.getPropertyValue('--clock-bottom')).toBe('540px');
});

it('tells the bar while the panels’ sheet is open over the globe, and when it is put away (#2392)', () => {
  const { root, bottom } = page({
    hud: { ...HUD, height: 100 },
    natural: 100,
    cards: [{ box: CARD }],
  });
  // No sheet: a wide screen, or no panel.
  expect(bottom.dataset['sheetOpen']).toBe('false');
  const column = document.createElement('div');
  column.className = 'globe-panels';
  column.dataset['position'] = 'half';
  boxed(column, { top: 170, left: 12, width: 360, height: 180 });
  root.append(column);
  const told = () => {
    column.dispatchEvent(new Event('science-resize', { bubbles: true }));
    return bottom.dataset['sheetOpen'];
  };
  expect(told()).toBe('true');
  column.dataset['position'] = 'full';
  expect(told()).toBe('true');
  // Map keeps the same picker beside the fold even with the year's controls open.
  const key = document.createElement('div');
  key.className = 'futures-key';
  const path = document.createElement('select');
  path.className = 'history-path';
  const compare = document.createElement('select');
  compare.className = 'history-path history-compare';
  const fold = document.createElement('button');
  fold.className = 'bar-fold';
  bottom.append(key, fold, path, compare);
  column.dataset['position'] = 'map';
  expect(told()).toBe('false');
  expect(path.nextElementSibling).toBe(fold);
  column.dataset['position'] = 'half';
  expect(told()).toBe('true');
  expect(path.nextElementSibling).toBe(compare);
  // A sheet with nothing in it takes no room, and covers nothing.
  column.dataset['position'] = 'half';
  boxed(column, { top: 170, left: 12, width: 360, height: 0 });
  expect(told()).toBe('false');
});

describe('what the column of panels beside the globe stands on (#2389)', () => {
  /** Draw the column `left` from the screen's edge and `width` wide, and tell the page. */
  function place(column: HTMLElement, left: number, width = 300): void {
    boxed(column, { top: 237, left, width, height: 420 });
    column.dispatchEvent(new Event('panels-placed', { bubbles: true }));
  }
  function column(root: HTMLElement, left: number, width = 300): HTMLElement {
    const made = document.createElement('div');
    made.className = 'globe-panels';
    root.append(made);
    place(made, left, width);
    return made;
  }
  const floor = (root: HTMLElement): string => root.style.getPropertyValue('--panels-bottom');
  const wide = () => page({ hud: { ...HUD, height: 100 }, natural: 100, cards: [{ box: CARD }] });

  it('Given a wide screen, where the bar stops short of it, Then the bottom of the screen', () => {
    const { root } = wide();
    // Without a column the fallback holds: the room the bottom's cards take.
    expect(floor(root)).toBe('');
    // The column ends at 316; the bar starts at 340.
    column(root, 16);
    expect(floor(root)).toBe('0px');
  });

  it('Given a bar that reaches under it, or nearly, Then the bar', () => {
    for (const left of [132, 320]) {
      const { root } = page({
        hud: { ...HUD, height: 100 },
        natural: 100,
        cards: [{ box: { ...CARD, left } }],
      });
      column(root, 16);
      expect(floor(root)).toBe('');
    }
  });

  it('When its grip moves it over the bar and past it, Then the bar, and the bottom again', () => {
    const { root } = wide();
    const made = column(root, 16);
    place(made, 160);
    expect(floor(root)).toBe('');
    // The bar ends at 1100.
    place(made, 1124);
    expect(floor(root)).toBe('0px');
  });

  it('Given the column not drawn, or a phone’s sheet, Then nothing changes', () => {
    const { root } = wide();
    const made = column(root, 16, 0);
    expect(floor(root)).toBe('');
    made.dataset['position'] = 'half';
    place(made, 12, 360);
    expect(floor(root)).toBe('');
  });

  it('Given the Galaxy’s drawer across the screen, Then the column stays over it', () => {
    const { root } = wide();
    const made = column(root, 16);
    expect(floor(root)).toBe('0px');
    const drawer = document.createElement('section');
    drawer.className = 'galaxy-drawer';
    boxed(drawer, { top: 300, left: 12, width: 1416, height: 40 });
    root.append(drawer);
    // The drawer tells the page of its size, as it does.
    made.dispatchEvent(new Event('science-resize', { bubbles: true }));
    expect(floor(root)).toBe('');
    drawer.hidden = true;
    made.dispatchEvent(new Event('science-resize', { bubbles: true }));
    expect(floor(root)).toBe('0px');
  });
});

it('gives the Galaxy’s open drawer its room, standing on the clock (#2333)', () => {
  const { root } = page({ hud: { ...HUD, height: 100 }, natural: 100, cards: [{ box: CARD }] });
  const drawer = document.createElement('section');
  drawer.className = 'galaxy-drawer';
  drawer.dataset['position'] = 'map';
  boxed(drawer, { top: 300, left: 12, width: 360, height: 40 });
  root.append(drawer);
  const resized = (): void => {
    drawer.dispatchEvent(new Event('science-resize', { bubbles: true }));
  };
  // At rest the row floats over the picture: the globe keeps the space.
  resized();
  expect(root.style.getPropertyValue('--under-drawer')).toBe('540px');
  expect(root.style.getPropertyValue('--free-bottom')).toBe('540px');
  // Open, the globe is centred in what is left over it.
  drawer.dataset['position'] = 'half';
  boxed(drawer, { top: 120, left: 12, width: 360, height: 220 });
  resized();
  expect(root.style.getPropertyValue('--free-bottom')).toBe('780px');
  expect(root.style.getPropertyValue('--under-drawer')).toBe('540px');
  drawer.hidden = true;
  resized();
  expect(root.style.getPropertyValue('--free-bottom')).toBe('540px');
});

it('gives the story of a wind on the Galaxy its room where it is as wide as the screen', () => {
  const { root } = page({ hud: { ...HUD, height: 100 }, natural: 100, cards: [{ box: CARD }] });
  const story = document.createElement('section');
  story.className = 'sky-notes wind-notes';
  root.append(story);
  const bottom = (box: Parameters<typeof boxed>[1]): string => {
    boxed(story, box);
    story.dispatchEvent(new Event('science-resize', { bubbles: true }));
    return root.style.getPropertyValue('--free-bottom');
  };
  const wide = window.innerWidth;
  expect(bottom({ top: 120, left: 8, width: 0.8 * wide, height: 220 })).toBe('780px');
  // In a wide screen's corner it lies beside the Galaxy.
  expect(bottom({ top: 120, left: 14, width: 0.3 * wide, height: 220 })).toBe('540px');
});

it('keeps a pin above its full-width questions and releases the space on close', () => {
  const { why, onInsets } = page({ hud: { ...HUD, height: 100 }, natural: 100, cards: [] });
  why.open = true;
  why.classList.add('is-here');
  boxed(why, { top: 16, left: 1024, width: 400, height: 240 });
  observed?.();
  expect(onInsets).toHaveBeenLastCalledWith(0, 0, 0);
  Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
  boxed(why, { top: 600, left: 0, width: 390, height: 300 });
  observed?.();
  expect(onInsets).toHaveBeenLastCalledWith(116, 300, 0);
  why.open = false;
  observed?.();
  expect(onInsets).toHaveBeenLastCalledWith(116, 0, 0);
});

it('Given a thing told of under a chart in deep time, Then it stands beside the bar where both have room', () => {
  const { root, bottom } = page({ hud: HUD, natural: 700, cards: [{ box: CARD, deep: true }] });
  const beside = () => {
    root.dispatchEvent(new Event('science-resize'));
    return root.hasAttribute('data-told-beside');
  };
  bottom.dataset['deep'] = 'on';
  expect(beside()).toBe(false);
  const corner = document.createElement('section');
  corner.className = 'thing-notes';
  corner.toggleAttribute('data-open', true);
  root.append(corner);
  const chart = document.createElement('div');
  chart.className = 'deep-chart-slot';
  bottom.append(chart);
  // With no chart the bar is low, and there is room above it.
  expect(beside()).toBe(false);
  Object.defineProperty(chart, 'offsetHeight', { value: 260 });
  expect(beside()).toBe(true);
  Object.defineProperty(window, 'innerWidth', { value: 820, configurable: true });
  expect(beside()).toBe(false);
  Object.defineProperty(window, 'innerWidth', { value: 1440, configurable: true });
  bottom.dataset['deep'] = 'off';
  expect(beside()).toBe(false);
});
