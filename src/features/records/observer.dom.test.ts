// @vitest-environment happy-dom
import { afterEach, it, expect, vi } from 'vitest';
import { IDENTITY } from '../../astro/matrix';
import { createStore } from '../../state/store';
import { defaultViewState, initialInvestigation } from '../../state/viewState';
import { julianDayNumber } from '../../time/julianDay';
import { element } from '../../ui/dom';
import { createObserver, horizonLook, observerTarget } from './observer';
import { fromGround, observerProjection } from './observerProjection';
import type { StudyFrame } from './studyCase';

const moon = { name: 'Moon', azimuth: 180, altitude: 30 };
const star = { name: 'β Virginis', azimuth: 182, altitude: 32 };
const ut = julianDayNumber(1720000);
const jerusalem: StudyFrame = {
  city: 'Jerusalem',
  date: '13 March 4 BCE',
  year: 4,
  time: '01:15',
  ut,
  question: 'When was the eclipse?',
  moon,
  marks: [],
  guide: [],
  phase: 'Eclipse',
  detail: 'Partial',
  place: { latitude: 31.77, longitude: 35.2 },
  preview: { ...moon, fov: 0.85 },
  moment: {
    jdTT: ut,
    horizon: IDENTITY,
    moon: [1, 2, 3],
    sun: [-1, -2, -3],
    observer: [1, 0, 0],
    velocity: [0, 0, 0],
    planets: [
      { name: 'Mars', direction: [1, 0, 1], magnitude: 1 },
      { name: 'Venus', direction: [1, 0, -1], magnitude: 0 },
    ],
  },
};
const babylon: StudyFrame = {
  ...jerusalem,
  city: 'Babylon',
  reference: star,
  marks: [moon, star],
  guide: [moon, star],
  phase: 'Fits the distance',
  detail: '0°',
};

function setup() {
  const gradient = () => ({ addColorStop: vi.fn() });
  const brush = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    createRadialGradient: gradient,
    createLinearGradient: gradient,
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    brush as unknown as CanvasRenderingContext2D,
  );
  const store = createStore({ ...defaultViewState(new Date()), look: horizonLook(jerusalem) });
  const container = element('div');
  Object.defineProperties(container, {
    clientWidth: { value: 1100, configurable: true },
    clientHeight: { value: 780 },
  });
  const sky = { container, setInsets: vi.fn(), setMoment: vi.fn(), setMarks: vi.fn() };
  const hud = element('div'),
    bar = element('div'),
    bottom = element('div', {}, bar);
  const root = element('div', {}, hud, bottom, container);
  document.body.append(root);
  const observer = createObserver({ context: { store }, hud, bar, bottom, sky });
  function find(selector: string): HTMLElement {
    const node = root.querySelector<HTMLElement>(selector);
    if (!node) throw new Error('Missing ' + selector);
    return node;
  }
  return { observer, store, sky, root, find, brush };
}

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('places the Moon in the available sky on mobile, landscape and short windows', () => {
  for (const [width, height] of [
    [390, 844],
    [900, 500],
    [1400, 800],
  ] as const) {
    const bounds = { width, height, top: 115, bottom: 190 };
    for (const altitude of [1, 40, 87]) {
      const body = { azimuth: 355, altitude };
      const look = fromGround(body, bounds);
      const view = observerProjection(bounds, look);
      const position = view.xy(body.azimuth, body.altitude);
      expect(position?.[0]).toBeCloseTo(width / 2);
      expect(position?.[1]).toBeGreaterThan(bounds.top);
      expect(position?.[1]).toBeLessThan(height - bounds.bottom);
      expect(view.xy(1, altitude)?.[0]).toBeGreaterThan(width / 2);
    }
  }
});

it('draws the rooftop once for a fixed camera and releases the native sky on exit', () => {
  const { observer, sky, root, find, brush } = setup();
  observer.show(null);
  observer.show(jerusalem);
  expect(sky.setInsets).toHaveBeenCalledWith(6, 0);
  expect(root.classList.contains('at-observer')).toBe(true);
  expect(find('.observer-location').textContent).toContain('Jerusalem · 13 March 4 BCE');
  expect(find('.observer-marker').textContent).toContain('Moon · 30°');
  expect(find('.observer-status').textContent).toBe('Eclipse · Partial');
  expect(find('.observer-follow').hidden).toBe(true);
  expect(find('.observer-skyline').hidden).toBe(false);
  expect(brush.lineTo).toHaveBeenCalled();
  observer.show({ ...jerusalem, time: '01:16' });
  expect(find('.observer-location').textContent).toContain('01:16 local');
  expect(brush.clearRect).toHaveBeenCalledTimes(1);
  observer.show(babylon);
  expect(brush.clearRect).toHaveBeenCalledTimes(2);
  expect(find('.observer-marker').classList.contains('label-left')).toBe(true);
  expect(sky.setMoment).toHaveBeenLastCalledWith(babylon.moment);
  expect(sky.setMarks).toHaveBeenLastCalledWith([star], babylon.guide);
  observer.show({ ...babylon, overlay: false, marks: [], guide: [] });
  expect(find('.observer-marker').hidden).toBe(true);
  expect(find('.observer-status').textContent).toContain('overlay off');
  expect(sky.setMarks).toHaveBeenLastCalledWith([], []);
  observer.show(null);
  expect(sky.setMarks).toHaveBeenLastCalledWith([]);
  expect(root.classList.contains('at-observer')).toBe(false);
  observer.dispose();
  expect(root.querySelector('.observer-controls')).toBeNull();
  expect(sky.container.childElementCount).toBe(0);
});

it('magnifies a moving Moon, lets the observer pan away and returns to the horizon', () => {
  vi.useFakeTimers();
  const { observer, store, find, sky } = setup();
  const look = store.get().look;
  observer.show(jerusalem);
  find('.observer-marker').click();
  vi.advanceTimersByTime(1300);
  expect(store.get().look.fov).toBeCloseTo(1.4);
  const later = { ...jerusalem, moon: { azimuth: 199, altitude: 15 } };
  expect(observer.aim(later, look)).toEqual({ ...later.moon, fov: 1.4 });
  observer.show(later);
  expect(find('.observer-marker').hidden).toBe(true);
  expect(find('.observer-direction').textContent).toContain('Magnified');
  sky.container.dispatchEvent(new Event('pointerdown'));
  expect(observer.aim(later, look)).toBe(look);
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  find('.observer-controls button').click();
  expect(store.get().look.fov).toBeGreaterThan(60);
  find('.observer-controls button:last-of-type').click();
  const setting = { ...later, moon: { azimuth: 220, altitude: -1 } };
  expect(observer.aim(setting, look).fov).toBeGreaterThan(60);
  observer.show(setting);
  expect(find('.observer-controls button:last-of-type').hasAttribute('disabled')).toBe(true);
  expect(find('.observer-skyline').hidden).toBe(true);
  observer.dispose();
});

it('allows tracking the star, Moon and planets, including when a planet sets', () => {
  const { observer, store, find, sky } = setup();
  observer.show(babylon);
  const select = find('.observer-follow') as HTMLSelectElement;
  const choose = (name: string) => {
    select.value = name;
    select.dispatchEvent(new Event('change'));
    return store.get().look;
  };
  expect(choose('Moon')).toEqual({ azimuth: 180, altitude: 30, fov: 32 });
  expect(choose('β Virginis').azimuth).toBe(star.azimuth);
  expect(choose('Mars').azimuth).toBeCloseTo(90);
  expect(find('.observer-direction').textContent).toContain('Following Mars');
  expect(choose('Venus').altitude).toBeGreaterThan(0);
  expect(find('.observer-direction').textContent).toContain('below horizon');
  expect(find('.observer-skyline').hidden).toBe(true);
  choose('');
  expect(find('.observer-direction').textContent).toContain('Facing');
  choose('Mars');
  sky.container.dispatchEvent(new Event('wheel'));
  expect(select.value).toBe('');
  expect(observerTarget(babylon, 'unavailable')).toBeNull();
  observer.dispose();
});

it('restores a Babylon tracking choice and releases it on manual camera input', () => {
  const { observer, store, find, sky } = setup();
  store.set((s) => ({ ...s, investigation: initialInvestigation('jerusalem') }));
  const menu = find('.observer-follow') as HTMLSelectElement;
  observer.show(babylon, 'Mars');
  expect(menu.value).toBe('Mars');
  expect(observer.aim(babylon, store.get().look).azimuth).toBeCloseTo(90);
  menu.value = star.name;
  menu.dispatchEvent(new Event('change'));
  expect(store.get().investigation?.follow).toBe(star.name);
  observer.show(null);
  observer.show(babylon, store.get().investigation?.follow);
  expect(menu.value).toBe(star.name);
  sky.container.dispatchEvent(new Event('pointerdown'));
  expect(store.get().investigation?.follow).toBeUndefined();
  expect(menu.value).toBe('');
  observer.dispose();
});

it('sets the same native look using the keyboard, and hides a marker out of view', () => {
  const { observer, store, find } = setup();
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  observer.show(jerusalem);
  const field = find('.observer-foreground');
  const press = (key: string) => field.dispatchEvent(new KeyboardEvent('keydown', { key }));
  const { look } = store.get();
  press('ArrowRight');
  expect(store.get().look.azimuth).toBeGreaterThan(look.azimuth);
  press('+');
  expect(store.get().look.fov).toBeLessThan(look.fov);
  press('-');
  press('Tab');
  expect(store.get().look.fov).toBeCloseTo(look.fov);
  press('Home');
  expect(store.get().look.azimuth).toBeCloseTo(look.azimuth);
  observer.show({ ...jerusalem, moon: { azimuth: 260, altitude: 8 } });
  expect(find('.observer-marker').hidden).toBe(true);
  observer.dispose();
});

it('restores marks when the native scene becomes available after a deep link', async () => {
  const { observer, sky } = setup();
  Object.defineProperty(sky.container, 'clientWidth', { value: 0 });
  observer.show(babylon);
  expect(sky.setMarks).not.toHaveBeenCalled();
  Object.defineProperty(sky.container, 'clientWidth', { value: 380 });
  sky.container.dataset['look'] = '180,30,48';
  await vi.waitFor(() => {
    expect(sky.setMarks).toHaveBeenCalledWith([star], babylon.guide);
  });
  observer.dispose();
});

it('fits the phone view and preserves a tracked star while the planet catalogue loads', () => {
  vi.stubGlobal('innerWidth', 390);
  vi.stubGlobal('innerHeight', 844);
  const { observer, store, find, sky } = setup();
  Object.defineProperties(sky.container, { clientWidth: { value: 390 } });
  expect(store.get().look.fov).toBeLessThan(65);
  observer.show({ ...babylon, moment: { ...babylon.moment, planets: [] } });
  const menu = find('.observer-follow') as HTMLSelectElement;
  menu.value = star.name;
  menu.dispatchEvent(new Event('change'));
  observer.show(babylon);
  expect(menu.value).toBe(star.name);
  expect(menu.options.length).toBeGreaterThan(3);
  observer.dispose();
});

it('brings the rooftop into view when a high Moon and horizon cannot both fit on a phone', () => {
  vi.stubGlobal('innerHeight', 390);
  vi.stubGlobal('innerWidth', 780);
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  const high = { ...babylon, moon: { ...moon, altitude: 72 } };
  const { observer, find, store, sky } = setup();
  Object.defineProperties(sky.container, { clientWidth: { value: 780 } });
  const look = horizonLook(high);
  const bounds = { width: 780, height: 390, top: 90, bottom: 175 };
  const entry = observerProjection(bounds, look);
  expect(entry.xy(look.azimuth, high.moon.altitude)?.[1]).toBeGreaterThan(bounds.top);
  const horizon = fromGround(high.moon, bounds, 'horizon');
  const view = observerProjection(bounds, horizon);
  expect(view.xy(look.azimuth, 0)?.[1]).toBeLessThan(bounds.height - bounds.bottom);
  store.set((s) => ({ ...s, look: { ...look, altitude: 65 } }));
  observer.show(high);
  expect(find('.observer-legend').hidden).toBe(true);
  find('.observer-controls button').click();
  observer.show(high);
  expect(find('.observer-legend').hidden).toBe(false);
  observer.dispose();
});
