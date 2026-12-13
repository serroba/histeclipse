import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/dinosaurs.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import { DINOSAURS_STORY, dinosaursFeature } from '.';

const finds = vi.fn(() => [230]);
const mountBody = vi.fn(() => ({ show: vi.fn(), finds }));
vi.mock('./body', () => ({ mountDinosaurs: mountBody }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const layerOn: ViewState = { ...off, layers: withLayer(off.layers, 'dinosaurs', true) };
const deep: ViewState = { ...layerOn, ma: 230, deepScale: 'all' };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return dinosaursFeature.mount(context, context);
}

describe('the dinosaurs’ front, loaded with the site (#220)', () => {
  it('asks for the cards and deep time’s chart slot, and picks its finds as dinosaur:<id>', () => {
    expect(dinosaursFeature.needs).toEqual(['cards', 'deepTime']);
    expect(dinosaursFeature.picks).toBe('dinosaur');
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
    expect(shown.finds?.(deep)).toEqual([230]);
  });
});

describe('the story as the animals’ finder offers it (#1767)', () => {
  it('turns its layer on and plays on the whole span from just before the first kin’s footprints', () => {
    expect(DINOSAURS_STORY).toMatchObject({
      id: 'dinosaurs',
      layer: 'dinosaurs',
      title: 'The dinosaurs',
      fromMa: 255,
      maPerSecond: 2,
    });
    expect(DINOSAURS_STORY.scale).toBeUndefined();
    expect(Math.max(...sites.sites.map((site) => site.ma))).toBeLessThan(DINOSAURS_STORY.fromMa);
    expect(DINOSAURS_STORY.words).toEqual(
      expect.arrayContaining(['dinosaurs', 'ornithoscelida', 'triceratops', 'tanis']),
    );
  });
});
