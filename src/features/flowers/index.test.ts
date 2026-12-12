import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/flowers.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import { FLOWERS_STORY, flowersFeature } from '.';

const finds = vi.fn(() => [123]);
const mountBody = vi.fn(() => ({ show: vi.fn(), finds }));
vi.mock('./body', () => ({ mountFlowers: mountBody }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const layerOn: ViewState = { ...off, layers: withLayer(off.layers, 'flowers', true) };
const deep: ViewState = { ...layerOn, ma: 123 };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return flowersFeature.mount(context, context);
}

describe('the flowers’ front, loaded with the site (#220)', () => {
  it('asks for the cards and deep time’s chart slot, and picks its finds as flower:<id>', () => {
    expect(flowersFeature.needs).toEqual(['cards', 'deepTime']);
    expect(flowersFeature.picks).toBe('flower');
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
    expect(shown.finds?.(deep)).toEqual([123]);
  });
});

describe('the story as the animals’ finder offers it (#1599)', () => {
  it('turns its layer on and plays from before the oldest claim, at the feathers’ pace', () => {
    expect(FLOWERS_STORY).toMatchObject({
      id: 'flowers',
      layer: 'flowers',
      title: 'Flowers',
      summary: 'How flowering plants arose, from the first pollen to the first grasses',
      fromMa: 180,
      maPerSecond: 2,
    });
    expect(Math.max(...sites.sites.map((site) => site.ma))).toBeLessThan(FLOWERS_STORY.fromMa);
    expect(FLOWERS_STORY.words).toEqual(
      expect.arrayContaining(['flower', 'flowers', 'angiosperm', 'pollen', 'origin of flowers']),
    );
  });
});
