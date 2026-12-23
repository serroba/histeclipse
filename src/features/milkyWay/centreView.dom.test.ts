// @vitest-environment happy-dom
import { PerspectiveCamera, Scene, type Group } from 'three';
import { describe, expect, it, vi } from 'vitest';

import pictures from '../../../public/data/galactic-centre-pictures.json' with { type: 'json' };
import sStars from '../../../public/data/s-stars.json' with { type: 'json' };
import type { LayerHost } from '../../globe/layerHost';
import { defaultViewState, type GlobeCamera, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { AnimationScheduler } from '../../util/animationLoop';
import type { FeatureContext } from '../feature';
import { centreVantage, centreView, fromEarth } from './centreView';

type Triple = readonly [number, number, number];
const SUN_KM: Triple = [1.2e8, -8e7, -3.5e7];
const off = defaultViewState(new Date('2026-06-01T00:00:00Z'));
const inside: ViewState = { ...off, mode: 'globe', centre: 'sgra' };
const JD = 2_451_545;

/** Frames run by hand: each `tick` a frame `ms` later. */
function frames() {
  let now = 0;
  let waiting: ((now: number) => void) | null = null;
  const scheduler: AnimationScheduler = {
    now: () => now,
    request: (callback) => {
      waiting = callback;
      return 1;
    },
    cancel: () => {
      waiting = null;
    },
  };
  const tick = (ms: number) => {
    now += ms;
    const run = waiting;
    waiting = null;
    run?.(now);
  };
  return { scheduler, tick, running: () => waiting !== null };
}

function mounted() {
  const scene = new Scene();
  const show = vi.fn<(card: MarkerCardContent) => void>();
  const setCamera = vi.fn<(camera: GlobeCamera) => void>();
  const change = vi.fn<(update: (state: ViewState) => ViewState) => void>();
  const notify = vi.fn();
  const context = {
    base: '/',
    fetchJson: vi.fn((url: string) =>
      Promise.resolve(Response.json(url.includes('pictures') ? pictures : sStars)),
    ),
    globe: {
      addLayer: (factory: (host: LayerHost) => unknown) =>
        factory({
          container: document.createElement('div'),
          scene,
          camera: new PerspectiveCamera(),
          afterRender: () => undefined,
          pickable: () => undefined,
          layOutNames: () => undefined,
          requestRender: () => undefined,
          spaceToScene: () => (km: Triple) => [km[0] / 6378, km[1] / 6378, km[2] / 6378],
          holdPoint: () => undefined,
          captureAround: () => undefined,
        } as unknown as LayerHost),
    },
    notify,
    change,
    cards: { show, open: () => false },
    camera: { setCamera },
  } as unknown as FeatureContext<'cards' | 'camera'>;
  const clock = frames();
  const view = centreView(context, clock.scheduler);
  const group = () => scene.getObjectByName('galactic-centre') as Group;
  const s2 = () => {
    const points = group().children[2] as unknown as {
      geometry: { getAttribute(name: string): { getX(i: number): number } };
    };
    return points.geometry.getAttribute('position').getX(0);
  };
  return { context, notify, view, clock, show, setCamera, change, group, s2 };
}

describe('the stars going round the black hole', () => {
  it('stands back 5,000 AU from Earth’s side, raised towards the north', () => {
    const camera = centreVantage();
    expect(camera.distance).toBeCloseTo((5000 * 149_597_870.7) / 6378.137, -3);
    // Earth’s side of Sagittarius A* is towards declination +29°; raised 35° north, 64°.
    expect(camera.target.latitude).toBeCloseTo(29.007811 + 35, 3);
  });

  it('plays them on a year a second, pauses and plays again; a new moment starts afresh', async () => {
    const { view, clock, show, setCamera, group, s2 } = mounted();
    view.show(inside, JD, SUN_KM);
    await vi.waitFor(() => {
      expect(group().visible).toBe(true);
    });
    expect(setCamera).not.toHaveBeenCalled();
    view.pick();
    const card = show.mock.calls.at(-1)?.[0];
    expect(card?.related?.map(({ label }) => label)).toEqual([
      'Pause the stars',
      'Lay the telescope’s picture over it',
      'See it as from Earth',
      'Stand back to see the orbits',
      'Back to Earth',
    ]);
    const start = s2();
    clock.tick(16);
    clock.tick(2000);
    const later = s2();
    expect(later).not.toBeCloseTo(start, 3);
    // Paused: held, and the card says play.
    card?.related?.[0]?.run();
    expect(clock.running()).toBe(false);
    view.show(inside, JD, SUN_KM);
    expect(clock.running()).toBe(false);
    expect(show.mock.calls.at(-1)?.[0].related?.[0]?.label).toBe('Play the stars');
    clock.tick(2000);
    expect(s2()).toBe(later);
    show.mock.calls.at(-1)?.[0].related?.[0]?.run();
    expect(clock.running()).toBe(true);
    // Shown at the same moment, the years played are kept; at another, started again.
    view.show(inside, JD, SUN_KM);
    expect(s2()).toBe(later);
    view.show(inside, JD + 1, SUN_KM);
    expect(s2()).not.toBe(later);
    // Gone out: hidden, stopped.
    view.show(off, JD, SUN_KM);
    expect(group().visible).toBe(false);
    expect(clock.running()).toBe(false);
    // Back in: drawn at once, playing, not flown to again.
    view.show(inside, JD, SUN_KM);
    expect(group().visible).toBe(true);
    expect(clock.running()).toBe(true);
    card?.related?.[3]?.run();
    expect(setCamera).toHaveBeenCalledExactlyOnceWith(centreVantage());
  });

  it('lays the telescope’s picture over the black hole, seen as from Earth, and takes it away', async () => {
    const { view, setCamera, change, group, show } = mounted();
    const photo = () => group().children[4];
    view.show({ ...inside, centre: 'eht' }, JD, SUN_KM);
    await vi.waitFor(() => {
      expect(photo()?.visible).toBe(true);
    });
    expect(setCamera).not.toHaveBeenCalled();
    view.pick();
    const card = show.mock.calls.at(-1)?.[0];
    expect(card?.facts.map(([label]) => label)).toContain('The picture');
    // The pictures on the card, the telescope's first.
    expect(card?.pictures?.pictures[0]?.title).toBe('The shadow of Sagittarius A*');
    // Taken away from the card: the view goes back to the black hole alone.
    card?.related?.[1]?.run();
    const update = change.mock.calls.at(-1)?.[0];
    expect(update?.({ ...inside, centre: 'eht' }).centre).toBe('sgra');
    view.show(inside, JD, SUN_KM);
    expect(photo()?.visible).toBe(false);
    expect(show.mock.calls.at(-1)?.[0].related?.[1]?.label).toBe(
      'Lay the telescope’s picture over it',
    );
    show.mock.calls.at(-1)?.[0].related?.[1]?.run();
    expect(change.mock.calls.at(-1)?.[0](inside).centre).toBe('eht');
    // Laid over again, once in: flown to see it as from Earth.
    setCamera.mockClear();
    view.show({ ...inside, centre: 'eht' }, JD, SUN_KM);
    expect(setCamera).toHaveBeenCalledWith(fromEarth());
  });

  it('keeps the orbits available when the telescope overlay fails to load', async () => {
    const { context, notify, view, group, show } = mounted();
    vi.mocked(context.fetchJson).mockImplementation((url) =>
      url.includes('pictures')
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(Response.json(sStars)),
    );
    view.show({ ...inside, centre: 'eht' }, JD, SUN_KM);
    await vi.waitFor(() => {
      expect(group().visible).toBe(true);
    });
    expect(notify).toHaveBeenCalledWith('The telescope’s picture could not be loaded');
    expect(show).not.toHaveBeenCalled();
    view.show(off, JD, SUN_KM);
  });

  it('gone out before the orbits arrive, draws nothing', async () => {
    const { view, group, show } = mounted();
    view.show(inside, JD, SUN_KM);
    view.show(off, JD, SUN_KM);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(group().visible).toBe(false);
    expect(show).not.toHaveBeenCalled();
  });
});
