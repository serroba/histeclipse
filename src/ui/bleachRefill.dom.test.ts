// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { aboutMethod } from '../sources/datingMethods';
import { bleachReading, storeAt } from './bleachRefill';
import { withMethodModel } from './methodModels';

describe('luminescence’s clock, played (#1492)', () => {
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
