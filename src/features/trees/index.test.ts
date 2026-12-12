import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/trees.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import { TREES_STORY, treesFeature } from '.';

const finds = vi.fn(() => [298.3]);
const mountBody = vi.fn(() => ({ show: vi.fn(), finds }));
vi.mock('./body', () => ({ mountTrees: mountBody }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const layerOn: ViewState = { ...off, layers: withLayer(off.layers, 'trees', true) };
const deep: ViewState = { ...layerOn, ma: 298 };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return treesFeature.mount(context, context);
}

describe('the trees’ front, loaded with the site (#220)', () => {
  it('asks for the cards and deep time’s chart slot, and picks its finds as tree:<id>', () => {
    expect(treesFeature.needs).toEqual(['cards', 'deepTime']);
    expect(treesFeature.picks).toBe('tree');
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
    expect(shown.finds?.(deep)).toEqual([298.3]);
  });
});

describe('the story as the animals’ finder offers it (#1602)', () => {
  it('turns its layer on and plays from before the first forest, at the other stories’ pace', () => {
    expect(TREES_STORY).toMatchObject({
      id: 'trees',
      layer: 'trees',
      title: 'Trees',
      summary: 'The branches of the tree family, from the first forests to living trees',
      fromMa: 400,
      maPerSecond: 2,
    });
    expect(Math.max(...sites.sites.map((site) => site.ma))).toBeLessThan(TREES_STORY.fromMa);
    expect(TREES_STORY.words).toEqual(
      expect.arrayContaining([
        'tree',
        'trees',
        'forest',
        'fossil forest',
        'wood',
        'petrified forest',
        'ginkgo',
      ]),
    );
  });
});
