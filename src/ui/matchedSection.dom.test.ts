// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { aboutMethod } from '../sources/datingMethods';
import { sectionReading } from './matchedSection';
import { withMethodModel } from './methodModels';

describe('the magnetic barcode as a clock, a section to match (#1490)', () => {
  it('says how much of the section matches, and its ages where it fits', () => {
    expect(sectionReading(0)).toMatch(
      /^With its top at 0\.00 million years, \d+% of the section matches the time scale\. Slide it until every stretch fits\.$/,
    );
    expect(sectionReading(0.6)).toBe(
      'It fits: with its top at 0.60 million years, every stretch of the section matches the time scale. So its top is 0.60 million years old and its base 2.80 million years, and the short normal stretch in its lower part is the Olduvai.',
    );
  });

  it('Given magnetic polarity’s card, Then it carries the barcode and a section to slide until it fits', () => {
    const card = withMethodModel('magnetostratigraphy', aboutMethod('magnetostratigraphy'));
    expect(card.model?.controls).toBe(true);
    const host = document.createElement('div');
    const stop = card.model?.mount(host);
    const slider = host.querySelector<HTMLInputElement>('input[type="range"]');
    if (slider === null) throw new Error('no slider');
    expect(slider.getAttribute('aria-label')).toBe('Age of the section’s top, in million years');
    expect(host.querySelector('.section-rock.is-fit')).toBeNull();
    slider.value = '0.6';
    slider.dispatchEvent(new Event('input'));
    expect(host.querySelector('.section-rock.is-fit')).not.toBeNull();
    expect(host.querySelector('[data-testid="section-reading"]')?.textContent).toBe(
      sectionReading(0.6),
    );
    stop?.();
    expect(host.children).toHaveLength(0);
  });
});
