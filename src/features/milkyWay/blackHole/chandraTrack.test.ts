import { describe, expect, it } from 'vitest';
import { projected, trackAt } from './chandraTrack';

describe('Chandra sky separations', () => {
  it('compares the initial apparent rates to measurements at the dates of the exposures', () => {
    const first = trackAt(0);
    expect(first.north.coast).toBeCloseTo(4.67, 2);
    expect(first.south?.coast).toBeCloseTo(12.13, 2);
    const february = trackAt(83);
    expect(february.south?.coast).toBeCloseTo(19.87, 2);
    expect(february.south?.distance).toBe(12.82);
    expect(projected(12.82)).toBe('0.60');
    expect(trackAt(210).north.coast).toBeCloseTo(12.19, 2);
    expect(trackAt(210).south).toBeNull();
  });
  it('interpolates separations and fluxes only between detections', () => {
    const middle = trackAt(41.5);
    expect(middle.moving).toBe(true);
    expect(middle.north.distance).toBeCloseTo(5.42);
    expect(middle.south?.flux).toBeCloseTo(5.615);
    expect(trackAt(83.01).south).toBeNull();
    expect(trackAt(201).north.distance).toBeCloseTo(9.435);
    expect(trackAt(201).south).toBeNull();
    expect(trackAt(210).moving).toBe(false);
  });
});
