import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { defaultViewState, type GlobeCamera, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../markerCard';
import { markerTeller, type Spot } from './markers';
import { movesOverEarth, onlyMoved, overEarth } from './onEarth';
import type { Thing } from './things';

const start = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const AT = { latitude: 10, longitude: 20 };
const SPOTS: readonly Spot[] = [
  { id: 'a', point: AT },
  { id: 'b', point: { latitude: 10, longitude: 23 } },
];
const NEAR = 1.1;
const over = (distance: number, longitude = 20): GlobeCamera => ({
  target: { latitude: 10, longitude },
  distance,
});
const card = (title: string): MarkerCardContent => ({ title, facts: [], links: [] });

/** The app round it: a view that changes, a camera that flies, and what the corner tells. */
function setUp(from: Partial<ViewState> = {}) {
  let state: ViewState = { ...start, camera: over(3, 60), ...from };
  const told: (Thing | null)[] = [];
  const setCamera = vi.fn();
  const steps: (string | undefined)[] = [];
  let note = 'first';
  const teller = markerTeller(
    'marker',
    {
      cards: { tell: (_by, thing) => told.push(thing) },
      camera: { setCamera },
      change(update, history) {
        state = update(state);
        steps.push(history);
        // The app shows each change at once, before the camera sets off.
        teller.keep(overEarth(state), SPOTS);
      },
    },
    {
      card: (id) => (id === 'unknown' ? null : { ...card(id), note }),
      near: () => NEAR,
      inSight: 2,
    },
  );
  teller.keep(overEarth(state), SPOTS);
  return {
    teller,
    told,
    steps,
    setCamera,
    state: () => state,
    know: (more: string) => {
      note = more;
    },
    /** The camera as it moves, by hand or in flight. */
    move: (camera: GlobeCamera, playing = false) => {
      state = { ...state, camera };
      teller.keep(camera, SPOTS, playing);
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('going to a marker on Earth', () => {
  it('Given one tapped from afar, Then the view flies to it in one step back, and it is told of all the way', () => {
    const { teller, told, steps, setCamera, state, move } = setUp();
    expect(teller.go('a')).toBe(true);
    expect(steps).toEqual(['step']);
    expect(state().camera).toEqual({ target: AT, distance: NEAR });
    expect(setCamera).toHaveBeenCalledExactlyOnceWith({ target: AT, distance: NEAR });
    for (const camera of [over(3, 55), over(2.5, 30), over(1.6, 20), over(NEAR, 20)]) move(camera);
    expect(told).toEqual([
      expect.objectContaining({ key: 'marker a', stays: true, quiet: false, inSight: 2 }),
    ]);
    expect(teller.told()).toBe('a');
  });

  it('Given one in view from nearer, Then the view does not back away; one far off is gone to at its own height', () => {
    const near = setUp({ camera: over(1.05, 20.5) });
    near.teller.go('a');
    expect(near.state().camera.distance).toBe(1.05);
    const far = setUp({ camera: over(1.05, 120) });
    far.teller.go('a');
    expect(far.state().camera.distance).toBe(NEAR);
  });

  it('comes back to Earth from a planet, the sky or a craft', () => {
    const { teller, state } = setUp({ focus: 'mars', on: { kind: 'craft', id: 'd00937' } });
    teller.go('a');
    expect(state()).toMatchObject({ focus: 'earth', view: 'free', on: null });
  });

  it('goes nowhere for one not marked now', () => {
    const { teller, told, steps } = setUp();
    expect(teller.go('unknown')).toBe(false);
    expect([told, steps]).toEqual([[], []]);
  });

  it('Given one asked for before it is marked, Then the view goes there once it is, with no step of its own', async () => {
    const { teller, steps, state } = setUp();
    const late: Spot = { id: 'late', point: { latitude: -30, longitude: 5 } };
    teller.ask('late');
    expect([teller.told(), steps]).toEqual([null, []]);
    teller.keep(overEarth(state()), [...SPOTS, late]);
    // All else is drawn first.
    expect(teller.told()).toBeNull();
    await Promise.resolve();
    expect(teller.told()).toBe('late');
    expect(steps).toEqual([undefined]);
    expect(state().camera.target).toEqual(late.point);
  });

  it('Given one asked for that is marked, Then it is gone to at once; given another asked for, the first is forgotten', async () => {
    const { teller, steps, move } = setUp();
    teller.ask('late');
    teller.ask('a');
    expect([teller.told(), steps]).toEqual(['a', ['step']]);
    teller.ask('late');
    teller.unask();
    teller.keep(over(NEAR), [{ id: 'late', point: AT }, ...SPOTS]);
    await Promise.resolve();
    move(over(NEAR));
    expect(teller.told()).toBe('a');
  });

  it('Given the view risen from it, or turned away, Then it lets it go', () => {
    for (const away of [over(1.5), over(NEAR, 24)]) {
      const { teller, told, move } = setUp();
      teller.go('a');
      move(over(NEAR));
      move(away);
      expect(told.at(-1)).toBeNull();
      expect(teller.told()).toBeNull();
    }
  });

  it('Given it no longer marked, or the view no longer over Earth, Then it lets it go', () => {
    const { teller, told } = setUp();
    teller.go('a');
    teller.keep(over(NEAR), []);
    expect(told.at(-1)).toBeNull();
    teller.keep(over(NEAR), SPOTS);
    teller.go('a');
    teller.keep(null, SPOTS);
    expect(told.at(-1)).toBeNull();
  });
});

describe('coming to a marker by hand', () => {
  it('tells of the nearest once the view has stayed with it, folded if the reader had folded the corner', () => {
    const { told, move } = setUp();
    move(over(1.15, 20.2));
    expect(told).toEqual([]);
    vi.advanceTimersByTime(300);
    move(over(1.14, 20.2));
    vi.advanceTimersByTime(150);
    expect(told).toEqual([expect.objectContaining({ key: 'marker a', quiet: true })]);
    // Another come to from there takes its place.
    move(over(1.14, 23));
    vi.advanceTimersByTime(500);
    expect(told.slice(1)).toEqual([null, expect.objectContaining({ key: 'marker b' })]);
  });

  it('tells of none in passing, drawing back, from too high, or as time plays', () => {
    const { told, move } = setUp();
    move(over(1.14));
    vi.advanceTimersByTime(200);
    move(over(1.14, 40));
    vi.advanceTimersByTime(1000);
    for (const distance of [1.14, 1.16, 1.18]) {
      move(over(distance));
      vi.advanceTimersByTime(200);
    }
    move(over(2));
    vi.advanceTimersByTime(1000);
    move(over(1.1), true);
    vi.advanceTimersByTime(1000);
    expect(told).toEqual([]);
  });
});

describe('a marker’s story', () => {
  it('Given a step within it, Then more known of it waits until the way back', () => {
    const { teller, told, know } = setUp();
    teller.show(card('nothing told of'));
    teller.again();
    expect(told).toEqual([]);
    teller.go('a');
    teller.show(card('How was this dated?'));
    expect(told.at(-1)).toMatchObject({ key: 'marker a', card: { title: 'How was this dated?' } });
    know('second');
    teller.again();
    expect(told).toHaveLength(2);
    teller.show(card('a'));
    teller.again();
    expect(told.at(-1)).toMatchObject({ key: 'marker a', card: { title: 'a', note: 'second' } });
  });

  it('Given what it offers takes the view over, Then it goes, and is not told of again while the view stays', () => {
    const { teller, told, move } = setUp();
    teller.go('a');
    move(over(NEAR));
    teller.leave();
    expect(told.at(-1)).toBeNull();
    move(over(NEAR, 20.01));
    vi.advanceTimersByTime(1000);
    expect(told).toHaveLength(2);
    move(over(NEAR, 30));
    move(over(NEAR));
    vi.advanceTimersByTime(1000);
    expect(told.at(-1)).toMatchObject({ key: 'marker a' });
  });

  it('rises from it to where the others are seen', () => {
    const { teller, told, setCamera, steps } = setUp();
    teller.go('a');
    teller.rise();
    expect(told.at(-1)).toBeNull();
    expect(setCamera).toHaveBeenLastCalledWith({ target: AT, distance: 3.2 });
    expect(steps).toEqual(['step', 'step']);
  });
});

describe('the view over Earth, as its markers watch it', () => {
  it('tells the view moving alone from anything else changing', () => {
    const moved = { ...start, camera: over(2) };
    expect(onlyMoved(null, start)).toBe(false);
    expect(onlyMoved(start, { ...start })).toBe(false);
    expect(onlyMoved(start, moved)).toBe(true);
    expect(onlyMoved(start, { ...moved, ma: 66 })).toBe(false);
  });

  it('is every move near the ground, a step at a time from higher, and nothing elsewhere', () => {
    const near = { ...start, camera: over(1.2) };
    expect(movesOverEarth(near)).toBe(near.camera);
    const high = (distance: number) => movesOverEarth({ ...start, camera: over(distance) });
    expect(high(10)).toBe(high(10.1));
    expect(high(10)).not.toBe(high(30));
    for (const elsewhere of [
      { focus: 'mars' },
      { view: 'moon-from-earth' },
      { mode: 'sky' },
      { on: { kind: 'craft', id: 'd00937' } },
    ] as const)
      expect(movesOverEarth({ ...near, ...elsewhere })).toBeNull();
  });
});
