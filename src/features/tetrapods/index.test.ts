import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/tetrapods.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import { TETRAPODS_STORY, tetrapodsFeature } from '.';

const finds = vi.fn(() => [380.6]);
const mountBody = vi.fn(() => ({ show: vi.fn(), finds }));
vi.mock('./body', () => ({ mountTetrapods: mountBody }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const layerOn: ViewState = { ...off, layers: withLayer(off.layers, 'tetrapods', true) };
const deep: ViewState = { ...layerOn, ma: 381 };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return tetrapodsFeature.mount(context, context);
}

describe('the four-limbed animals’ front, loaded with the site (#220)', () => {
  it('asks for the cards and deep time’s chart slot, and picks its finds as tetrapod:<id>', () => {
    expect(tetrapodsFeature.needs).toEqual(['cards', 'deepTime']);
    expect(tetrapodsFeature.picks).toBe('tetrapod');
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
    expect(shown.finds?.(deep)).toEqual([380.6]);
  });
});

describe('the story as the animals’ finder offers it (#1728)', () => {
  it('turns its layer on and plays from before the oldest find, at the other stories’ pace', () => {
    expect(TETRAPODS_STORY).toMatchObject({
      id: 'tetrapods',
      layer: 'tetrapods',
      title: 'Four-limbed animals',
      fromMa: 415,
      maPerSecond: 2,
    });
    expect(Math.max(...sites.sites.map((site) => site.ma))).toBeLessThan(TETRAPODS_STORY.fromMa);
    expect(TETRAPODS_STORY.words).toEqual(
      expect.arrayContaining(['tetrapod', 'four-limbed', 'tiktaalik', 'amphibian']),
    );
  });
});
