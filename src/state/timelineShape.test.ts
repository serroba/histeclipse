import { describe, expect, it } from 'vitest';
import { SCALES } from '../astro/distanceScale';
import type { Layer } from '../layers/layers';
import { DATED_IN_SPACE, timelineShape } from './timelineShape';

const none = new Set<Layer>();

describe('timelineShape (#1916)', () => {
  it('keeps the whole panel and date with a body close by', () => {
    expect(timelineShape('surface', none)).toBe('full');
    expect(timelineShape('local', none)).toBe('full');
  });

  it('shows no time across the Solar System when nothing there moves with the date', () => {
    expect(timelineShape('solar', none)).toBe('none');
    expect(timelineShape('solar', new Set<Layer>(['orbits', 'heliosphere']))).toBe('none');
  });

  it('keeps the date, without Earth’s history, while craft, comets or asteroids are placed by it', () => {
    for (const layer of DATED_IN_SPACE) {
      expect(timelineShape('solar', new Set<Layer>([layer]))).toBe('plain');
    }
  });

  it('gives the universe’s age among the galaxies, whatever is on', () => {
    expect(timelineShape('galaxy', none)).toBe('cosmic');
    expect(timelineShape('galaxy', new Set<Layer>(DATED_IN_SPACE))).toBe('cosmic');
  });

  it('keeps the whole panel for an eclipse picked, its scrubber with it, at any scale', () => {
    for (const scale of SCALES) expect(timelineShape(scale, none, true)).toBe('full');
  });
});
