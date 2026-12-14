import { describe, expect, it, vi } from 'vitest';

import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import sites from '../../../public/data/feathers.json';
import { FEATHERS_STORY, feathersFeature } from '.';

const finds = vi.fn(() => [160, 125]);
const mountBody = vi.fn(() => ({ show: vi.fn(), finds }));
vi.mock('./body', () => ({ mountFeathers: mountBody }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const layerOn: ViewState = { ...off, layers: withLayer(off.layers, 'feathers', true) };
const deep: ViewState = { ...layerOn, ma: 125 };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return feathersFeature.mount(context, context);
}

describe('the feathered animals’ front, loaded with the site (#220)', () => {
  it('asks for the cards, deep time’s chart slot and the anchors (the birds’ hand-over), and is shown again as deep time changes', () => {
    expect(feathersFeature.needs).toEqual(['cards', 'deepTime', 'anchors']);
    expect(feathersFeature.picks).toBe('feather');
    expect(feathersFeature.watches(deep)).toEqual([
      deep.layers,
      deep.mode,
      deep.ma,
      deep.deepScale,
    ]);
  });

  it('Given the layer off, or on outside deep time, Then its code is not loaded', async () => {
    const shown = mounted();
    shown.show?.({ ...off, ma: 125 }, 0);
    shown.show?.(layerOn, 0);
    await Promise.resolve();
    expect(mountBody).not.toHaveBeenCalled();
    expect(shown.finds?.(layerOn)).toEqual([]);
  });

  it('Given the layer on in deep time, Then the body loads, and play eases near the finds', async () => {
    const shown = mounted();
    shown.show?.(deep, 0);
    await vi.waitFor(() => {
      expect(mountBody).toHaveBeenCalledTimes(1);
    });
    expect(shown.finds?.(deep)).toEqual([160, 125]);
  });
});

describe('the story as the animals’ finder offers it (#1575)', () => {
  it('turns its layer on and plays from before the oldest find, at an animal’s story’s pace', () => {
    expect(FEATHERS_STORY).toMatchObject({
      id: 'feathers',
      layer: 'feathers',
      title: 'Feathered animals',
      summary: 'How feathers evolved, from Jurassic fossils to Australian museum specimens',
      fromMa: 170,
      maPerSecond: 2,
    });
    expect(Math.max(...sites.sites.map((site) => site.ma))).toBeLessThan(FEATHERS_STORY.fromMa);
    expect(FEATHERS_STORY.words).toEqual(
      expect.arrayContaining(['feather', 'feathers', 'dinosaur feathers', 'origin of birds']),
    );
  });
});
