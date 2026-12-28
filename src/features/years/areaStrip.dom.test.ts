// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { areaView, createAreaStrip } from './areaStrip';

const shown = { first: 2000, last: 2010 };
const points = (root: HTMLElement, name: string): (string | null)[] =>
  [...root.querySelectorAll(`.${name}`)].map((each) => each.getAttribute('points'));

describe('a record’s strip of one filled line', () => {
  it('Given figures above nothing, Then one line is filled down to the strip’s foot', () => {
    const strip = createAreaStrip('dams', vi.fn());
    strip.render(areaView({ of: 'a', from: 2000, each: 5, values: [0, 5, 10] }, shown, 2005, 'x'));
    expect(points(strip.root, 'area-line')).toEqual(['0.0,100.0 500.0,52.0 1000.0,4.0']);
    expect(points(strip.root, 'area-fill')).toEqual([
      '0.0,100 0.0,100.0 500.0,52.0 1000.0,4.0 1000.0,100',
    ]);
    expect(points(strip.root, 'area-zero')).toEqual([]);
  });

  it('Given a record that crosses nothing with a year missing, Then it is filled to nothing, with a gap (#506)', () => {
    const strip = createAreaStrip('land-water', vi.fn());
    const values = [10, 10, null, -10, -10];
    strip.render(areaView({ of: 'b', from: 2000, values }, shown, 2001, 'x'));
    // Nothing is half way up, marked by a line of its own; the least has room under it.
    expect(points(strip.root, 'area-zero')).toEqual(['0,50 1000,50']);
    expect(points(strip.root, 'area-line')).toEqual(['0.0,4.0 100.0,4.0', '300.0,96.0 400.0,96.0']);
    expect(points(strip.root, 'area-fill')[1]).toBe('300.0,50 300.0,96.0 400.0,96.0 400.0,50');
    expect(points(strip.root, 'area-limit')).toEqual([]);
  });

  it('Given years not evenly apart, Then the line runs through them all, and out of the box to the next (#503)', () => {
    const strip = createAreaStrip('farmland', vi.fn());
    const record = { of: 'd', from: [-9999, 1000, 2000, 2004, 2020], values: [0, 2, 4, 6, 10] };
    strip.render(areaView(record, shown, 2001, 'x'));
    // The one before 2000 is out of reach, as 2000 starts the box; 2020 is past its end.
    expect(points(strip.root, 'area-line')).toEqual(['0.0,61.6 400.0,42.4 2000.0,4.0']);
    strip.render(areaView(record, { first: -9999, last: 2020 }, 2001, 'y'));
    expect(points(strip.root, 'area-line')[0]?.split(' ')).toHaveLength(5);
  });

  it('Given limits, Then each is a line across on the same scale, and has room when above it all (#507)', () => {
    const strip = createAreaStrip('haze', vi.fn());
    const record = {
      of: 'c',
      from: 2000,
      values: [1, 2],
      beside: { values: [1, 1], text: 'y' },
      limits: { own: 1, beside: 4 },
    };
    strip.render(areaView(record, shown, 2001, 'x'));
    expect(points(strip.root, 'area-limit')).toEqual(['0,76.0 1000,76.0', '0,4.0 1000,4.0']);
    expect(points(strip.root, 'area-limit.is-beside')).toEqual(['0,4.0 1000,4.0']);
  });
});
