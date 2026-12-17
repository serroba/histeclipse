import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/first-animals.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import { FIRST_ANIMALS_STORY, firstAnimalsFeature } from '.';

const finds = vi.fn(() => [558]);
const mountBody = vi.fn(() => ({ show: vi.fn(), finds }));
vi.mock('./body', () => ({ mountFirstAnimals: mountBody }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const layerOn: ViewState = { ...off, layers: withLayer(off.layers, 'firstAnimals', true) };
const deep: ViewState = { ...layerOn, ma: 558, deepScale: 'eons' };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return firstAnimalsFeature.mount(context, context);
}

describe('First animals’ front, loaded with the site (#220)', () => {
  it('asks for the cards and deep time’s chart slot, and picks its finds as firstanimal:<id>', () => {
    expect(firstAnimalsFeature.needs).toEqual(['cards', 'deepTime']);
    expect(firstAnimalsFeature.picks).toBe('firstanimal');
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
    expect(shown.finds?.(deep)).toEqual([558]);
  });
});

describe('the story as the animals’ finder offers it (#1757)', () => {
  it('turns its layer on and plays on all of Earth’s history from before the oldest find', () => {
    expect(FIRST_ANIMALS_STORY).toMatchObject({
      id: 'firstAnimals',
      layer: 'firstAnimals',
      title: 'First animals',
      fromMa: 612,
      scale: 'eons',
      maPerSecond: 2,
    });
    expect(Math.max(...sites.sites.map((site) => site.ma))).toBeLessThan(
      FIRST_ANIMALS_STORY.fromMa,
    );
    expect(FIRST_ANIMALS_STORY.words).toEqual(
      expect.arrayContaining(['cambrian explosion', 'dickinsonia', 'burgess shale']),
    );
  });
});
