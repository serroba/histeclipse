// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { DEFAULT_CLIMATE } from '../../state/slices/climate';
import type { ViewState } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import { TICKS } from './heatWorkModel';
import { futuresKey, keyShown, mapShown } from './mapKey';
import { RISK_ORDER, RISKS } from './thamesRisk';

function mount(page: ViewState['climate']['page'] = 'timeline') {
  const bar = document.createElement('div');
  const placed: (string | undefined)[] = [];
  let state = { climate: { ...DEFAULT_CLIMATE, page } } as ViewState;
  const hours = vi.fn();
  const context = {
    overPage: {
      add: (element: HTMLElement, placement?: string) => {
        placed.push(placement);
        bar.append(element);
      },
    },
    change: (update: (from: ViewState) => ViewState) => {
      state = update(state);
    },
  } as unknown as FeatureContext<'overPage'>;
  const key = futuresKey(context, hours);
  const root = bar.firstElementChild as HTMLElement;
  /** What is in the line after the maps' row: its words and the figures under its colours. */
  const seen = () =>
    [...root.children]
      .filter((part) => !part.hasAttribute('hidden') && !part.matches('.futures-picks, select'))
      .map(
        (part) =>
          [...part.querySelectorAll('span')].map((each) => each.textContent).join(' ') ||
          part.textContent,
      );
  const chips = [...root.querySelectorAll<HTMLButtonElement>('.futures-picks button')];
  const list = root.querySelector('select');
  if (list === null) throw new Error('No list of maps');
  const pressed = () =>
    chips.filter((chip) => chip.getAttribute('aria-pressed') === 'true').map((c) => c.textContent);
  return { key, root, placed, seen, chips, list, pressed, hours, climate: () => state.climate };
}

describe('the key to Climate futures’ map, over the years’ track (#2392)', () => {
  it('waits out of sight, over the years’ track, until a map is on the globe', () => {
    const { key, root, placed } = mount();
    expect(placed).toEqual(['years']);
    expect(root.hidden).toBe(true);
    // The bar folds and hides it with the other layers' keys.
    expect(root.classList.contains('ways-legend')).toBe(true);
    key.show({ map: 'areas' });
    expect(root.hidden).toBe(false);
    key.show(null);
    expect(root.hidden).toBe(true);
  });

  it('gives warming its colours, their ends, the level, and the hatching while it is drawn', () => {
    const { key, root, seen } = mount();
    key.show({ map: 'field', variable: 'temperature', level: 2, hatched: true });
    // The row names the map, so the line has no title of its own (#2403).
    expect(seen()).toEqual([
      '0°C +2 +4 +6 +8 ≥10',
      'with the world 2°C warmer than 1850–1900',
      'weak signal models disagree',
    ]);
    expect(root.querySelector('.is-temperature')).not.toBeNull();
    expect(root.dataset['map']).toBe('temperature');
    key.show({ map: 'field', variable: 'temperature', level: 1.5, hatched: false });
    expect(seen()).toEqual(['0°C +2 +4 +6 +8 ≥10', 'with the world 1.5°C warmer than 1850–1900']);
  });

  it('names both global levels in curtain order, including a side with no map', () => {
    const { key, seen } = mount();
    const field = { map: 'field', variable: 'temperature', level: 4, hatched: false } as const;
    const left = { path: 'SSP1-2.6', level: 1.5 } as const;
    const right = { path: 'SSP5-8.5', level: 4 } as const;
    key.show({ ...field, curtain: { left, right } });
    expect(seen().at(-1)).toBe('World +1.5°C / +4°C vs 1850–1900');
    key.show({ ...field, curtain: { left: { ...left, level: null }, right } });
    expect(seen().at(-1)).toBe('World no map / +4°C vs 1850–1900');
  });

  it('gives rainfall its own colours and ends', () => {
    const { key, root, seen } = mount();
    key.show({ map: 'field', variable: 'precipitation', level: 3, hatched: false });
    expect(seen()).toEqual(['≤−40% −20 0 +20 ≥40%', 'with the world 3°C warmer than 1850–1900']);
    expect(root.dataset['map']).toBe('precipitation');
  });

  it('counts the hours heat takes, for the study’s present or a warmer world', () => {
    const { key, root, seen } = mount();
    key.show({ map: 'hours', warmer: 0 });
    const ticks = TICKS.map((hours) => hours.toLocaleString('en')).join(' ');
    expect(seen()).toEqual(['Hours of heavy work lost to heat a year', ticks, 'in 2001–2020']);
    key.show({ map: 'hours', warmer: 2 });
    expect(seen().at(-1)).toBe('with the world 3°C warmer');
    expect(root.dataset['map']).toBe('hours');
  });

  it('gives London’s three aims in the colours the areas are drawn in', () => {
    const { key, root, seen } = mount();
    key.show({ map: 'areas' });
    expect(seen()).toEqual([
      'London’s plan',
      'less risk the same more risk',
      'than today, from the tide',
    ]);
    const swatches = [...root.querySelectorAll<HTMLElement>('.futures-aims i')];
    const drawn = RISK_ORDER.map((risk) => {
      const probe = document.createElement('i');
      probe.style.background = RISKS[risk].colour;
      return probe.style.background;
    });
    expect(swatches.map((swatch) => swatch.style.background)).toEqual(drawn);
  });
});

describe('the maps in a row at the head of the key (#2403)', () => {
  it('names the four and marks the one picked, in the row and in the phone’s list', () => {
    const { key, chips, list, pressed } = mount();
    key.show({ map: 'field', variable: 'temperature', level: 2, hatched: false }, 'warming');
    expect(chips.map((chip) => chip.textContent)).toEqual([
      'Warming',
      'Rain',
      'Coasts',
      'Work hours',
    ]);
    expect(pressed()).toEqual(['Warming']);
    expect(list.value).toBe('warming');
    expect(list.getAttribute('aria-label')).toBe('Map on the globe');
    // A map on its way is marked before its colours are here.
    key.show({ map: 'field', variable: 'temperature', level: 2, hatched: false }, 'hours');
    expect(pressed()).toEqual(['Work hours']);
    expect(list.value).toBe('hours');
  });

  it('puts the map picked on the globe: a field, the coasts, or the hours', () => {
    const { key, chips, list, hours, climate } = mount('coasts');
    key.show({ map: 'coasts' }, 'coasts');
    chips[1]?.click();
    expect(climate()).toMatchObject({ variable: 'precipitation', page: 'timeline' });
    expect(hours).toHaveBeenLastCalledWith(false);
    chips[3]?.click();
    expect(hours).toHaveBeenLastCalledWith(true);
    chips[2]?.click();
    expect(climate().page).toBe('coasts');
    expect(hours).toHaveBeenLastCalledWith(false);
    // The list does the same; what is not one of the maps asks for nothing.
    list.value = 'warming';
    list.dispatchEvent(new Event('change'));
    expect(climate()).toMatchObject({ variable: 'temperature', page: 'timeline' });
    hours.mockClear();
    list.value = '';
    list.dispatchEvent(new Event('change'));
    expect(hours).not.toHaveBeenCalled();
  });

  it('follows the visible coastline controls and removes stale symbols in gaps', () => {
    const { key, root, pressed } = mount('coasts');
    key.show({ map: 'coasts' }, 'coasts');
    const labels = () =>
      [...root.querySelectorAll('.futures-shore span:not([hidden])')].map((el) => el.textContent);
    key.coast('What if +50 cm', 'global');
    expect(root.querySelector('.futures-shore strong')?.textContent).toBe('What if +50 cm');
    expect(labels()).toEqual(['Reference', 'New water']);
    key.coast('Regional · 2050', 'regional');
    expect(labels()).toEqual(['Reference', 'New water', 'Exposed land']);
    key.coast('No outline', 'none');
    expect(labels()).toEqual([]);
    key.coast('Reference', 'reference');
    expect(labels()).toEqual([]);
    expect(pressed()).toEqual(['Coasts']);
    expect(root.dataset['map']).toBe('coasts');
  });

  it('offers the maps where none is on the globe, with none marked', () => {
    const { key, root, seen, pressed, list } = mount('amoc');
    key.show({ map: 'none' });
    expect(root.hidden).toBe(false);
    expect(seen()).toEqual([]);
    expect(pressed()).toEqual([]);
    expect(list.value).toBe('');
    expect(list.selectedOptions[0]?.textContent).toBe('No map');
  });

  it('leaves the globe to London’s plan while its areas are on it', () => {
    const { key, root, list } = mount();
    key.show({ map: 'areas' }, 'warming');
    expect(root.querySelector<HTMLElement>('.futures-picks')?.hidden).toBe(true);
    expect(list.hidden).toBe(true);
    key.show({ map: 'hours', warmer: 1 }, 'hours');
    expect(root.querySelector<HTMLElement>('.futures-picks')?.hidden).toBe(false);
    expect(list.hidden).toBe(false);
  });
});

describe('which map is on the globe', () => {
  const field = { variable: 'temperature', level: 2 } as const;
  const selection = { ...DEFAULT_CLIMATE, year: 2050 };
  const none = { areas: false, warmer: null };
  it('is a row’s own while it shows, else the field’s', () => {
    expect(mapShown({ areas: true, warmer: null }, field, selection)).toEqual({ map: 'areas' });
    expect(mapShown({ areas: false, warmer: 1 }, field, selection)).toEqual({
      map: 'hours',
      warmer: 1,
    });
    expect(mapShown(none, field, selection)).toEqual({ map: 'field', ...field, hatched: true });
    expect(mapShown(none, field, { ...selection, agreement: false })).toMatchObject({
      hatched: false,
    });
  });

  it('is the coasts’ on their page, and none while a field is on its way', () => {
    expect(mapShown(none, undefined, { ...selection, page: 'coasts' })).toEqual({ map: 'coasts' });
    expect(mapShown(none, undefined, selection)).toEqual({ map: 'none' });
  });

  it('is another’s to key while no path is shown', () => {
    expect(mapShown(none, field, null)).toBeNull();
    expect(keyShown(none, field, null, true)).toEqual([null, null]);
  });

  it('comes with the map picked', () => {
    expect(keyShown(none, field, selection, false)).toEqual([
      { map: 'field', ...field, hatched: true },
      'warming',
    ]);
    expect(keyShown(none, field, selection, true)[1]).toBe('hours');
    expect(keyShown(none, undefined, { ...selection, page: 'amoc' }, false)).toEqual([
      { map: 'none' },
      null,
    ]);
  });
});
