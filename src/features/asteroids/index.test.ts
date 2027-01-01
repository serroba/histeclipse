import { describe, expect, it, vi } from 'vitest';

import data from '../../../public/data/asteroids.json';
import nearEarthData from '../../../public/data/near-earth.json';
import { BODY_RADIUS } from '../../globe/bodyRadius';
import { defaultViewState, type ViewState } from '../../state/viewState';
import type { Tell } from '../../ui/told/things';
import type { SceneAsteroid } from './beltLayer';
import { mountAsteroids } from '.';

const J2000 = 2451545;
const home = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const at = (distance: number, focus: ViewState['focus'] = 'earth'): ViewState => ({
  ...home,
  focus,
  camera: { ...home.camera, distance: distance / BODY_RADIUS[focus] },
});

function setup() {
  let current = home;
  let planetsReady = true;
  const update = vi.fn<(bodies: readonly SceneAsteroid[] | null) => void>();
  const tell = vi.fn<Tell>();
  const setCamera = vi.fn();
  const notify = vi.fn<(message: string, retry?: () => void) => void>();
  const fetchJson = vi.fn((url: string) =>
    Promise.resolve(
      new Response(JSON.stringify(url.includes('near-earth') ? nearEarthData : data)),
    ),
  );
  const planets = { heliocentric: () => [1.5e8, 0, 0] };
  const belt = mountAsteroids({
    base: '/',
    fetchJson,
    store: {
      get: () => current,
      set(change: (state: ViewState) => ViewState) {
        current = change(current);
      },
    },
    globe: { addLayer: () => ({ update }), setCamera },
    ephemerides: { planets: () => (planetsReady ? planets : null) },
    tell,
    notify,
  } as unknown as Parameters<typeof mountAsteroids>[0]);
  const shown = () => update.mock.lastCall?.[0] ?? [];
  return {
    update,
    fetchJson,
    notify,
    setCamera,
    /** What was last told of, if anything. */
    told: () => {
      const thing = tell.mock.lastCall?.[1];
      return thing !== undefined && thing !== null && 'card' in thing ? thing : null;
    },
    view: () => current,
    shown,
    named: (name: string) => shown().find((body) => body.name === name),
    pick: belt.pick,
    ready(value: boolean) {
      planetsReady = value;
    },
    show(state: ViewState, time = J2000) {
      current = state;
      belt.show(state, time);
    },
    move(state: ViewState) {
      const previous = current;
      current = state;
      if (belt.when(state, previous)) belt.draw(state);
    },
  };
}

describe('small bodies in the Solar System', () => {
  it('leaves close, attached, sky, deep time and stellar views alone', () => {
    const belt = setup();
    const far = at(60_000);
    belt.show(home);
    belt.move(at(150));
    belt.move({ ...far, mode: 'sky' });
    belt.move({ ...far, ma: 100 });
    belt.move({ ...far, view: 'earthrise' });
    belt.move({ ...far, on: { kind: 'craft', id: 'd00271' } });
    belt.move(at(1e10));
    expect(belt.fetchJson).not.toHaveBeenCalled();
    expect(belt.update).not.toHaveBeenCalled();
  });

  it('fades the main belt in and back out at the same scale from any body', async () => {
    const belt = setup();
    belt.show(home);
    belt.move(at(5000));
    await vi.waitFor(() => {
      expect(belt.named('Vesta')).toBeDefined();
    });
    expect(belt.named('Vesta')?.opacity).toBeGreaterThan(0);
    expect(belt.named('Vesta')?.opacity).toBeLessThan(1);
    belt.move(at(60_000, 'sun'));
    expect(belt.named('Vesta')?.opacity).toBe(1);
    expect(belt.named('Makemake')).toBeUndefined();
    belt.move(at(600_000, 'moon'));
    expect(belt.named('Vesta')?.opacity).toBeGreaterThan(0);
    expect(belt.named('Vesta')?.opacity).toBeLessThan(1);
    expect(belt.named('Makemake')?.opacity).toBeGreaterThan(0);
    belt.move(at(3_750_000));
    expect(belt.named('Makemake')?.opacity).toBe(1);
    expect(belt.named('Pluto')).toBeUndefined();
    expect(belt.named('Vesta')).toBeUndefined();
    belt.move(at(7_000_000));
    expect(belt.named('Makemake')?.opacity).toBeLessThan(1);
    belt.move(at(10_000_000));
    expect(belt.update).toHaveBeenLastCalledWith(null);
    belt.move(at(60_000));
    expect(belt.named('Vesta')?.opacity).toBe(1);
    belt.move(home);
    expect(belt.update).toHaveBeenLastCalledWith(null);
    expect(belt.fetchJson).toHaveBeenCalledTimes(2);
  });

  it('places the bodies at the moment shown, and goes to one from its name', async () => {
    const belt = setup();
    const far = at(300_000);
    belt.show(far);
    await vi.waitFor(() => {
      expect(belt.named('Apophis')).toBeDefined();
    });
    expect(belt.shown().every(({ km }) => km.every(Number.isFinite))).toBe(true);
    const names = belt
      .shown()
      .filter((each) => each.named)
      .map((each) => each.name);
    expect(names).toEqual(
      expect.arrayContaining(['Ceres', 'Vesta', 'Chiron', 'Eros', 'Bennu', 'Ryugu']),
    );
    expect(names).not.toContain('Gudrun');
    const before = belt.named('Vesta')?.km;
    belt.show(far, J2000 + 1);
    expect(belt.named('Vesta')?.km).not.toEqual(before);
    belt.pick('asteroid:1');
    expect(belt.told()?.card.title).toBe('Ceres');
    // Beyond it, looking back at the Sun, and told of first.
    expect(belt.view()).toMatchObject({ focus: 'sun', view: 'free', on: null });
    expect(belt.setCamera).toHaveBeenLastCalledWith(belt.view().camera);
    expect(belt.shown()[0]?.name).toBe('Ceres');
    belt.pick('asteroid:99942');
    expect(belt.told()?.card.title).toBe('Apophis');
    belt.pick('comet:1');
    belt.pick('asteroid:unknown');
    expect(belt.setCamera).toHaveBeenCalledTimes(2);
  });

  it('Given one too small to be named, Then gone to it is named, until the view leaves it', async () => {
    const belt = setup();
    belt.show(at(60_000));
    await vi.waitFor(() => {
      expect(belt.named('Gudrun')).toBeDefined();
    });
    expect(belt.named('Gudrun')?.named).toBe(false);
    belt.pick(`asteroid:${belt.named('Gudrun')?.number ?? ''}`);
    expect(belt.named('Gudrun')?.named).toBe(true);
    belt.told()?.away?.();
    expect(belt.named('Gudrun')?.named).toBe(false);
    belt.pick('asteroid:4');
    expect(belt.told()?.card.title).toBe('Vesta');
    belt.move(home);
    expect(belt.told()).toBeNull();
  });

  it('waits for the planets and skips the near-Earth file at the Kuiper belt', async () => {
    const belt = setup();
    belt.ready(false);
    const far = at(3_750_000);
    belt.show(far);
    await vi.waitFor(() => {
      expect(belt.fetchJson).toHaveBeenCalledOnce();
    });
    expect(belt.update).not.toHaveBeenCalled();
    belt.ready(true);
    belt.show(far);
    await vi.waitFor(() => {
      expect(belt.named('Sedna')).toBeDefined();
    });
    expect(belt.fetchJson).toHaveBeenCalledOnce();
  });

  it('offers retry in the notice and honours a return home during the fetch', async () => {
    const belt = setup();
    belt.fetchJson.mockRejectedValueOnce(new Error('offline'));
    const far = at(3_750_000);
    belt.show(far);
    await vi.waitFor(() => {
      expect(belt.notify).toHaveBeenCalledWith(
        'Could not load the asteroids: offline',
        expect.any(Function),
      );
    });
    belt.show(far, J2000 + 1);
    expect(belt.fetchJson).toHaveBeenCalledOnce();
    belt.notify.mock.lastCall?.[1]?.();
    belt.move(home);
    await vi.waitFor(() => {
      expect(belt.fetchJson).toHaveBeenCalledTimes(2);
    });
    expect(belt.update).not.toHaveBeenCalled();
    belt.move(far);
    await vi.waitFor(() => {
      expect(belt.named('Makemake')).toBeDefined();
    });
  });
});
