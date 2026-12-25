import { describe, expect, it } from 'vitest';

import { defaultViewState, withLayer, type ViewState } from '../state/viewState';
import { fadeAt, followed, type FadeRange } from './smallBodies';

const base = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const RANGE: FadeRange = [10, 100, 1000, 10_000];
const out = (distance: number, more: Partial<ViewState> = {}): ViewState => ({
  ...base,
  camera: { ...base.camera, distance },
  ...more,
});

describe('what the zoom draws (#2245)', () => {
  it('Given a range, Then it fades in, shows in full and fades out by the rail’s scale', () => {
    const strengths = [10, Math.sqrt(1000), 100, 500, 1000, Math.sqrt(1e7), 10_000];
    expect(strengths.map((distance) => fadeAt(distance, RANGE))).toEqual([
      0,
      expect.closeTo(0.5, 6),
      1,
      1,
      1,
      expect.closeTo(0.5, 6),
      0,
    ]);
  });

  it('Given the layer off, Then the distance draws it, on the globe and in the years alone', () => {
    expect(followed(out(7_000_000), 'heliosphere')).toBe(1);
    expect(followed(out(4.5), 'heliosphere')).toBe(0);
    expect(followed(out(7_000_000, { mode: 'sky' }), 'heliosphere')).toBe(0);
    expect(followed(out(7_000_000, { ma: 100 }), 'heliosphere')).toBe(0);
  });

  it('Given it on, Then it shows in full at any distance; one the zoom does not draw, only then', () => {
    const on = (layer: 'comets' | 'volcanoes'): ViewState =>
      out(4.5, { layers: withLayer(base.layers, layer, true) });
    expect(followed(on('comets'), 'comets')).toBe(1);
    expect(followed(on('volcanoes'), 'volcanoes')).toBe(1);
    expect(followed(out(300_000), 'volcanoes')).toBe(0);
  });
});
