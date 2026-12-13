// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import type { ChemistryDrawing } from './chemistry';
import { ageMarks, chemistryLabel, chemistryModel, chemistrySvg } from './chemistryModel';

const drawing: ChemistryDrawing = {
  years: 16_500,
  ratio: 1.1,
  dates: [
    { years: 1035, th230: 0.012, u234: 1.2 },
    { years: 15000, th230: 0.17, u234: 1.4 },
  ],
  curves: [
    {
      u234: 1,
      points: [
        { years: 0, th230: 0 },
        { years: 16_500, th230: 0.14 },
      ],
    },
    {
      u234: 1.4,
      points: [
        { years: 0, th230: 0 },
        { years: 16_500, th230: 0.19 },
      ],
    },
  ],
};

describe('a cave’s uranium–thorium dates drawn (#1656)', () => {
  it('marks the years about five times, at a round step', () => {
    expect(ageMarks(16_500)).toEqual([5_000, 10_000, 15_000]);
    expect(ageMarks(450)).toEqual([100, 200, 300, 400]);
    expect(ageMarks(5_000_000)).toHaveLength(25);
  });

  it('Given a drawing, Then each date a dot over the two curves, the axes labelled', () => {
    const svg = chemistrySvg(drawing);
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelectorAll('.uth-date')).toHaveLength(2);
    expect(svg.querySelectorAll('.uth-curve')).toHaveLength(2);
    expect(svg.querySelector('.uth-curve.is-none-spare')).not.toBeNull();
    expect([...svg.querySelectorAll('.uth-tick-label')].map((each) => each.textContent)).toEqual([
      '1',
      '0',
      '5k',
      '10k',
      '15k',
    ]);
    expect(svg.textContent).toContain('²³⁴U/²³⁸U 1.4');
    expect(svg.textContent).toContain('equilibrium');
  });

  it('says what it shows, and mounts into the card and away', () => {
    expect(chemistryLabel(drawing)).toBe(
      '2 dates’ thorium-230 to uranium-238, rising with age towards 1, along the curve for ²³⁴U/²³⁸U 1.4, beside the dashed one for none to spare.',
    );
    expect(chemistryLabel({ ...drawing, curves: drawing.curves.slice(0, 1) })).toBe(
      '2 dates’ thorium-230 to uranium-238, rising with age towards 1.',
    );
    const model = chemistryModel(drawing);
    expect(model.caption).toMatch(/no uranium-234 to spare \(dashed\)/);
    const host = document.createElement('div');
    const stop = model.mount(host);
    expect(host.querySelector('svg.uth-drawing')).not.toBeNull();
    stop();
    expect(host.querySelector('svg')).toBeNull();
  });
});
