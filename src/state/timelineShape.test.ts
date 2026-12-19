import { describe, expect, it } from 'vitest';
import { SCALES } from '../astro/distanceScale';
import { timelineShape } from './timelineShape';

describe('timelineShape (#1916)', () => {
  it('keeps the whole panel with Earth or the Moon in sight', () => {
    expect(timelineShape('surface')).toBe('full');
    expect(timelineShape('local')).toBe('full');
  });

  it('keeps the date across the Solar System, without Earth’s history', () => {
    expect(timelineShape('solar')).toBe('plain');
  });

  it('folds among the galaxies, and a reader may unfold it there', () => {
    expect(timelineShape('galaxy')).toBe('folded');
    expect(timelineShape('galaxy', true)).toBe('plain');
  });

  it('never folds what the reader asked to see, at any scale', () => {
    for (const scale of SCALES) expect(timelineShape(scale, true)).not.toBe('folded');
  });
});
