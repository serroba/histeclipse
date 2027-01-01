// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IDENTITY } from '../../astro/matrix';
import type { Focus } from '../../globe/focus';
import {
  defaultViewState,
  MILKY_WAY_DISTANCE,
  type GlobeCamera,
  type ViewState,
} from '../../state/viewState';
import type { GalaxyStop } from '../../ui/zoomRail';
import type { FeatureContext } from '../feature';
import { galaxyStop } from './galaxyStop';
import { faceOn } from './galaxyViews';

const NOW = new Date('2024-05-08T12:00:00Z');

/** A page with a globe of a size, the layout's free space written on it. */
function globe(width: number, height: number, top: number, bottom: number): HTMLElement {
  const element = document.createElement('div');
  element.dataset['testid'] = 'globe';
  Object.defineProperties(element, {
    clientWidth: { value: width, configurable: true },
    clientHeight: { value: height, configurable: true },
  });
  element.style.setProperty('--free-top', `${String(top)}px`);
  element.style.setProperty('--free-bottom', `${String(bottom)}px`);
  element.style.setProperty('--free-left', '0px');
  document.body.replaceChildren(element);
  return element;
}

function mounted(state: ViewState | null = defaultViewState(NOW)) {
  const setCamera = vi.fn<(camera: GlobeCamera) => void>();
  const zoomTo = vi.fn<(distance: number) => void>();
  const listeners: ((camera: GlobeCamera, focus: Focus) => void)[] = [];
  const told: GalaxyStop[] = [];
  let shown = state;
  const change = vi.fn<FeatureContext<'camera'>['change']>((update) => {
    if (shown !== null) shown = update(shown);
  });
  const context = {
    change,
    camera: {
      setCamera,
      zoomTo,
      onCameraChange: (listener: (camera: GlobeCamera, focus: Focus) => void) => {
        listeners.push(listener);
      },
    },
    zoomRail: {
      setGalaxyStop: (stop: GalaxyStop) => {
        told.push(stop);
      },
    },
  } as unknown as FeatureContext<'camera' | 'zoomRail'>;
  const stop = galaxyStop(context, () =>
    shown === null ? null : { state: shown, turned: IDENTITY },
  );
  const moved = (distance: number, focus: Focus = 'earth') => {
    for (const listener of listeners)
      listener({ target: { latitude: 0, longitude: 0 }, distance }, focus);
  };
  return {
    stop,
    change,
    setCamera,
    zoomTo,
    moved,
    told: () => told.at(-1),
    show: (next: ViewState | null) => {
      shown = next;
    },
  };
}

const resized = (): void => {
  document.dispatchEvent(new Event('free-space'));
};

describe('the Milky Way stop, as the Galaxy has it (#2331)', () => {
  beforeEach(() => {
    document.body.replaceChildren();
  });

  it('Given a phone upright, Then the stop is where the disc fills the width, its nearest', () => {
    globe(409, 879, 178, 102);
    const { told } = mounted();
    expect(told()?.distance).toBe(MILKY_WAY_DISTANCE);
  });

  it('Given a phone on its side, Then the stop is as much farther as the free height is less', () => {
    globe(844, 390, 0, 170);
    const { told } = mounted();
    expect(told()?.distance).toBeCloseTo((MILKY_WAY_DISTANCE * 390) / 220, -3);
  });

  it('Given no globe on the page yet, Then the nearest', () => {
    const { told } = mounted();
    expect(told()?.distance).toBe(MILKY_WAY_DISTANCE);
  });

  it('When the stop is tapped from Earth, Then the camera glides to the Galaxy face on from there', () => {
    globe(844, 390, 0, 170);
    const { told, setCamera, change } = mounted();
    expect(told()?.arrive()).toBe(true);
    expect(change).toHaveBeenCalledWith(expect.any(Function), 'step');
    const distance = told()?.distance ?? 0;
    const camera = faceOn(IDENTITY, distance, [0, 8.15, 0.0208]);
    expect(setCamera).toHaveBeenCalledWith(camera);
    const earth = defaultViewState(NOW);
    expect(change.mock.calls[0]?.[0](earth)).toEqual({ ...earth, camera });
  });

  it('When it is tapped round another body, at the black hole, or before a view is shown, Then the rail zooms as to any stop', () => {
    globe(409, 879, 178, 102);
    const start = defaultViewState(NOW);
    const { told, setCamera, show } = mounted({ ...start, focus: 'mars' });
    expect(told()?.arrive()).toBe(false);
    show({ ...start, centre: 'sgra' });
    expect(told()?.arrive()).toBe(false);
    show({ ...start, view: 'earthrise' });
    expect(told()?.arrive()).toBe(false);
    show(null);
    expect(told()?.arrive()).toBe(false);
    expect(setCamera).not.toHaveBeenCalled();
  });

  it('Given the camera arrived, When the panels change the free space, Then it follows the fit, and the rail is told', () => {
    const element = globe(844, 390, 0, 100);
    const { told, zoomTo, moved } = mounted();
    const first = told()?.distance ?? 0;
    told()?.arrive();
    moved(first / 2);
    moved(first);
    // The universe's clock takes more of the height on arriving.
    element.style.setProperty('--free-bottom', '170px');
    resized();
    const second = told()?.distance ?? 0;
    expect(second).toBeGreaterThan(first * 1.2);
    expect(zoomTo).toHaveBeenCalledWith(second);
    // A pixel's change is not worth a move.
    element.style.setProperty('--free-bottom', '171px');
    resized();
    expect(zoomTo).toHaveBeenCalledTimes(1);
  });

  it('Given the way out from Earth, When the panels change before the camera is there or as it lands, Then it follows the fit', () => {
    const element = globe(1280, 720, 0, 170);
    const { told, zoomTo, moved, show, change } = mounted();
    const start = defaultViewState(NOW);
    const at = (distance: number): ViewState => ({
      ...start,
      camera: { ...start.camera, distance },
    });
    told()?.arrive();
    // Still near Earth as its own controls leave.
    moved(30);
    show(at(30));
    element.style.setProperty('--free-bottom', '0px');
    resized();
    const nearest = told()?.distance ?? 0;
    expect(zoomTo).toHaveBeenLastCalledWith(nearest);
    // Landed, but last drawn on the way, as the universe's clock comes.
    moved(nearest);
    show(at(nearest / 1000));
    change.mockImplementationOnce((update) => {
      update(at(nearest));
    });
    element.style.setProperty('--free-bottom', '126px');
    resized();
    expect(told()?.distance).toBeGreaterThan(nearest * 1.1);
    expect(zoomTo).toHaveBeenLastCalledWith(told()?.distance);
    expect(zoomTo).toHaveBeenCalledTimes(2);
  });

  it('leaves a flight to the magnetar alone as its controls take the clock’s place', () => {
    const element = globe(844, 390, 0, 100);
    const { told, zoomTo, moved, show } = mounted();
    told()?.arrive();
    moved(told()?.distance ?? 0);
    show({ ...defaultViewState(NOW), galactic: 'flare', flare: -180 });
    element.style.setProperty('--free-bottom', '190px');
    resized();
    expect(zoomTo).not.toHaveBeenCalled();
  });

  it('leaves a flight to another galaxy, or in to the planets, alone as the panels make way', () => {
    const element = globe(844, 390, 0, 100);
    const { told, zoomTo, moved, show } = mounted();
    const start = defaultViewState(NOW);
    let bottom = 100;
    const off = (state: ViewState) => {
      told()?.arrive();
      moved(told()?.distance ?? 0);
      show(state);
      bottom += 40;
      element.style.setProperty('--free-bottom', `${String(bottom)}px`);
      resized();
    };
    const whole = { ...start.camera, distance: told()?.distance ?? 0 };
    off({ ...start, camera: whole, cosmos: 'famous-smethurst-padma' });
    off({ ...start, camera: { ...whole, distance: 3_750_000 } });
    expect(zoomTo).not.toHaveBeenCalled();
    // Still there, the camera follows.
    off({ ...start, camera: whole });
    expect(zoomTo).toHaveBeenCalledOnce();
  });

  it('leaves Back to its own flight', () => {
    const element = globe(844, 390, 0, 100);
    const { stop, told, zoomTo, moved } = mounted();
    stop.keep();
    moved(told()?.distance ?? 0);
    stop.leave();
    element.style.setProperty('--free-bottom', '190px');
    resized();
    expect(zoomTo).not.toHaveBeenCalled();
  });

  it('Given the reader zoomed for themself after arriving, or went elsewhere, Then the fit no longer moves the camera', () => {
    const element = globe(844, 390, 0, 100);
    const { told, zoomTo, moved } = mounted();
    const first = told()?.distance ?? 0;
    told()?.arrive();
    moved(first);
    // Turning by hand keeps the distance, and the fit.
    moved(first * 1.001);
    moved(first * 3);
    element.style.setProperty('--free-bottom', '170px');
    resized();
    expect(zoomTo).not.toHaveBeenCalled();
    // The rail still learns where the stop now is.
    expect(told()?.distance).toBeGreaterThan(first);
    told()?.arrive();
    moved(1e6, 'sun');
    element.style.setProperty('--free-bottom', '100px');
    resized();
    expect(zoomTo).not.toHaveBeenCalled();
  });

  it('Given a new fit still on its way, When the reader goes to Earth, Then a later fit leaves the camera alone', () => {
    const element = globe(844, 390, 0, 100);
    const { told, zoomTo, moved } = mounted();
    const first = told()?.distance ?? 0;
    told()?.arrive();
    moved(first);
    element.style.setProperty('--free-bottom', '170px');
    resized();
    expect(zoomTo).toHaveBeenCalledTimes(1);
    // On its way to the new fit, then the Earth stop is pressed: the camera glides in.
    moved(first * 1.1);
    moved(first * 0.8);
    moved(first * 0.1);
    element.style.setProperty('--free-bottom', '100px');
    resized();
    expect(zoomTo).toHaveBeenCalledTimes(1);
  });

  it('Given a link opened at the stop, Then the camera stays as the link has it whatever the panels do', () => {
    const element = globe(844, 390, 0, 100);
    const { zoomTo, setCamera, moved } = mounted();
    moved(3.6e14);
    element.style.setProperty('--free-bottom', '170px');
    resized();
    expect(zoomTo).not.toHaveBeenCalled();
    expect(setCamera).not.toHaveBeenCalled();
  });

  it('Given an arrival that never got there, Then it is given up', () => {
    const element = globe(844, 390, 0, 100);
    const { told, zoomTo, moved } = mounted();
    told()?.arrive();
    const later = vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 10_000);
    moved(1e9);
    later.mockRestore();
    element.style.setProperty('--free-bottom', '170px');
    resized();
    expect(zoomTo).not.toHaveBeenCalled();
  });

  it('keeps the cards’ face-on view fitted too', () => {
    const element = globe(844, 390, 0, 100);
    const { stop, told, zoomTo, moved, show } = mounted();
    const first = told()?.distance ?? 0;
    const camera = stop.faceOn(IDENTITY);
    expect(camera.distance).toBeCloseTo(first, -3);
    stop.keep();
    show({ ...defaultViewState(NOW), camera });
    moved(first);
    element.style.setProperty('--free-bottom', '170px');
    resized();
    expect(zoomTo).toHaveBeenCalledTimes(1);
  });
});
