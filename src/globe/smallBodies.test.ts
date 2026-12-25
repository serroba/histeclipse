import { describe, expect, it } from 'vitest';

import { defaultViewState, withLayer, type Layer, type ViewState } from '../state/viewState';
import { fadeAt, followed, orbitsToggled, type FadeRange } from './smallBodies';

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

const START = defaultViewState(new Date('2026-06-01T12:00:00Z'));

/** Earth seen from `distance` of its radii, with `layers` on. */
const from = (distance: number, ...layers: Layer[]): ViewState => ({
  ...START,
  layers: new Set(layers),
  camera: { ...START.camera, distance },
});
const AMONG_PLANETS = 300_000;

describe("the planets' orbits, drawn by the zoom (#2245)", () => {
  it('Given no layer on, When the view goes out, Then they fade in, and are gone past the Kuiper belt', () => {
    expect(followed(from(4.5), 'orbits')).toBe(0);
    const faint = followed(from(10_000), 'orbits');
    expect(faint).toBeGreaterThan(0);
    expect(faint).toBeLessThan(1);
    expect(followed(from(AMONG_PLANETS), 'orbits')).toBe(1);
    expect(followed(from(20_000_000), 'orbits')).toBe(0);
  });

  it('Given deep time or the sky, Then none are drawn', () => {
    expect(followed({ ...from(AMONG_PLANETS), ma: 66 }, 'orbits')).toBe(0);
    expect(followed({ ...from(AMONG_PLANETS), mode: 'sky' }, 'orbits')).toBe(0);
  });

  it('Given them drawn, When the button is pressed twice, Then they go and come back, no layer on', () => {
    const hidden = orbitsToggled(from(AMONG_PLANETS));
    expect(hidden.orbits).toBe('off');
    expect(followed(hidden, 'orbits')).toBe(0);
    // The comets are not lines, and stay.
    expect(followed(hidden, 'comets')).toBe(1);
    const back = orbitsToggled(hidden);
    expect(back.orbits).toBe('zoom');
    expect(back.layers.has('orbits')).toBe(false);
    expect(followed(back, 'orbits')).toBe(1);
  });

  it('Given their layer on by a link, When the button is pressed, Then they go altogether', () => {
    const hidden = orbitsToggled(from(AMONG_PLANETS, 'orbits'));
    expect(hidden.layers.has('orbits')).toBe(false);
    expect(followed(hidden, 'orbits')).toBe(0);
  });

  it('Given a planet close up, where the zoom draws none, When it is pressed, Then the layer does', () => {
    const mars: ViewState = { ...from(10), focus: 'mars' };
    expect(followed(mars, 'orbits')).toBe(0);
    const on = orbitsToggled(mars);
    expect(on.layers.has('orbits')).toBe(true);
    expect(followed(on, 'orbits')).toBe(1);
    expect(followed(orbitsToggled(on), 'orbits')).toBe(0);
  });
});
