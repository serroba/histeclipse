import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/grasslands.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import { GRASSLANDS_STORY, grasslandsFeature } from '.';

const finds = vi.fn(() => [23.5]);
const mountBody = vi.fn(() => ({ show: vi.fn(), finds }));
vi.mock('./body', () => ({ mountGrasslands: mountBody }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const layerOn: ViewState = { ...off, layers: withLayer(off.layers, 'grasslands', true) };
const deep: ViewState = { ...layerOn, ma: 23.5, deepScale: 'all' };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return grasslandsFeature.mount(context, context);
}

describe('the grasslands’ front, loaded with the site (#220)', () => {
  it('asks for the cards and deep time’s chart slot, and picks its finds as grass:<id>', () => {
    expect(grasslandsFeature.needs).toEqual(['cards', 'deepTime']);
    expect(grasslandsFeature.picks).toBe('grass');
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
    expect(shown.finds?.(deep)).toEqual([23.5]);
  });
});

describe('the story as the animals’ finder offers it (#1781)', () => {
  it('turns its layer on and plays on the whole span from before the oldest grass', () => {
    expect(GRASSLANDS_STORY).toMatchObject({
      id: 'grasslands',
      layer: 'grasslands',
      title: 'Grasses and grasslands',
      fromMa: 115,
      maPerSecond: 2,
    });
    expect(GRASSLANDS_STORY.scale).toBeUndefined();
    expect(Math.max(...sites.sites.map((site) => site.ma))).toBeLessThan(GRASSLANDS_STORY.fromMa);
    expect(GRASSLANDS_STORY.words).toEqual(
      expect.arrayContaining(['grassland', 'phytoliths', 'c4 grasses', 'savanna']),
    );
  });
});
