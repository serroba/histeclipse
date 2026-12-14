import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/reefs.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import { REEFS_STORY, reefsFeature } from '.';

const finds = vi.fn(() => [262.07]);
const mountBody = vi.fn(() => ({ show: vi.fn(), finds }));
vi.mock('./body', () => ({ mountReefs: mountBody }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const layerOn: ViewState = { ...off, layers: withLayer(off.layers, 'reefs', true) };
const deep: ViewState = { ...layerOn, ma: 262, deepScale: 'all' };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return reefsFeature.mount(context, context);
}

describe('the reef builders’ front, loaded with the site (#220)', () => {
  it('asks for the cards and deep time’s chart slot, and picks its finds as reef:<id>', () => {
    expect(reefsFeature.needs).toEqual(['cards', 'deepTime']);
    expect(reefsFeature.picks).toBe('reef');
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
    expect(shown.finds?.(deep)).toEqual([262.07]);
  });
});

describe('the story as the animals’ finder offers it (#1770)', () => {
  it('turns its layer on and plays on the whole span from just before the Siberian reefs, faster than the others', () => {
    expect(REEFS_STORY).toMatchObject({
      id: 'reefs',
      layer: 'reefs',
      title: 'Reef builders',
      fromMa: 525,
      maPerSecond: 5,
    });
    expect(REEFS_STORY.scale).toBeUndefined();
    expect(Math.max(...sites.sites.map((site) => site.ma))).toBeLessThan(REEFS_STORY.fromMa);
    expect(REEFS_STORY.words).toEqual(
      expect.arrayContaining(['coral reef', 'rudist', 'archaeocyath', 'capitan']),
    );
  });
});
