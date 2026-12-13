// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { aboutMethod } from '../sources/datingMethods';
import { concordiaReading } from './concordia';
import { withMethodModel } from './methodModels';

describe('uranium–lead’s concordia, to move (#1489)', () => {
  it('says what it shows: on the curve with all its lead, off it but still pointing back with some lost', () => {
    expect(concordiaReading(0)).toBe(
      'All its lead kept: both clocks read 4,404 million years, and the crystal sits on the curve.',
    );
    expect(concordiaReading(0.4)).toBe(
      '40% of its lead lost: the uranium-238 clock reads 2,982 million years, the uranium-235 clock 3,894 million. Off the curve, the crystal still sits on the straight line back to its true age, 4,404 million years, and the ratio of its two leads still gives 4,404 million.',
    );
  });

  it('Given uranium–lead’s card, Then it carries the concordia, a group with a slider; other clocks carry none', () => {
    const card = withMethodModel('u-pb', aboutMethod('u-pb'));
    expect(card.model?.controls).toBe(true);
    expect(withMethodModel('k-ar', aboutMethod('k-ar')).model).toBeUndefined();
    const host = document.createElement('div');
    const stop = card.model?.mount(host);
    const slider = host.querySelector<HTMLInputElement>('input[type="range"]');
    const crystal = host.querySelector('.concordia-crystal');
    const truth = host.querySelector('.concordia-truth');
    expect(slider?.getAttribute('aria-label')).toBe('Lead lost, in percent');
    expect(Number(crystal?.getAttribute('cx'))).toBeCloseTo(Number(truth?.getAttribute('cx')), 0);
    if (slider === null) throw new Error('no slider');
    slider.value = '40';
    slider.dispatchEvent(new Event('input'));
    expect(Number(crystal?.getAttribute('cx'))).toBeLessThan(Number(truth?.getAttribute('cx')));
    expect(host.querySelector('[data-testid="concordia-reading"]')?.textContent).toBe(
      concordiaReading(0.4),
    );
    stop?.();
    expect(host.children).toHaveLength(0);
  });
});
