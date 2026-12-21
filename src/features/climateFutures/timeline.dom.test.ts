// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import paths from '../../../public/data/ssp-pathways/index.json';
import levels from '../../../public/data/warming-levels/index.json';
import type { Pathways } from '../../data/emissions';
import type { WarmingLevels } from '../../data/warmingLevels';
import { DEFAULT_CLIMATE } from '../../state/slices/climate';
import { timeline } from './timeline';

const data = paths as unknown as Pathways;
const index = levels as unknown as WarmingLevels;

afterEach(() => {
  vi.useRealTimers();
});

describe('Playing a scenario', () => {
  it('jumps to the midpoint of each published crossing and keeps the full dates visible', () => {
    const change = vi.fn();
    const view = timeline(change);
    view.update(index, DEFAULT_CLIMATE, data, false);
    expect(view.root.textContent).toContain('43.5 Gt');
    expect(view.root.textContent).toContain('507 ppm');
    expect(view.root.querySelector('.is-latest')?.textContent).toContain('1.5°C');
    const periods = view.root.querySelectorAll<HTMLButtonElement>('.climate-crossings button');
    expect(periods[1]?.textContent).toContain('2043–2062');
    periods[1]?.click();
    expect(change).toHaveBeenCalledWith({ year: 2053 });
    expect(periods[2]?.disabled).toBe(true);
    const picker = view.root.querySelector('select');
    if (!picker) throw new Error('Missing scenario selector');
    picker.value = 'SSP5-8.5';
    picker.dispatchEvent(new Event('change'));
    expect(change).toHaveBeenCalledWith({ scenario: 'SSP5-8.5' });
    view.update(index, { ...DEFAULT_CLIMATE, year: 2085, scenario: 'SSP5-8.5' }, data, false);
    expect(view.root.textContent).toContain('Potsdam Institute');
    expect(view.root.textContent).toContain('≈');
    expect(view.root.querySelector('.is-latest')?.textContent).toContain('4°C');
  });

  it('keeps the dates interactive while emissions load or fail', () => {
    const view = timeline(vi.fn());
    view.update(index, { ...DEFAULT_CLIMATE, year: 2020 }, null, false);
    expect(view.root.textContent).toContain('Loading');
    expect(view.root.textContent).toContain('No crossing of 1.5°C yet');
    view.update(index, DEFAULT_CLIMATE, null, true);
    expect(view.root.textContent).toContain('unavailable');
    expect(view.root.textContent).toContain('2043–2062');
  });
  it('pauses at 2100, replays from 2020 and respects scrubbing and cancellation', () => {
    vi.useFakeTimers();
    const change = vi.fn();
    const view = timeline(change);
    view.update(index, { ...DEFAULT_CLIMATE, year: 2099 }, data, false);
    const play = view.root.querySelector<HTMLButtonElement>('.climate-play button');
    const input = view.root.querySelector('input');
    if (!input || !play) throw new Error('Missing clock controls');
    play.click();
    vi.advanceTimersByTime(400);
    expect(change).toHaveBeenLastCalledWith({ year: 2100 });
    expect(play.textContent).toBe('Play');
    view.update(index, { ...DEFAULT_CLIMATE, year: 2100 }, data, false);
    play.click();
    expect(change).toHaveBeenLastCalledWith({ year: 2020 });
    play.click();
    expect(play.textContent).toBe('Play');
    view.update(index, DEFAULT_CLIMATE, data, false);
    play.click();
    vi.advanceTimersByTime(400);
    expect(change).toHaveBeenLastCalledWith({ year: 2051 });
    input.value = '2034';
    input.dispatchEvent(new Event('input'));
    expect(play.textContent).toBe('Play');
    play.click();
    view.stop();
    vi.advanceTimersByTime(500);
    expect(change).toHaveBeenLastCalledWith({ year: 2034 });
  });
});
