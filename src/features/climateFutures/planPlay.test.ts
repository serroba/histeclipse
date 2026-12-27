import { describe, expect, it, vi } from 'vitest';

import { LONDON_STEPS } from '../../state/slices/climate';
import { defaultViewState, type GlobeCamera, type ViewState } from '../../state/viewState';
import { atStep, away, barYear, firstToCome, planPlay } from './planPlay';
import { STEPS } from './thamesModel';
import { wholeThames } from './thamesRisk';

const start: ViewState = {
  ...defaultViewState(new Date('2016-10-01T12:00:00Z')),
  layers: new Set(['futures']),
  camera: { target: { latitude: 23, longitude: 90 }, distance: 4 },
};

function setup(from: ViewState = start) {
  let state = from;
  const change = vi.fn((update: (state: ViewState) => ViewState) => {
    state = update(state);
  });
  const setCamera = vi.fn();
  const go = vi.fn();
  const asks = planPlay({ change, camera: { setCamera } } as never, go, () => false);
  return { asks, go, setCamera, at: () => state };
}

describe('London’s plan, one step at a time (#2395)', () => {
  it('has the six steps a link can name', () => {
    expect(STEPS).toHaveLength(LONDON_STEPS);
  });

  it('starts at the first step still to come, and at the last once all are due', () => {
    expect(firstToCome(2016)).toBe(0);
    expect(firstToCome(2029)).toBe(0);
    // A step due this very year has come.
    expect(firstToCome(2030)).toBe(1);
    expect(firstToCome(2063)).toBe(3);
    expect(firstToCome(2100)).toBe(5);
    expect(firstToCome(2150)).toBe(5);
  });

  it('moves the bar to a step’s year, and leaves it at its end for the step past it', () => {
    expect(STEPS.map((_, step) => barYear(step))).toEqual([2030, 2040, 2050, 2070, 2090, 2100]);
    const third = atStep(start, 2);
    expect(third.planStep).toBe(2);
    expect(third.time.date.year).toBe(2050);
    // The bar shows the years ahead, where a measured year had another window.
    expect(third.yearsWindow).toEqual({ first: 1750, last: 2100 });
    const last = atStep(third, 5);
    expect(last.planStep).toBe(5);
    expect(last.time.date.year).toBe(2100);
    expect(last.yearsWindow).toBe(third.yearsWindow);
  });

  it('plays from the estuary, and Leave puts back the year and the view', () => {
    const { asks, go, setCamera, at } = setup();
    asks.play();
    expect(at().planStep).toBe(0);
    expect(at().time.date.year).toBe(2030);
    // From further up where the view is taller than it is wide.
    expect(go).toHaveBeenCalledExactlyOnceWith(wholeThames(false));
    asks.to(1);
    asks.to(2);
    expect(at()).toMatchObject({ planStep: 2 });
    expect(at().time.date.year).toBe(2050);
    asks.leave();
    expect(at().planStep).toBeNull();
    expect(at().time).toBe(start.time);
    expect(at().yearsWindow).toBe(start.yearsWindow);
    expect(setCamera).toHaveBeenCalledExactlyOnceWith(start.camera);
  });

  it('leaves a link that opened on a step for the whole Earth over London, at its year', () => {
    const linked = atStep(start, 3);
    const { asks, setCamera, at } = setup(linked);
    asks.leave();
    expect(at().planStep).toBeNull();
    expect(at().time.date.year).toBe(2070);
    const [[camera]] = setCamera.mock.calls as [[GlobeCamera]];
    expect(camera.distance).toBeGreaterThan(4);
    expect(camera.target.latitude).toBeCloseTo(51.5, 0);
    expect(camera.target.longitude).toBeCloseTo(0.2, 0);
  });

  it('stays on the estuary at the step’s year for the whole plan, with nothing left to put back', () => {
    const { asks, setCamera, at } = setup();
    asks.play();
    asks.to(3);
    asks.stay();
    expect(at().planStep).toBeNull();
    expect(at().time.date.year).toBe(2070);
    expect(setCamera).not.toHaveBeenCalled();
    // Played again from there, Leave goes back to there.
    asks.play();
    expect(at().planStep).toBe(4);
    asks.leave();
    expect(at().time.date.year).toBe(2070);
    expect(away(at(), null)).toEqual(at());
  });
});
