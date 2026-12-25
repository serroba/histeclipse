import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ORBITING } from '../../astro/planets';
import { defaultViewState, type Layer, type ViewState } from '../../state/viewState';
import { createPlanets } from './planets';

const JD = 2_460_686;
const START = defaultViewState(new Date('2025-01-10T12:00:00Z'));
const from = (distance: number, ...layers: Layer[]): ViewState => ({
  ...START,
  layers: new Set(layers),
  camera: { ...START.camera, distance },
});

let frames: (() => void)[] = [];
beforeEach(() => {
  frames = [];
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => frames.push(run));
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/** The planets, their theory in, over a globe that records what it is asked to draw. */
async function planets() {
  const globe = { setSaturnRings: vi.fn(), setOrbits: vi.fn() };
  const setOrbits = vi.fn();
  const moons = vi.fn();
  const made = createPlanets({
    base: '/',
    globe,
    zoomRail: { setOrbits },
    refresh: vi.fn(),
    orbitsDrawn: moons,
  });
  await made.load();
  /** Run frames until none is waiting; how many that took. */
  const settle = (): number => {
    let count = 0;
    for (let next = frames.shift(); next !== undefined; next = frames.shift()) {
      next();
      count += 1;
    }
    return count;
  };
  return { ...made, globe, button: setOrbits, moons, settle };
}

describe('the orbits drawn as the view goes out (#2245)', () => {
  it('Given them first asked for, Then a part is worked out a frame, and all are drawn together', async () => {
    const { showOrbits, globe, button, moons, settle } = await planets();
    showOrbits(from(300_000), JD);
    expect(button).toHaveBeenLastCalledWith(true, true);
    expect(globe.setOrbits).not.toHaveBeenCalled();
    // Asked again before they are ready, as while the view moves: no second frame waits.
    showOrbits(from(310_000), JD);
    expect(frames).toHaveLength(1);
    // Eight paths, each in four parts, the first of them at once.
    expect(settle()).toBe(31);
    expect(globe.setOrbits).toHaveBeenCalledOnce();
    const [paths, look] = globe.setOrbits.mock.calls[0] as [
      Record<string, unknown[]>,
      { strength: number; moons: boolean },
    ];
    expect(Object.keys(paths)).toEqual([...ORBITING]);
    expect(Object.values(paths).every((path) => path.length === 128)).toBe(true);
    // Fainter than the layer draws them, and no moon's.
    expect(look.moons).toBe(false);
    expect(look.strength).toBeLessThan(1);
    expect(moons).not.toHaveBeenCalled();
  });

  it('Given the layer turned on, Then they are drawn in full, with every moon’s', async () => {
    const { showOrbits, globe, moons, settle } = await planets();
    showOrbits(from(300_000), JD);
    settle();
    showOrbits(from(300_000, 'orbits'), JD);
    expect(frames).toHaveLength(0);
    expect(globe.setOrbits.mock.lastCall?.[1]).toEqual({ strength: 1, moons: true });
    // The same paths, so the globe need not build them again.
    expect(globe.setOrbits.mock.lastCall?.[0]).toBe(globe.setOrbits.mock.calls[0]?.[0]);
    expect(moons).toHaveBeenCalledWith('earth');
  });

  it('Given time jumps a century while it stands, Then every stale path is drawn again', async () => {
    const { showOrbits, globe, settle } = await planets();
    showOrbits(from(300_000), JD);
    settle();
    globe.setOrbits.mockClear();
    showOrbits(from(300_000), JD + 36_525);
    settle();
    // The globe builds them again only for new paths: once for each.
    expect(new Set(globe.setOrbits.mock.calls.map(([paths]) => paths as unknown)).size).toBe(
      ORBITING.length + 1,
    );
  });

  it('Given them hidden while still being worked out, Then none are drawn', async () => {
    const { showOrbits, globe, button, settle } = await planets();
    showOrbits(from(300_000), JD);
    showOrbits({ ...from(300_000), orbits: 'off' }, JD);
    expect(settle()).toBe(1);
    expect(globe.setOrbits).not.toHaveBeenCalled();
    expect(button).toHaveBeenLastCalledWith(true, false);
  });

  it('Given them drawn, When the view comes back to Earth, Then they and the button go', async () => {
    const { showOrbits, globe, button, settle } = await planets();
    showOrbits(from(300_000), JD);
    settle();
    showOrbits(from(4.5), JD);
    expect(globe.setOrbits).toHaveBeenLastCalledWith(null);
    expect(button).toHaveBeenLastCalledWith(false, false);
  });
});
