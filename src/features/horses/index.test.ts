import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/horses.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import { HORSES_STORY, horsesFeature } from '.';

const finds = vi.fn(() => [47.64]);
const mountBody = vi.fn(() => ({ show: vi.fn(), finds }));
vi.mock('./body', () => ({ mountHorses: mountBody }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const layerOn: ViewState = { ...off, layers: withLayer(off.layers, 'horses', true) };
const deep: ViewState = { ...layerOn, ma: 47.64, deepScale: 'all' };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return horsesFeature.mount(context, context);
}

describe('the horses’ front, loaded with the site (#220)', () => {
  it('asks for the cards and deep time’s chart slot, and picks its finds as horse:<id>', () => {
    expect(horsesFeature.needs).toEqual(['cards', 'deepTime']);
    expect(horsesFeature.picks).toBe('horse');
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
    expect(shown.finds?.(deep)).toEqual([47.64]);
  });
});

describe('the story as the animals’ finder offers it (#1772)', () => {
  it('turns its layer on and plays on the whole span from just before the PETM, slower than the others', () => {
    expect(HORSES_STORY).toMatchObject({
      id: 'horses',
      layer: 'horses',
      title: 'Horses, not a straight line',
      fromMa: 57,
      maPerSecond: 1,
    });
    expect(HORSES_STORY.scale).toBeUndefined();
    expect(Math.max(...sites.sites.map((site) => site.ma))).toBeLessThan(HORSES_STORY.fromMa);
    expect(HORSES_STORY.words).toEqual(
      expect.arrayContaining(['eohippus', 'hipparion', 'botai', 'przewalski']),
    );
  });
});
