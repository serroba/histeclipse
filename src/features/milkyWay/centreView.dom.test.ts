// @vitest-environment happy-dom
import { PerspectiveCamera, Scene, Vector3, type Group } from 'three';
import { describe, expect, it, vi } from 'vitest';

import pictures from '../../../public/data/galactic-centre-pictures.json' with { type: 'json' };
import sStars from '../../../public/data/s-stars.json' with { type: 'json' };
import type { LayerHost } from '../../globe/layerHost';
import { defaultViewState, type GlobeCamera, type ViewState } from '../../state/viewState';
import type { AnimationScheduler } from '../../util/animationLoop';
import type { FeatureContext } from '../feature';
import { centreVantage, centreView, fromEarth } from './centreView';
import { CENTRE_WAY_IN, centreStop } from './centreWayIn';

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
  const container = document.createElement('div');
  const camera = new PerspectiveCamera();
  const hooks: (() => void)[] = [];
  const zoomTo = vi.fn<(distance: number) => void>();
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
          container,
          scene,
          camera,
          afterRender: (hook: () => void) => hooks.push(hook),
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
    camera: { setCamera, zoomTo },
  } as unknown as FeatureContext<'camera'>;
  const clock = frames();
  const on = vi.fn();
  const view = centreView(
    context,
    [{ label: 'The Galaxy face on', explain: 'From above', run: on }],
    clock.scheduler,
  );
  const group = () => scene.getObjectByName('galactic-centre') as Group;
  const s2 = () => {
    const points = group().children[2] as unknown as {
      geometry: { getAttribute(name: string): { getX(i: number): number } };
    };
    return points.geometry.getAttribute('position').getX(0);
  };
  /** Put the camera `au` from the black hole, and draw. */
  const from = (au: number) => {
    const { matrix } = group();
    const unit = new Vector3().setFromMatrixColumn(matrix, 0);
    camera.position.setFromMatrixPosition(matrix).addScaledVector(unit, au);
    for (const hook of hooks) hook();
  };
  const story = () => container.querySelector<HTMLElement>('.centre-notes');
  const button = (words: string) => {
    const found = [...(story()?.querySelectorAll('button') ?? [])].find((each) =>
      each.textContent.includes(words),
    );
    if (found === undefined) throw new Error(`No button ${words}`);
    return found;
  };
  return {
    context,
    notify,
    view,
    clock,
    setCamera,
    zoomTo,
    change,
    group,
    s2,
    from,
    story,
    button,
    on,
  };
}

describe('the stars going round the black hole', () => {
  it('stands back 5,000 AU from Earth’s side, raised towards the north', () => {
    const camera = centreVantage();
    expect(camera.distance).toBeCloseTo((5000 * 149_597_870.7) / 6378.137, -3);
    // Earth’s side of Sagittarius A* is towards declination +29°; raised 35° north, 64°.
    expect(camera.target.latitude).toBeCloseTo(29.007811 + 35, 3);
  });

  it('plays them on a year a second, holds them still and lets them go on', async () => {
    const { view, clock, setCamera, group, s2, from, button, story } = mounted();
    view.show(inside, JD, SUN_KM);
    await vi.waitFor(() => {
      expect(group().visible).toBe(true);
    });
    from(5000);
    expect(setCamera).not.toHaveBeenCalled();
    expect(story()?.textContent).toContain('1 second is 1 year');
    const start = s2();
    clock.tick(16);
    clock.tick(2000);
    const later = s2();
    expect(later).not.toBeCloseTo(start, 3);
    button('Hold the stars still').click();
    expect(clock.running()).toBe(false);
    view.show(inside, JD, SUN_KM);
    expect(clock.running()).toBe(false);
    clock.tick(2000);
    expect(s2()).toBe(later);
    button('Let the stars go on').click();
    expect(clock.running()).toBe(true);
    // Shown at the same moment, the years played are kept; at another, started again.
    view.show(inside, JD, SUN_KM);
    expect(s2()).toBe(later);
    view.show(inside, JD + 1, SUN_KM);
    expect(s2()).not.toBe(later);
    // Gone out: hidden, stopped, and nothing more told.
    view.show(off, JD, SUN_KM);
    expect(group().visible).toBe(false);
    expect(clock.running()).toBe(false);
    expect(story()).toBeNull();
    // Back in: drawn at once, playing, not flown to again.
    view.show(inside, JD, SUN_KM);
    expect(group().visible).toBe(true);
    expect(clock.running()).toBe(true);
    expect(setCamera).not.toHaveBeenCalled();
  });

  it('tells its story as the camera comes nearer, each way on a zoom', async () => {
    const { view, group, from, story, button, zoomTo, on } = mounted();
    view.show(inside, JD, SUN_KM);
    await vi.waitFor(() => {
      expect(group().visible).toBe(true);
    });
    const title = () => story()?.querySelector('h3')?.textContent;
    const stop = (id: string) => {
      const found = CENTRE_WAY_IN.find((each) => each.id === id);
      return found === undefined ? NaN : centreStop(found);
    };
    from(5000);
    expect(title()).toBe('Stars round something unseen');
    expect(story()?.querySelectorAll('.told-pictures img')).toHaveLength(4);
    button('The Galaxy face on').click();
    expect(on).toHaveBeenCalledOnce();
    button('S2’s close pass →').click();
    expect(zoomTo).toHaveBeenLastCalledWith(stop('pass'));
    from(550);
    expect(title()).toBe('A star at 7,700 km a second');
    button('← Its stars').click();
    expect(zoomTo).toHaveBeenLastCalledWith(stop('orbits'));
    from(2.4);
    expect(title()).toBe('The black hole’s shadow');
    // Names among the stars are ways in as well.
    view.pick('centre-S2');
    expect(zoomTo).toHaveBeenLastCalledWith(stop('pass'));
    view.pick('centre-sgra');
    expect(zoomTo).toHaveBeenLastCalledWith(stop('shadow'));
  });

  it('lays the telescope’s picture over the black hole, seen as from Earth, and takes it away', async () => {
    const { view, setCamera, change, group, from, button, story } = mounted();
    const photo = () => group().children[4];
    view.show({ ...inside, centre: 'eht' }, JD, SUN_KM);
    await vi.waitFor(() => {
      expect(photo()?.visible).toBe(true);
    });
    expect(setCamera).not.toHaveBeenCalled();
    from(2.4);
    expect(story()?.textContent).toContain('51.8 ± 2.3 microarcseconds');
    expect(story()?.textContent).toContain('EHT Collaboration, via ESO, CC BY 4.0');
    button('Take the picture away').click();
    expect(change.mock.calls.at(-1)?.[0]({ ...inside, centre: 'eht' }).centre).toBe('sgra');
    view.show(inside, JD, SUN_KM);
    expect(photo()?.visible).toBe(false);
    expect(story()?.textContent).not.toContain('51.8 ± 2.3');
    button('Lay the telescope’s picture over it').click();
    expect(change.mock.calls.at(-1)?.[0](inside).centre).toBe('eht');
    // Laid over again, once in: flown to see it as from Earth.
    setCamera.mockClear();
    view.show({ ...inside, centre: 'eht' }, JD, SUN_KM);
    expect(setCamera).toHaveBeenCalledWith(fromEarth());
  });

  it('keeps the orbits available when the telescope overlay fails to load', async () => {
    const { context, notify, view, group, from, story } = mounted();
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
    from(5000);
    // Nothing to show under its heading, so no heading.
    expect(story()?.querySelector('.told-pictures')?.closest('details')?.hidden).toBe(true);
    view.show(off, JD, SUN_KM);
  });

  it('gone out before the orbits arrive, draws nothing', async () => {
    const { view, group, story } = mounted();
    view.show(inside, JD, SUN_KM);
    view.show(off, JD, SUN_KM);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(group().visible).toBe(false);
    expect(story()).toBeNull();
  });
});
