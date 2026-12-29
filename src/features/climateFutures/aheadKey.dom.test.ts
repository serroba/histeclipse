// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import raw from '../../../public/data/warming-levels/index.json';
import type { WarmingLevels } from '../../data/warmingLevels';
import type { LayerHost } from '../../globe/layerHost';
import { aheadAt } from './ahead';
import { aheadKey, keyWords } from './aheadKey';

const index = raw as unknown as WarmingLevels;

describe('the projected map’s key past today (#2181)', () => {
  it('keeps the curve map key out of the sheet, labels the actual map, and offers the switch', () => {
    const container = document.createElement('div');
    const toggle = vi.fn();
    const key = aheadKey(vi.fn(), vi.fn(), toggle)({ container } as unknown as LayerHost);
    const curve = container.querySelector<HTMLElement>('.curve-map-key');
    const button = curve?.querySelector<HTMLButtonElement>('[role="switch"]');
    const projected = {
      curve: 'temperature' as const,
      measured: null,
      ahead: aheadAt(index, 'SSP2-4.5', 2075),
      year: 2075,
    };
    key.update(projected);
    expect(container.querySelector<HTMLElement>('.climate-ahead')?.hidden).toBe(true);
    expect(curve?.hidden).toBe(false);
    expect(curve?.textContent).toContain('+2 °C level');
    expect(button?.getAttribute('aria-checked')).toBe('true');
    button?.click();
    expect(toggle).toHaveBeenCalledOnce();
    key.update({ ...projected, curve: 'natural', ahead: null });
    expect(curve?.textContent).toContain('Natural Earth');
    expect(button?.getAttribute('aria-checked')).toBe('false');
    key.update({
      ...projected,
      year: 2027,
      measured: { from: 2020, to: 2024 },
      ahead: aheadAt(index, 'SSP2-4.5', 2027),
    });
    expect(curve?.textContent).toContain('2020–2024');
    key.update({ ...projected, year: 1800, ahead: null });
    expect(curve?.textContent).toContain('Maps from 1851');
    key.update(null);
    expect(curve?.hidden).toBe(true);
  });

  it('names the level, shows the map’s own scale and hatching, and opens the sources', () => {
    const container = document.createElement('div');
    const sources = vi.fn();
    const back = vi.fn();
    const key = aheadKey(sources, back)({ container } as unknown as LayerHost);
    const root = container.querySelector<HTMLElement>('.climate-ahead');
    expect(root?.hidden).toBe(true);
    expect(root?.getAttribute('aria-label')).toBe('Temperature on the globe');

    key.update({ measured: null, ahead: aheadAt(index, 'SSP5-8.5', 2090), year: 2090 });
    expect(root?.hidden).toBe(false);
    expect(root?.dataset['level']).toBe('4');
    expect(root?.querySelector('.climate-ahead-title')?.textContent).toBe(
      'Projected at 4°C of global warming',
    );
    expect(root?.querySelector('.climate-ahead-said')?.textContent).toContain(
      'the Very high path has passed by 2090',
    );
    expect(root?.querySelector('.climate-ahead-timing')?.textContent).toContain(
      'Passed around 2085',
    );
    const [record, legend] = root?.querySelectorAll<HTMLElement>('.climate-ahead-legend') ?? [];
    expect(record?.hidden).toBe(true);
    expect(legend?.hidden).toBe(false);
    expect(legend?.querySelector('.climate-scale.is-temperature')).not.toBeNull();
    expect(
      [...(legend?.querySelectorAll('.climate-key span') ?? [])].map((each) => each.textContent),
    ).toEqual(['Agree', 'Weak signal', 'Disagree']);

    root?.querySelector<HTMLButtonElement>('.climate-sources')?.click();
    expect(sources).toHaveBeenLastCalledWith('futures');

    // A measured map: its years, its own scale without hatching, and its own sources.
    key.update({ measured: { from: 1996, to: 2000 }, ahead: null, year: 2000 });
    expect(root?.dataset['level']).toBe('measured');
    expect(root?.querySelector('.climate-ahead-title')?.textContent).toBe('Measured, 1996–2000');
    expect([record?.hidden, legend?.hidden]).toEqual([false, true]);
    root?.querySelector<HTMLButtonElement>('.climate-sources')?.click();
    expect(sources).toHaveBeenLastCalledWith('temperature');
    expect(root?.dataset['line']).toBe('Measured, 1996–2000');
    key.update({ measured: null, ahead: null, year: 2000, back: 'Back to 2050', failed: true });
    expect(root?.textContent).toContain('Could not load measurements.');
    root?.querySelector<HTMLButtonElement>('.climate-pick')?.click();
    expect(back).toHaveBeenCalledOnce();
    key.update(null);
    expect(root?.dataset['line']).toBeUndefined();
  });

  it('before the path’s first level, says when the maps begin, with no scale to read', () => {
    const container = document.createElement('div');
    const key = aheadKey(vi.fn(), vi.fn())({ container } as unknown as LayerHost);
    const root = container.querySelector<HTMLElement>('.climate-ahead');
    key.update({ measured: null, ahead: aheadAt(index, 'SSP1-1.9', 2030), year: 2030 });
    expect(root?.dataset['level']).toBe('none');
    expect(root?.querySelector('.climate-ahead-title')?.textContent).toBe('No projected map yet');
    expect(root?.querySelector('.climate-ahead-said')?.textContent).toContain(
      'on the Very low path, around 2035',
    );
    expect(root?.querySelectorAll('.climate-ahead-legend:not([hidden])')).toHaveLength(0);
    expect(root?.querySelector('.climate-ahead-timing')?.textContent).toBe('');

    key.update(null);
    expect(root?.hidden).toBe(true);
  });

  it('says a measured map is the latest, or is held until the path’s first level', () => {
    const measured = { from: 2020, to: 2024 };
    expect(keyWords({ measured, ahead: null, year: 2024 }).timing).toBe('');
    expect(keyWords({ measured, ahead: null, year: 2026 }).timing).toBe(
      'The latest five years on this map.',
    );
    const held = keyWords({ measured, ahead: aheadAt(index, 'SSP1-1.9', 2030), year: 2030 });
    expect(held.title).toBe('Measured, 2020–2024');
    expect(held.said).toContain('around 2035');
    expect(held.said).toContain('Until then the globe keeps the latest years measured.');
    expect(keyWords({ measured: null, ahead: null, year: 2020 }).title).toBe(
      'Loading measurements…',
    );
  });
});
