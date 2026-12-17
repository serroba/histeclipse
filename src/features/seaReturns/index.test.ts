import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/sea-returns.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import { SEA_RETURNS_STORY, seaReturnsFeature } from '.';

const finds = vi.fn(() => [47.5]);
const mountBody = vi.fn(() => ({ show: vi.fn(), finds }));
vi.mock('./body', () => ({ mountSeaReturns: mountBody }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const layerOn: ViewState = { ...off, layers: withLayer(off.layers, 'seaReturns', true) };
const deep: ViewState = { ...layerOn, ma: 47.5 };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return seaReturnsFeature.mount(context, context);
}

describe('Back to the water’s front, loaded with the site (#220)', () => {
  it('asks for the cards and deep time’s chart slot, and picks its finds as seareturn:<id>', () => {
    expect(seaReturnsFeature.needs).toEqual(['cards', 'deepTime']);
    expect(seaReturnsFeature.picks).toBe('seareturn');
  });

  it('Given the layer on outside deep time, Then its code is not loaded; in deep time, it is', async () => {
    const shown = mounted();
    shown.show?.(layerOn, 0);
    await Promise.resolve();
    expect(mountBody).not.toHaveBeenCalled();
    shown.show?.(deep, 0);
    await vi.waitFor(() => {
      expect(mountBody).toHaveBeenCalledTimes(1);
    });
    expect(shown.finds?.(deep)).toEqual([47.5]);
  });
});

describe('the story as the animals’ finder offers it (#1753)', () => {
  it('turns its layer on and plays from before the oldest find, at the other stories’ pace', () => {
    expect(SEA_RETURNS_STORY).toMatchObject({
      id: 'seaReturns',
      layer: 'seaReturns',
      title: 'Back to the water',
      fromMa: 255,
      maPerSecond: 2,
    });
    expect(Math.max(...sites.sites.map((site) => site.ma))).toBeLessThan(SEA_RETURNS_STORY.fromMa);
    expect(SEA_RETURNS_STORY.words).toEqual(
      expect.arrayContaining(['back to the sea', 'ichthyosaur', 'whale', 'plesiosaur']),
    );
  });
});
