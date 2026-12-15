import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/apes.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import { APES_STORY, apesFeature } from '.';

const finds = vi.fn(() => [3.66]);
const mountBody = vi.fn(() => ({ show: vi.fn(), finds }));
vi.mock('./body', () => ({ mountApes: mountBody }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const layerOn: ViewState = { ...off, layers: withLayer(off.layers, 'apes', true) };
const deep: ViewState = { ...layerOn, ma: 3.66, deepScale: 'all' };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return apesFeature.mount(context, context);
}

describe('the apes before Homo’s front, loaded with the site (#220)', () => {
  it('asks for the cards and deep time’s chart slot, and picks its finds as ape:<id>', () => {
    expect(apesFeature.needs).toEqual(['cards', 'deepTime']);
    expect(apesFeature.picks).toBe('ape');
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
    expect(shown.finds?.(deep)).toEqual([3.66]);
  });
});

describe('the story as the animals’ finder offers it (#1786)', () => {
  it('turns its layer on and plays on the whole span from before Danuvius', () => {
    expect(APES_STORY).toMatchObject({
      id: 'apes',
      layer: 'apes',
      title: 'Our ape ancestors before Homo',
      fromMa: 12.5,
      maPerSecond: 0.25,
    });
    expect(APES_STORY.scale).toBeUndefined();
    expect(Math.max(...sites.sites.map((site) => site.ma))).toBeLessThan(APES_STORY.fromMa);
    expect(APES_STORY.words).toEqual(expect.arrayContaining(['lucy', 'laetoli', 'bipedalism']));
  });
});
