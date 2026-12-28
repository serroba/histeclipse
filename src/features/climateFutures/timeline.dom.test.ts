// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import paths from '../../../public/data/ssp-pathways/index.json';
import levels from '../../../public/data/warming-levels/index.json';
import type { Pathways } from '../../data/emissions';
import type { WarmingLevels } from '../../data/warmingLevels';
import { DEFAULT_CLIMATE as CLIMATE } from '../../state/slices/climate';
import type { ClimateShown } from './shown';
import { timeline } from './timeline';

const DEFAULT_CLIMATE: ClimateShown = { ...CLIMATE, year: 2050 };

const data = paths as unknown as Pathways;
const index = levels as unknown as WarmingLevels;

describe('The path at the bar’s year', () => {
  it('jumps to the midpoint of each published crossing and keeps the full dates visible', () => {
    const change = vi.fn();
    const view = timeline(change);
    view.update(index, DEFAULT_CLIMATE, data, false);
    expect(view.world.textContent).toContain('43.5 Gt');
    expect(view.world.textContent).toContain('507 ppm');
    expect(view.world.querySelector('.is-latest')?.textContent).toContain('1.5°C');
    const periods = view.world.querySelectorAll<HTMLButtonElement>('.climate-crossings button');
    expect(periods[1]?.textContent).toContain('2043–2062');
    periods[1]?.click();
    expect(change).toHaveBeenCalledWith({ year: 2053 });
    expect(periods[2]?.disabled).toBe(true);
    view.pick(DEFAULT_CLIMATE);
    const picker = view.paths.querySelector('select');
    if (!picker) throw new Error('Missing scenario selector');
    picker.value = 'SSP5-8.5';
    picker.dispatchEvent(new Event('change'));
    expect(change).toHaveBeenCalledWith({ scenario: 'SSP5-8.5' });
    // Two paths' names stay over what is coloured by them; one path's controls scroll off.
    expect(view.paths.classList.contains('is-pair')).toBe(false);
    view.pick({ ...DEFAULT_CLIMATE, compare: 'SSP1-2.6' });
    expect(view.paths.classList.contains('is-pair')).toBe(true);
    view.update(index, { ...DEFAULT_CLIMATE, year: 2085, scenario: 'SSP5-8.5' }, data, false);
    expect(view.world.textContent).toContain('Potsdam Institute');
    expect(view.world.textContent).toContain('≈');
    expect(view.world.querySelector('.is-latest')?.textContent).toContain('4°C');
  });

  it('keeps the dates interactive while emissions load or fail', () => {
    const view = timeline(vi.fn());
    view.update(index, { ...DEFAULT_CLIMATE, year: 2020 }, null, false);
    expect(view.world.textContent).toContain('Loading');
    expect(view.world.textContent).toContain('No crossing of 1.5°C yet');
    view.update(index, DEFAULT_CLIMATE, null, true);
    expect(view.world.textContent).toContain('unavailable');
    expect(view.world.textContent).toContain('2043–2062');
  });

  it('has no clock of its own: no slider and no Play (#2182)', () => {
    const view = timeline(vi.fn());
    view.update(index, DEFAULT_CLIMATE, data, false);
    expect(view.world.querySelector('input')).toBeNull();
    expect(view.paths.querySelector('input')).toBeNull();
    expect(`${view.paths.textContent}${view.world.textContent}`).not.toContain('Play');
  });
});
