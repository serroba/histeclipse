import { describe, expect, it, vi } from 'vitest';

import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import { feathersFeature } from '.';

const finds = vi.fn(() => [160, 125]);
const mountBody = vi.fn(() => ({ show: vi.fn(), finds }));
vi.mock('./body', () => ({ mountFeathers: mountBody }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const layerOn: ViewState = { ...off, layers: withLayer(off.layers, 'feathers', true) };
const deep: ViewState = { ...layerOn, ma: 125 };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return feathersFeature.mount(context, context);
}

describe('the feathered animals’ front, loaded with the site (#220)', () => {
  it('asks for the cards and deep time’s chart slot, and is shown again as deep time changes', () => {
    expect(feathersFeature.needs).toEqual(['cards', 'deepTime']);
    expect(feathersFeature.picks).toBe('feather');
    expect(feathersFeature.watches(deep)).toEqual([
      deep.layers,
      deep.mode,
      deep.ma,
      deep.deepScale,
    ]);
  });

  it('Given the layer off, or on outside deep time, Then its code is not loaded', async () => {
    const shown = mounted();
    shown.show?.({ ...off, ma: 125 }, 0);
    shown.show?.(layerOn, 0);
    await Promise.resolve();
    expect(mountBody).not.toHaveBeenCalled();
    expect(shown.finds?.(layerOn)).toEqual([]);
  });

  it('Given the layer on in deep time, Then the body loads, and play eases near the finds', async () => {
    const shown = mounted();
    shown.show?.(deep, 0);
    await vi.waitFor(() => {
      expect(mountBody).toHaveBeenCalledTimes(1);
    });
    expect(shown.finds?.(deep)).toEqual([160, 125]);
  });
});
