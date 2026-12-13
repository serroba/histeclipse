import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/first-life.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import { FIRST_LIFE_STORY, firstLifeFeature } from '.';

const finds = vi.fn(() => [3430]);
const mountBody = vi.fn(() => ({ show: vi.fn(), finds }));
vi.mock('./body', () => ({ mountFirstLife: mountBody }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const layerOn: ViewState = { ...off, layers: withLayer(off.layers, 'firstLife', true) };
const deep: ViewState = { ...layerOn, ma: 3430, deepScale: 'eons' };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return firstLifeFeature.mount(context, context);
}

describe('First life’s front, loaded with the site (#220)', () => {
  it('asks for the cards and deep time’s chart slot, and picks its finds as firstlife:<id>', () => {
    expect(firstLifeFeature.needs).toEqual(['cards', 'deepTime']);
    expect(firstLifeFeature.picks).toBe('firstlife');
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
    expect(shown.finds?.(deep)).toEqual([3430]);
  });
});

describe('the story as the animals’ finder offers it (#1765)', () => {
  it('turns its layer on and plays on all of Earth’s history from before the oldest find', () => {
    expect(FIRST_LIFE_STORY).toMatchObject({
      id: 'firstLife',
      layer: 'firstLife',
      title: 'First life',
      fromMa: 4150,
      scale: 'eons',
      maPerSecond: 20,
    });
    expect(Math.max(...sites.sites.map((site) => site.ma))).toBeLessThan(FIRST_LIFE_STORY.fromMa);
    expect(FIRST_LIFE_STORY.words).toEqual(
      expect.arrayContaining(['first life', 'stromatolite', 'luca']),
    );
  });
});
