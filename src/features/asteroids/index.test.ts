import { describe, expect, it, vi } from 'vitest';

import data from '../../../public/data/asteroids.json';
import nearEarthData from '../../../public/data/near-earth.json';
import { BODY_RADIUS } from '../../globe/bodyRadius';
import { defaultViewState, type ViewState } from '../../state/viewState';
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
  const showCard = vi.fn();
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
    store: { get: () => current },
    globe: { addLayer: () => ({ update }) },
    ephemerides: { planets: () => (planetsReady ? planets : null) },
    showCard,
    notify,
  } as unknown as Parameters<typeof mountAsteroids>[0]);
  const shown = () => update.mock.lastCall?.[0] ?? [];
  return {
    update,
    fetchJson,
    notify,
    showCard,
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

  it('places the bodies at the moment shown and opens cards from their names', async () => {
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
    expect(belt.showCard).toHaveBeenLastCalledWith(expect.objectContaining({ title: 'Ceres' }));
    belt.pick('asteroid:99942');
    expect(belt.showCard).toHaveBeenLastCalledWith(expect.objectContaining({ title: 'Apophis' }));
    belt.pick('comet:1');
    belt.pick('asteroid:unknown');
    expect(belt.showCard).toHaveBeenCalledTimes(2);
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
