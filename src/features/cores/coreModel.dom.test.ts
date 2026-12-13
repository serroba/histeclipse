// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import type { Core } from '../../data/cores';
import { coreDrawing, depthScale, labelPlaces, LEAD_HALF_LIFE } from './coreDrawing';
import { coreModel, coreSvg, drawingLabel } from './coreModel';

function core(extra: Partial<Core> = {}): Core {
  return {
    name: 'Trondheimsfjord',
    latitude: 63.48,
    longitude: 10.09,
    estimated: false,
    cored: 2011,
    setting: 'sea',
    peaks: { '1963': 23.5, '1986': 12.5 },
    events: [],
    releases: [],
    models: [],
    rate: 0.49,
    paper: 0,
    ...extra,
  };
}

describe('a sediment core drawn (#1502)', () => {
  it('Given markers, Then the core drawn to fit them, on a scale in cm, with lead-210 halving every 22.3 years at its rate', () => {
    const drawing = coreDrawing(core());
    expect(drawing?.depth).toBeCloseTo(23.5 * 1.4);
    expect(drawing?.markers).toEqual([
      { year: '1963', cm: 23.5 },
      { year: '1986', cm: 12.5 },
    ]);
    expect(drawing?.scale).toEqual([10, 20, 30]);
    expect(drawing?.lead[0]).toEqual({ cm: 0, left: 1 });
    const half = 0.49 * LEAD_HALF_LIFE;
    const near = drawing?.lead.find((point) => Math.abs(point.cm - half) < 0.5);
    expect(near?.left).toBeCloseTo(0.5, 1);
  });

  it('Given a rate alone, Then 150 years of it; markers alone, no curve; neither, no drawing', () => {
    expect(coreDrawing(core({ peaks: {} }))?.depth).toBeCloseTo(0.49 * 150);
    const markers = coreDrawing(core({ rate: null }));
    expect(markers?.lead).toEqual([]);
    expect(coreDrawing(core({ peaks: { '1963': 0.2 }, rate: null }))?.depth).toBe(1);
    expect(coreDrawing(core({ rate: null, peaks: {} }))).toBeNull();
    expect(coreModel(core({ rate: null, peaks: {} }))).toBeUndefined();
  });

  it('marks the depth about five times, at a round step', () => {
    expect(depthScale(4.2)).toEqual([1, 2, 3, 4]);
    expect(depthScale(2)).toEqual([0.5, 1, 1.5, 2]);
    expect(depthScale(240)).toEqual([50, 100, 150, 200]);
    expect(depthScale(9000)).toEqual(Array.from({ length: 18 }, (_, at) => (at + 1) * 500));
  });

  it('spreads the markers’ labels so none overlaps the one above', () => {
    const markers = [
      { year: '1963', cm: 2 },
      { year: '1986', cm: 1 },
      { year: '1954', cm: 3 },
    ] as const;
    const places = labelPlaces(markers, 10, 0.15);
    expect(places[1]).toBeCloseTo(0.1);
    expect(places[0]).toBeCloseTo(0.25);
    expect(places[2]).toBeCloseTo(0.4);
  });

  it('Given a drawing, Then an SVG with the core, its scale, each marker labelled, and the lead-210 curve', () => {
    const drawing = coreDrawing(core());
    if (drawing === null) throw new Error('no drawing');
    const svg = coreSvg(drawing);
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelectorAll('.core-mud')).toHaveLength(1);
    expect([...svg.querySelectorAll('.core-depth')].map((label) => label.textContent)).toEqual([
      '10 cm',
      '20 cm',
      '30 cm',
    ]);
    expect(
      [...svg.querySelectorAll('.core-marker-label')].map((label) => label.textContent),
    ).toEqual(['1963', '1986']);
    expect(svg.querySelector('.core-lead')?.getAttribute('points')?.split(' ')).toHaveLength(41);
    expect(coreSvg({ ...drawing, lead: [] }).querySelector('.core-lead')).toBeNull();
  });

  it('says what it shows, and mounts into the card and away', () => {
    const drawing = coreDrawing(core());
    if (drawing === null) throw new Error('no drawing');
    expect(drawingLabel(drawing)).toBe(
      'The core, 32.9 cm drawn: the 1963 marker 23.5 cm down, the 1986 marker 12.5 cm down; lead-210 falling with depth at its average rate.',
    );
    expect(drawingLabel({ ...drawing, markers: [], lead: [] })).toBe(
      'The core, 32.9 cm drawn: no caesium-137 marker given.',
    );
    const model = coreModel(core());
    expect(model?.caption).toMatch(
      /average rate, 0\.49 cm a year, halving every 22\.3 years: not the measured profile\.$/,
    );
    expect(coreModel(core({ rate: null }))?.caption).toBe(
      'Its caesium-137 markers at the depths its study gives.',
    );
    const host = document.createElement('div');
    const stop = model?.mount(host);
    expect(host.querySelector('svg.core-drawing')).not.toBeNull();
    stop?.();
    expect(host.querySelector('svg')).toBeNull();
  });
});
