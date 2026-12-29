import { describe, expect, it, vi } from 'vitest';

import { LONDON_STEPS, LONDON_YEARS } from '../../state/slices/climate';
import { defaultViewState, type GlobeCamera, type ViewState } from '../../state/viewState';
import { atStep } from '../../state/londonPlan';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { away, firstToCome, PLAN_YEARS, planFollows, planPlay } from './planPlay';
import { STEPS } from './thamesModel';
import { wholeThames } from './thamesRisk';

const start: ViewState = {
  ...defaultViewState(new Date('2016-10-01T12:00:00Z')),
  layers: new Set(['futures']),
  camera: { target: { latitude: 23, longitude: 90 }, distance: 4 },
};

/** The view with the bar moved to a year, as a drag along it does. */
function inYear(state: ViewState, year: number): ViewState {
  return { ...state, time: moveToYear(state.time, astronomicalYear(year)) };
}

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
  it('has the six steps a link can name, at the dates the bar marks', () => {
    expect(STEPS).toHaveLength(LONDON_STEPS);
    expect(STEPS.map(({ year }) => year)).toEqual([...LONDON_YEARS]);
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

  it('plays from the estuary, and Leave puts back the year and the view', () => {
    const { asks, go, setCamera, at } = setup();
    asks.play();
    expect(at().planStep).toBe(0);
    expect(at().time.date.year).toBe(2030);
    // The bar shows the years the plan runs over, so its dates have room on the track (#2397).
    expect(at().yearsWindow).toBe(PLAN_YEARS);
    expect(PLAN_YEARS.last).toBe(2100);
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
    expect(at().climateTopic).toBe('stories');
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

  it('follows the bar’s year: dragged, the plan is at the last step due by it (#2397)', () => {
    let state = atStep(start, 0);
    const change = vi.fn((update: (state: ViewState) => ViewState) => {
      state = update(state);
    });
    const waiting: (() => void)[] = [];
    const follows = planFollows({ change }, (run) => waiting.push(run));
    const year = (to: number): ViewState => inYear(state, to);
    const settle = (): void => {
      for (const run of waiting.splice(0)) run();
    };
    // A link that opens on a step is shown as it is.
    follows.seen(state);
    // Dragged within the step's own years, nothing changes.
    state = year(2035);
    follows.seen(state);
    expect(waiting).toHaveLength(0);
    // On to 2045: the second step, once the view has been shown everywhere.
    state = year(2045);
    follows.seen(state);
    expect(state.planStep).toBe(0);
    settle();
    expect(state.planStep).toBe(1);
    expect(state.time.date.year).toBe(2045);
    // The change shown is no move of the year: nothing more is asked.
    follows.seen(state);
    expect(waiting).toHaveLength(0);
    // A step taken moves the year itself: left as it is, even at the bar's end.
    state = atStep(state, 5);
    follows.seen(state);
    expect(waiting).toHaveLength(0);
    expect(state.time.date.year).toBe(2100);
    // Back along the bar to 2031: the first step again.
    state = year(2031);
    follows.seen(state);
    settle();
    expect(state.planStep).toBe(0);
  });

  it('follows nothing once the plan is left, even with a change still waiting', () => {
    let state = atStep(start, 0);
    const change = vi.fn((update: (state: ViewState) => ViewState) => {
      state = update(state);
    });
    const waiting: (() => void)[] = [];
    const follows = planFollows({ change }, (run) => waiting.push(run));
    follows.seen(state);
    state = inYear(state, 2055);
    follows.seen(state);
    // Left before the change was made.
    state = away(state, null);
    follows.seen(state);
    for (const run of waiting.splice(0)) run();
    expect(state.planStep).toBeNull();
    // And a year moved with no plan followed asks nothing.
    state = inYear(state, 2060);
    follows.seen(state);
    expect(waiting).toHaveLength(0);
  });
});
