// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import type { FeatureContext } from '../feature';
import { TICKS } from './heatWorkModel';
import { futuresKey, mapShown } from './mapKey';
import { RISK_ORDER, RISKS } from './thamesRisk';

function mount() {
  const bar = document.createElement('div');
  const placed: (string | undefined)[] = [];
  const context = {
    overPage: {
      add: (element: HTMLElement, placement?: string) => {
        placed.push(placement);
        bar.append(element);
      },
    },
  } as unknown as FeatureContext<'overPage'>;
  const key = futuresKey(context);
  const root = bar.firstElementChild as HTMLElement;
  /** What is in the line: its words and the figures under its colours, as read. */
  const seen = () =>
    [...root.children]
      .filter((part) => !part.hasAttribute('hidden'))
      .map(
        (part) =>
          [...part.querySelectorAll('span')].map((each) => each.textContent).join(' ') ||
          part.textContent,
      );
  return { key, root, placed, seen };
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
    expect(seen()).toEqual([
      'Warmer than 1850–1900',
      '0°C +2 +4 +6 +8 ≥10',
      'with the world 2°C warmer',
      'weak signal models disagree',
    ]);
    expect(root.querySelector('.is-temperature')).not.toBeNull();
    expect(root.dataset['map']).toBe('temperature');
    key.show({ map: 'field', variable: 'temperature', level: 1.5, hatched: false });
    expect(seen()).toEqual([
      'Warmer than 1850–1900',
      '0°C +2 +4 +6 +8 ≥10',
      'with the world 1.5°C warmer',
    ]);
  });

  it('gives rainfall its own colours and ends', () => {
    const { key, root, seen } = mount();
    key.show({ map: 'field', variable: 'precipitation', level: 3, hatched: false });
    expect(seen()).toEqual([
      'Rainfall against 1850–1900',
      '≤−40% −20 0 +20 ≥40%',
      'with the world 3°C warmer',
    ]);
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

describe('which map is on the globe', () => {
  const field = { variable: 'temperature', level: 2 } as const;
  it('is a row’s own while it shows, else the field’s, else none', () => {
    expect(mapShown({ areas: true, warmer: null }, field, true)).toEqual({ map: 'areas' });
    expect(mapShown({ areas: false, warmer: 1 }, field, true)).toEqual({ map: 'hours', warmer: 1 });
    expect(mapShown({ areas: false, warmer: null }, field, true)).toEqual({
      map: 'field',
      ...field,
      hatched: true,
    });
    expect(mapShown({ areas: false, warmer: null }, undefined, true)).toBeNull();
  });
});
