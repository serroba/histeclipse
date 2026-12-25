import { describe, expect, it, vi } from 'vitest';

import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import { extractionFeature } from '.';

const mountBody = vi.fn(() => ({ show: vi.fn() }));
vi.mock('./body', () => ({ mountExtraction: mountBody }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'extraction', true) };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return extractionFeature.mount(context, context);
}

describe('extraction’s front, loaded with the site (#2076)', () => {
  it('needs the camera, a card and a place over the years, and is shown again as the layers, the view, deep time, the path or curve picked or, while on, the zoom change', () => {
    expect(extractionFeature.needs).toEqual(['camera', 'cards', 'overPage']);
    const watched = [on.layers, on.mode, on.ma, on.climate.scenario, on.halo];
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
