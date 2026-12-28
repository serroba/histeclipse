import { describe, expect, it } from 'vitest';
import { colourAlong, type Rgba } from './colourScale';

const STOPS: readonly Rgba[] = [
  [0, 0, 0, 0.5],
  [100, 40, 20, 1],
  [200, 0, 20, 1],
];

describe('colourAlong', () => {
  it('gives each colour at its own place', () => {
    expect(colourAlong(STOPS, 0)).toEqual(STOPS[0]);
    expect(colourAlong(STOPS, 0.5)).toEqual(STOPS[1]);
    expect(colourAlong(STOPS, 1)).toEqual(STOPS[2]);
  });

  it('mixes the two either side of a place between them', () => {
    expect(colourAlong(STOPS, 0.25)).toEqual([50, 20, 10, 0.75]);
    expect(colourAlong(STOPS, 0.75)).toEqual([150, 20, 20, 1]);
  });

  it('keeps to the ends beyond them', () => {
    expect(colourAlong(STOPS, -3)).toEqual(STOPS[0]);
    expect(colourAlong(STOPS, 7)).toEqual(STOPS[2]);
  });
});
