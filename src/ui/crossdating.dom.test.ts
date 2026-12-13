// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { aboutMethod } from '../sources/datingMethods';
import { crossdatingReading } from './crossdating';
import { withMethodModel } from './methodModels';

describe('crossdating, to try (#1491)', () => {
  it('says how well the beam agrees, and its years where it matches', () => {
    expect(crossdatingReading(2000)).toMatch(
      /^With its outer ring at 2000, the beam’s rings and the master’s hardly agree \(agreement −?0\.\d\d, where 1 is a perfect match\)\. Slide it until they do\.$/,
    );
    expect(crossdatingReading(1903)).toMatch(
      /^It matches: with its outer ring at 1903, the beam’s wide and narrow rings fall on the master’s \(agreement 0\.9\d\)\. So its rings grew from 1864 to 1903, and with its bark edge, the tree was felled in 1903\.$/,
    );
  });

  it('Given tree rings’ card, Then it carries the master and a beam to slide until it matches', () => {
    const card = withMethodModel('dendro', aboutMethod('dendro'));
    expect(card.model?.controls).toBe(true);
    const host = document.createElement('div');
    const stop = card.model?.mount(host);
    const slider = host.querySelector<HTMLInputElement>('input[type="range"]');
    if (slider === null) throw new Error('no slider');
    expect(slider.getAttribute('aria-label')).toBe('Year of the beam’s outer ring');
    expect(host.querySelector('.crossdating-beam.is-match')).toBeNull();
    slider.value = '1903';
    slider.dispatchEvent(new Event('input'));
    expect(host.querySelector('.crossdating-beam.is-match')).not.toBeNull();
    expect(host.querySelector('[data-testid="crossdating-reading"]')?.textContent).toBe(
      crossdatingReading(1903),
    );
    stop?.();
    expect(host.children).toHaveLength(0);
  });
});
