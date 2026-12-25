// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import levels from '../../../public/data/warming-levels/index.json';
import temperature from '../../../public/data/holocene-temperature.json';
import type { HoloceneTemperature } from '../../data/holoceneTemperature';
import type { WarmingLevels } from '../../data/warmingLevels';
import { defaultViewState, withLayer } from '../../state/viewState';
import { createWarmingScale, levelsShown } from './warmingScale';

const data = temperature as unknown as HoloceneTemperature;
const index = levels as unknown as WarmingLevels;

describe('the row of warming levels under the temperature strip (#2183)', () => {
  it('runs from the levels behind us through now to those ahead, on the path picked', () => {
    const [onMeasured, onLevel] = [vi.fn(), vi.fn()];
    const scale = createWarmingScale({ onMeasured, onLevel });
    expect(scale.root.hidden).toBe(true);
    const marks = () => [...scale.root.querySelectorAll('button')];
    const said = () => marks().map((each) => each.textContent);
    scale.render({ data, index: null, picked: 'SSP2-4.5', shown: null });
    expect(said()).toEqual(['0.5°1993', '1°2014', '+1.4°now', '1.5°', '2°', '3°', '4°']);
    // Before the crossings have loaded a level still opens its map.
    marks()[4]?.click();
    expect(onLevel).toHaveBeenLastCalledWith(2, null);

    scale.render({ data, index, picked: 'SSP2-4.5', shown: 2 });
    expect(said().slice(3)).toEqual(['1.5°~2031', '2°~2053', '3°—', '4°—']);
    expect(marks()[4]?.getAttribute('aria-pressed')).toBe('true');
    expect(marks()[4]?.getAttribute('aria-label')).toContain('Intermediate around 2053 (picked)');
    marks()[4]?.click();
    expect(onLevel).toHaveBeenLastCalledWith(2, 2053);
    marks()[5]?.click();
    expect(onLevel).toHaveBeenLastCalledWith(3, null);
    marks()[0]?.click();
    expect(onMeasured).toHaveBeenLastCalledWith(1993);
    marks()[2]?.click();
    expect(onMeasured).toHaveBeenLastCalledWith(2025);

    scale.render({ data, index, picked: 'SSP5-8.5', shown: null });
    expect(said().slice(3)).toEqual(['1.5°~2028', '2°~2042', '3°~2065', '4°~2085']);
    expect(marks()[4]?.getAttribute('aria-pressed')).toBe('false');
    scale.render(null);
    expect(scale.root.hidden).toBe(true);
  });

  it('draws the measured side again only when it changes', () => {
    const scale = createWarmingScale({ onMeasured: vi.fn(), onLevel: vi.fn() });
    const view = { data, index: null, picked: 'SSP2-4.5', shown: null } as const;
    scale.render(view);
    const first = scale.root.querySelector('button');
    scale.render(view);
    expect(scale.root.querySelector('button')).toBe(first);
    expect(first?.hidden).toBe(false);
  });

  it('shows with Temperature on over the years, where they run on past today', () => {
    const base = defaultViewState(new Date('2026-01-01T00:00:00Z'));
    const on = { ...base, layers: withLayer(base.layers, 'temperature', true) };
    const want = vi.fn();
    const crossings = { want, value: () => index };
    const records = { value: () => data };
    expect(levelsShown(base, records, { last: 2100 }, crossings)).toBeNull();
    expect(levelsShown(on, records, { last: 1950 }, crossings)).toBeNull();
    expect(levelsShown({ ...on, ma: 0 }, records, { last: 2100 }, crossings)).toBeNull();
    expect(levelsShown(on, { value: () => null }, { last: 2100 }, crossings)).toBeNull();
    expect(want).not.toHaveBeenCalled();
    expect(levelsShown(on, records, { last: 2100 }, crossings)).toMatchObject({ shown: null });
    expect(want).toHaveBeenCalledOnce();
    const map = {
      ...on,
      layers: withLayer(on.layers, 'futures', true),
      climate: { ...on.climate, page: 'map' as const, level: 3 as const },
    };
    expect(levelsShown(map, records, { last: 2100 }, crossings)?.shown).toBe(3);
  });
});
