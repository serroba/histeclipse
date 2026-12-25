import { describe, expect, it } from 'vitest';

import { defaultViewState, type ViewState } from './viewState';
import { amongStars, fitsContext, scaleOf } from './viewScale';

const today = defaultViewState(new Date(Date.UTC(2026, 11, 20)));
const at = (distance: number, more: Partial<ViewState> = {}): ViewState => ({
  ...today,
  camera: { ...today.camera, distance },
  ...more,
});

describe('the scale of the view', () => {
  it('follows the camera’s distance from the body in focus', () => {
    expect(scaleOf(today, 1)).toBe('surface');
    expect(scaleOf(at(150), 1)).toBe('local');
    expect(scaleOf(at(60_000), 1)).toBe('solar');
    expect(scaleOf(at(3.6e14), 1)).toBe('galaxy');
    // Close to the Sun, in its own radii.
    expect(scaleOf(at(3, { focus: 'sun' }), 109)).toBe('surface');
  });

  it('is among the stars past the Solar System, and in at the Galaxy’s centre (#2245)', () => {
    expect(amongStars(today)).toBe(false);
    expect(amongStars(at(3_750_000))).toBe(false);
    expect(amongStars(at(1e12))).toBe(true);
    expect(amongStars(at(3.6e14, { ma: 66 }))).toBe(true);
    expect(amongStars(at(3.6e14, { mode: 'sky' }))).toBe(false);
    expect(amongStars(at(3, { centre: 'sgra' }))).toBe(true);
  });

  it('keeps the scale it was in at a boundary', () => {
    expect(scaleOf(at(21), 1)).toBe('local');
    expect(scaleOf(at(21), 1, 'surface')).toBe('surface');
  });

  it('puts the reader on the ground in the sky, at a telescope and facing the Moon', () => {
    expect(scaleOf(at(3.6e14, { mode: 'sky' }), 1)).toBe('surface');
    expect(scaleOf(at(3.6e14, { on: { kind: 'site', id: 'alma' } }), 1)).toBe('surface');
    expect(scaleOf(at(3.6e14, { view: 'moon-from-earth' }), 1)).toBe('surface');
  });

  it('sees Earth with the Moon from the Moon, and across the Solar System from farther', () => {
    expect(scaleOf(today, 1, null)).toBe('surface');
    expect(scaleOf(at(4.5, { view: 'earth-from-moon' }), 1)).toBe('local');
    expect(scaleOf(at(4.5, { view: 'earthrise' }), 1)).toBe('local');
    expect(scaleOf(at(4.5, { view: 'earth-from-here', focus: 'moon' }), 0.27)).toBe('local');
    expect(scaleOf(at(4.5, { view: 'earth-from-here', focus: 'mars' }), 0.53)).toBe('solar');
  });

  it('measures a craft’s view by its distance from the body, as the rail does', () => {
    expect(scaleOf(at(150, { on: { kind: 'craft', id: '1969-059a' } }), 1)).toBe('local');
  });
});

describe('what fits the view', () => {
  const layer = { spans: ['years', 'ice'], scales: ['surface'] } as const;

  it('needs both the span and the scale', () => {
    expect(fitsContext(layer, { span: 'years', scale: 'surface' })).toBe(true);
    expect(fitsContext(layer, { span: 'ice', scale: 'surface' })).toBe(true);
    expect(fitsContext(layer, { span: 'all', scale: 'surface' })).toBe(false);
    expect(fitsContext(layer, { span: 'years', scale: 'galaxy' })).toBe(false);
  });
});
