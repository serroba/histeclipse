import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/flight.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import { FLIGHT_STORY, flightFeature } from '.';

const finds = vi.fn(() => [150]);
const mountBody = vi.fn(() => ({ show: vi.fn(), finds }));
vi.mock('./body', () => ({ mountFlight: mountBody }));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const layerOn: ViewState = { ...off, layers: withLayer(off.layers, 'flight', true) };
const deep: ViewState = { ...layerOn, ma: 150, deepScale: 'all' };

function mounted() {
  const context = { refresh: vi.fn(), notify: vi.fn() } as unknown as FeatureContext<Capability>;
  return flightFeature.mount(context, context);
}

describe('Flight, four times’ front, loaded with the site (#220)', () => {
  it('asks for the cards and deep time’s chart slot, and picks its finds as flight:<id>', () => {
    expect(flightFeature.needs).toEqual(['cards', 'deepTime']);
    expect(flightFeature.picks).toBe('flight');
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
    expect(shown.finds?.(deep)).toEqual([150]);
  });
});

describe('the story as the animals’ finder offers it (#1763)', () => {
  it('turns its layer on and plays on the whole span from before the first winged insects, Rhyniognatha’s jaws older', () => {
    expect(FLIGHT_STORY).toMatchObject({
      id: 'flight',
      layer: 'flight',
      title: 'Flight, four times',
      fromMa: 330,
      maPerSecond: 2,
    });
    expect(FLIGHT_STORY.scale).toBeUndefined();
    const ages = sites.sites.map((site) => site.ma).filter((ma) => ma !== 408);
    expect(Math.max(...ages)).toBeLessThan(FLIGHT_STORY.fromMa);
    expect(FLIGHT_STORY.words).toEqual(
      expect.arrayContaining(['flight', 'pterosaur', 'echolocation', 'meganeura']),
    );
  });
});
