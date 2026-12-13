// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { aboutMethod } from '../sources/datingMethods';
import { bleachReading, storeAt } from './bleachRefill';
import { withMethodModel } from './methodModels';

/** The card's drawing for `reset`'s method, mounted, with its slider, button and words. */
function mounted(method: 'osl' | 'tl') {
  const host = document.createElement('div');
  withMethodModel(method, aboutMethod(method)).model?.mount(host);
  const slider = host.querySelector<HTMLInputElement>('input[type="range"]');
  const play = host.querySelector('button');
  const reading = host.querySelector('[data-testid="bleach-reading"]');
  if (slider === null || play === null || reading === null) throw new Error('not drawn');
  return { slider, play, reading };
}

/** Motion as the reader prefers it, `reduce` or not. */
function preferReducedMotion(reduce: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    (query: string) => ({ matches: reduce && query.includes('reduce') }) as MediaQueryList,
  );
}

describe('luminescence’s clock, played (#1492)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('Given reduced motion, When Play is pressed, Then it jumps to the end', () => {
    preferReducedMotion(true);
    const { slider, play, reading } = mounted('tl');
    play.click();
    expect(slider.value).toBe('100');
    expect(reading.textContent).toBe(bleachReading('fire', 1));
  });

  it('When Play is pressed, Then it plays frame by frame to the end; pressed again, it pauses', () => {
    preferReducedMotion(false);
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.spyOn(performance, 'now').mockReturnValue(0);
    const { slider, play, reading } = mounted('osl');
    play.click();
    expect(play.textContent).toBe('Pause');
    frames.shift()?.(3000);
    expect(slider.value).toBe('50');
    play.click();
    expect(play.textContent).toBe('Play');
    expect(cancelAnimationFrame).toHaveBeenCalled();
    play.click();
    frames.splice(0).at(-1)?.(99_999);
    expect(slider.value).toBe('100');
    expect(play.textContent).toBe('Play');
    expect(reading.textContent).toBe(bleachReading('daylight', 1));
    // From the end, Play starts again from the reset.
    play.click();
    frames.splice(0).at(-1)?.(0);
    expect(slider.value).toBe('0');
  });

  it('empties the store, then fills it while buried, levelling off', () => {
    expect(storeAt(0).phase).toBe('reset');
    expect(storeAt(0.2)).toEqual({ phase: 'buried', years: 0, full: 0 });
    expect(storeAt(0.6).full).toBeGreaterThan(storeAt(0.4).full);
    expect(storeAt(1).full).toBeGreaterThan(0.94);
    expect(storeAt(1).years).toBe(150_000);
  });

  it('says it in words: by daylight in years, by a fire without them', () => {
    expect(bleachReading('daylight', 0)).toBe(
      'In daylight, the grain’s store empties: 70% full, and falling to zero.',
    );
    expect(bleachReading('daylight', 0.2)).toBe(
      'The clock starts: buried out of the light, its store is empty.',
    );
    expect(bleachReading('daylight', 0.6)).toBe(
      'Buried out of the light for 75,000 years, its store is 78% full.',
    );
    expect(bleachReading('daylight', 1)).toBe(
      'Buried out of the light for 150,000 years, its store is 95% full: nearly full, and the clock is running out.',
    );
    expect(bleachReading('fire', 0)).toBe(
      'In the fire, the flint’s store empties: 70% full, and falling to zero.',
    );
    expect(bleachReading('fire', 0.6)).toBe('Cooled and buried, its store is 78% full.');
  });

  it('Given optical dating’s card, Then the grain fills as the slider moves; thermoluminescence has its own', () => {
    const card = withMethodModel('osl', aboutMethod('osl'));
    expect(card.model?.controls).toBe(true);
    expect(withMethodModel('tl', aboutMethod('tl')).model?.label).toContain('A flint');
    const host = document.createElement('div');
    const stop = card.model?.mount(host);
    const slider = host.querySelector<HTMLInputElement>('input[type="range"]');
    if (slider === null) throw new Error('no slider');
    expect(host.querySelector('.bleach-level')?.getAttribute('height')).not.toBe('0.0');
    slider.value = '20';
    slider.dispatchEvent(new Event('input'));
    expect(host.querySelector('.bleach-level')?.getAttribute('height')).toBe('0.0');
    slider.value = '100';
    slider.dispatchEvent(new Event('input'));
    expect(Number(host.querySelector('.bleach-level')?.getAttribute('height'))).toBeGreaterThan(90);
    expect(host.querySelector('[data-testid="bleach-reading"]')?.textContent).toBe(
      bleachReading('daylight', 1),
    );
    expect(host.querySelector('button')?.textContent).toBe('Play');
    stop?.();
    expect(host.children).toHaveLength(0);
  });
});
