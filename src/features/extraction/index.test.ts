import { describe, expect, it, vi } from 'vitest';

import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import type { Capability, FeatureContext } from '../feature';
import { extractionFeature, metalsFeature } from '.';
import { metalsHere } from './views';

const mountBody = vi.fn(() => ({ show: vi.fn() }));
vi.mock('./body', () => ({ mountExtraction: mountBody }));
const mountMetals = vi.fn(() => ({ show: vi.fn() }));
vi.mock('./metals/body', () => ({ mountMetals }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'extraction', true) };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return extractionFeature.mount(context, context);
}

describe('extraction’s front, loaded with the site (#2076)', () => {
  it('needs the camera, a card and a place over the years, and is shown again as the layers, the view, deep time, the path, curve or lights picked or, while on, the zoom change', () => {
    expect(extractionFeature.needs).toEqual(['camera', 'cards', 'overPage']);
    const watched = [on.layers, on.mode, on.ma, on.climate.scenario, on.halo, on.fuel];
    expect(extractionFeature.watches(on)).toEqual([...watched, on.camera.distance]);
    expect(extractionFeature.watches(off)).toEqual([off.layers, ...watched.slice(1)]);
  });

  it('loads its body only with its layer on, on the globe, out of deep time', async () => {
    const shown = mounted();
    shown.show?.(off, 0);
    shown.show?.({ ...on, mode: 'sky' }, 0);
    shown.show?.({ ...on, ma: 66 }, 0);
    await Promise.resolve();
    expect(mountBody).not.toHaveBeenCalled();
    shown.show?.(on, 0);
    await vi.waitFor(() => {
      expect(mountBody).toHaveBeenCalledTimes(1);
    });
  });
});

describe('the metals’ front, loaded with the site (#2075)', () => {
  const metals: ViewState = { ...off, layers: withLayer(off.layers, 'metals', true) };
  const inYear = (year: number): ViewState => ({
    ...metals,
    time: { ...metals.time, date: { ...metals.time.date, year: astronomicalYear(year) } },
  });

  it('is shown again as the layers, the view, deep time, the metal, how it is shown or, while on, the zoom change', () => {
    expect(metalsFeature.needs).toEqual(['camera', 'cards', 'overPage']);
    const watched = [
      metals.layers,
      metals.mode,
      metals.ma,
      metals.metal,
      metals.metalLights,
      metals.metalsAs,
    ];
    expect(metalsFeature.watches(metals)).toEqual([...watched, metals.camera.distance, '']);
    // Close over the mined land, which squares of the largest mines' outlines are in view (#2078).
    const close: ViewState = {
      ...metals,
      metalLights: 'land',
      camera: {
        ...metals.camera,
        target: { ...metals.camera.target, latitude: -30, longitude: -70 },
        distance: 1.01,
      },
    };
    expect(metalsFeature.watches(close).at(-1)).toBe('s40w080');
    expect(metalsFeature.watches({ ...close, metalLights: 'countries' }).at(-1)).toBe('');
    expect(metalsFeature.watches(off)).toEqual([off.layers, ...watched.slice(1)]);
  });

  it('draws in the years its record covers, to today', () => {
    expect([1899, 1900, 2025, 2026, 2100].map((year) => metalsHere(inYear(year)))).toEqual([
      false,
      true,
      true,
      true,
      false,
    ]);
    // Among the cubes the reader stays, whatever the year.
    expect(metalsHere({ ...inYear(1800), metalsAs: 'cubes' })).toBe(true);
    expect(metalsHere({ ...inYear(1800), metalsAs: 'cubes', mode: 'sky' })).toBe(false);
    expect(metalsHere({ ...inYear(1950), mode: 'sky' })).toBe(false);
    expect(metalsHere({ ...inYear(1950), ma: 66 })).toBe(false);
    expect(metalsHere(off)).toBe(false);
  });

  it('loads its body the first time it draws', async () => {
    const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
    const shown = metalsFeature.mount(context, context);
    shown.show?.(inYear(1800), 0);
    await Promise.resolve();
    expect(mountMetals).not.toHaveBeenCalled();
    shown.show?.(inYear(1950), 0);
    await vi.waitFor(() => {
      expect(mountMetals).toHaveBeenCalledTimes(1);
    });
  });
});
