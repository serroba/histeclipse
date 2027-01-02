import { describe, expect, it, vi } from 'vitest';
import { defaultViewState, type ViewState } from '../state/viewState';
import { markerTeller } from '../ui/told/markers';
import { fromAnywhere } from './fromAnywhere';

const PLACE = { latitude: 10, longitude: 40 };

function teller(distance: number, target = PLACE) {
  let state: ViewState = { ...defaultViewState(new Date(0)), camera: { target, distance } };
  const tell = vi.fn();
  const setCamera = vi.fn();
  const told = markerTeller(
    'find',
    fromAnywhere({
      cards: { tell } as never,
      camera: { setCamera } as never,
      change: (update) => {
        state = update(state);
      },
    }),
    { card: (id) => ({ title: id }) as never, near: () => 1.1 },
  );
  const spots = [{ id: 'herto', point: PLACE }];
  told.keep(state.camera, spots);
  return { told, spots, setCamera, camera: () => state.camera };
}

describe('going to a marker from wherever the globe is', () => {
  it('Given the view asked for is beside it, When the globe is still on the far side of Earth, Then it stays told of', () => {
    const { told, spots, camera } = teller(2.2);
    told.go('herto');
    expect(camera()).toEqual({ target: PLACE, distance: 1.1 });
    told.keep({ target: { latitude: -10, longitude: -140 }, distance: 6 }, spots);
    expect(told.told()).toBe('herto');
    told.keep(camera(), spots);
    // Turned away from once there, it is let go.
    told.keep({ target: { latitude: 10, longitude: 90 }, distance: 1.1 }, spots);
    expect(told.told()).toBeNull();
  });

  it('Given it is in view from nearer already, When it is tapped, Then the view stays as near', () => {
    const { told, setCamera, camera } = teller(1.04, { latitude: 10.1, longitude: 40.1 });
    told.go('herto');
    expect(camera()).toEqual({ target: PLACE, distance: 1.04 });
    expect(setCamera).toHaveBeenCalledExactlyOnceWith({ target: PLACE, distance: 1.04 });
  });

  it('rises from it to see it among the others', () => {
    const { told, camera } = teller(1.1);
    told.go('herto');
    told.rise();
    expect(camera()).toEqual({ target: PLACE, distance: 3.2 });
  });
});
