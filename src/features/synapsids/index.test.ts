import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/synapsids.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import { SYNAPSIDS_STORY, synapsidsFeature } from '.';

const finds = vi.fn(() => [200]);
const mountBody = vi.fn(() => ({ show: vi.fn(), finds }));
vi.mock('./body', () => ({ mountSynapsids: mountBody }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const layerOn: ViewState = { ...off, layers: withLayer(off.layers, 'synapsids', true) };
const deep: ViewState = { ...layerOn, ma: 200, deepScale: 'all' };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return synapsidsFeature.mount(context, context);
}

describe('The road to mammals’ front, loaded with the site (#220)', () => {
  it('asks for the cards and deep time’s chart slot, and picks its finds as synapsid:<id>', () => {
    expect(synapsidsFeature.needs).toEqual(['cards', 'deepTime']);
    expect(synapsidsFeature.picks).toBe('synapsid');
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
    expect(shown.finds?.(deep)).toEqual([200]);
  });
});

describe('the story as the animals’ finder offers it (#1759)', () => {
  it('turns its layer on and plays on the whole span from before the oldest find', () => {
    expect(SYNAPSIDS_STORY).toMatchObject({
      id: 'synapsids',
      layer: 'synapsids',
      title: 'The road to mammals',
      fromMa: 315,
      maPerSecond: 2,
    });
    expect(SYNAPSIDS_STORY.scale).toBeUndefined();
    expect(Math.max(...sites.sites.map((site) => site.ma))).toBeLessThan(SYNAPSIDS_STORY.fromMa);
    expect(SYNAPSIDS_STORY.words).toEqual(
      expect.arrayContaining(['synapsid', 'dimetrodon', 'lystrosaurus', 'middle ear']),
    );
  });
});
