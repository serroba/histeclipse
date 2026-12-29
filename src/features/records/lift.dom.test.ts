// @vitest-environment happy-dom
import { PerspectiveCamera } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import catalogue from '../../../public/data/sky.json' with { type: 'json' };
import type { Globe } from '../../globe/globe';
import type { SkyMoment } from '../../sky/skyScene';
import type { PairPan } from '../../state/investigation';
import type { SkyLook } from '../../state/viewState';
import { julianDayNumber } from '../../time/julianDay';
import type { PartContext } from '../part';
import { createLift } from './lift';
import type { StudyFrame } from './studyCase';

vi.mock('../../sky/skyScene', () => ({
  createSkyScene: (field: HTMLElement) => {
    field.dataset['scene'] = 'created';
    return {
      setVisible: (show: boolean) => {
        field.hidden = !show;
      },
      setLook: (look: SkyLook) => {
        field.dataset['look'] = JSON.stringify(look);
      },
      setMoment: vi.fn(),
      setMarks: (marks: unknown, guide: unknown) => {
        field.dataset['marks'] = JSON.stringify([marks, guide]);
      },
      onLookChange: (fn: (look: SkyLook) => void) => {
        field.addEventListener('turn', (e) => {
          fn((e as CustomEvent<SkyLook>).detail);
        });
      },
      onTap: (fn: () => void) => {
        field.addEventListener('tap', fn);
      },
    };
  },
}));

function find(selector: string) {
  const node = document.querySelector<HTMLElement>(selector);
  if (!node) throw new Error(selector);
  return node;
}
function frame(year: number, azimuth: number): StudyFrame {
  const moon = { azimuth, altitude: 40 };
  return {
    city: 'Babylon',
    year,
    date: String(year) + ' BCE',
    time: '19:00',
    question: 'How close?',
    moon,
    marks: [{ name: 'Moon', ...moon }],
    guide: [moon],
    phase: 'Near',
    detail: '1°',
    moment: {} as SkyMoment,
    ut: julianDayNumber(2451545),
    place: { latitude: 0, longitude: -90 },
    preview: { ...moon, fov: 32 },
  };
}
const pair = [frame(568, 90), frame(588, 200)];

function setup() {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const camera = new PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.z = 3;
  camera.updateMatrixWorld();
  const container = document.createElement('div');
  Object.defineProperties(container, { clientWidth: { value: 800 }, clientHeight: { value: 800 } });
  let draw: () => void = vi.fn();
  const setHorizon = vi.fn();
  const host = {
    camera,
    container,
    setHorizon,
    requestRender: () => {
      draw();
    },
    afterRender: (render: () => void) => {
      draw = render;
    },
  };
  const addLayer = vi.fn((make: (target: typeof host) => unknown) => make(host));
  const setCamera = vi.fn();
  const change = vi.fn();
  const options = {
    root: document.body,
    turned: vi.fn<(pan: PairPan | undefined) => void>(),
    globe: { addLayer, setCamera } as unknown as Globe,
    context: {
      base: '/',
      fetchJson: () => Promise.resolve(Response.json(catalogue)),
    } as unknown as PartContext,
    change,
  };
  function turnAway() {
    camera.position.z = -3;
    camera.updateMatrixWorld();
    draw();
  }
  return {
    options,
    change,
    setCamera,
    setHorizon,
    turnAway,
    addLayer,
    camera,
    draw: () => {
      draw();
    },
  };
}
afterEach(() => {
  document.body.replaceChildren();
  document.body.className = '';
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('pulls from the visible site to the two nights, then returns to the planet or the observer', async () => {
  const { options, change, setCamera, setHorizon, turnAway } = setup();
  const lift = await createLift(options);
  lift.show('observer', pair, 568);
  expect(find('.lift-world').hidden).toBe(true);
  lift.show('earth', pair, 568);
  const pin = find('.lift-pin');
  expect(pin.hidden).toBe(false);
  expect(pin.style.top).toBe('400px');
  expect(document.querySelector('[data-scene]')).toBeNull();
  pin.click();
  expect(change).toHaveBeenLastCalledWith('compare');
  expect(setCamera).toHaveBeenCalledWith({ target: pair[0]?.place, distance: 3.35 }, 'instant');
  expect(setHorizon).toHaveBeenLastCalledWith(1);
  lift.show('compare', pair, 568);
  expect(document.body.classList.contains('is-lifted')).toBe(true);
  expect(find('.lift-comparison h2').textContent).toBe('How close?');
  expect(find('.lift-threads path').getAttribute('d')).toContain('C');
  expect(find('.lift-date[aria-pressed=true]').textContent).toBe('568 BCE');
  find('[data-year="588"] .lift-date').click();
  expect(change).toHaveBeenLastCalledWith('compare', 588);
  find('[data-year="588"] .lift-visit').click();
  expect(change).toHaveBeenLastCalledWith('observer', 588);
  find('.lift-field').dispatchEvent(new Event('tap'));
  expect(change).toHaveBeenLastCalledWith('observer', 568);
  find('.lift-planet').click();
  expect(change).toHaveBeenLastCalledWith('earth');
  lift.show('earth', pair, 588);
  turnAway();
  expect(pin.hidden).toBe(true);
  lift.show('compare', pair, 588);
  expect(pin.hidden).toBe(false);
  expect(find('.lift-threads path:last-child').getAttribute('d')).toBe('');
  pin.click();
  expect(change).toHaveBeenLastCalledWith('observer');
  expect(setHorizon).toHaveBeenLastCalledWith(0);
  lift.dispose();
});

it('keeps both cameras offset from their own Moon while time advances, and clears the tablet guide', async () => {
  const { options, change } = setup();
  const lift = await createLift(options);
  lift.show('compare', pair, 568);
  const a = find('.lift-field');
  const b = find('[data-year="588"] .lift-field');
  const key = (key: string) =>
    b.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
  expect(b.dataset['marks']).toContain('Moon');
  a.dispatchEvent(new CustomEvent('turn', { detail: { azimuth: 80, altitude: 45, fov: 16 } }));
  expect(b.dataset['look']).toBe('{"azimuth":190,"altitude":45,"fov":16}');
  const pan = options.turned.mock.lastCall?.[0];
  expect(pan).toEqual({ azimuth: -10, altitude: 5, fov: 16 });
  lift.show('compare', [frame(568, 100), { ...frame(588, 210), marks: [], guide: [] }], 588, pan);
  expect(a.dataset['look']).toBe('{"azimuth":90,"altitude":45,"fov":16}');
  expect(b.dataset['marks']).toBe('[[],[]]');
  expect(key('Tab')).toBe(true);
  expect(key('ArrowRight')).toBe(false);
  key('ArrowRight');
  key('ArrowUp');
  expect(a.dataset['look']).toBe('{"azimuth":94,"altitude":47,"fov":16}');
  key('-');
  expect(a.dataset['look']).toContain('"fov":24');
  key('+');
  key('Enter');
  expect(change).toHaveBeenLastCalledWith('observer', 588);
  key('Home');
  expect(options.turned).toHaveBeenLastCalledWith(undefined);
  expect(b.dataset['look']).toBe('{"azimuth":210,"altitude":40,"fov":32}');
  key('ArrowLeft');
  find('.lift-recentre').click();
  expect(find('.lift-recentre').hidden).toBe(true);
  expect(a.dataset['look']).toBe('{"azimuth":100,"altitude":40,"fov":32}');
  lift.dispose();
});

it('shares the horizon with the timeline, releases it for other views, and reuses its layer', async () => {
  const { options, addLayer, setHorizon } = setup();
  const lift = await createLift(options);
  lift.show('days', pair, 568);
  expect(lift.content.hidden).toBe(false);
  expect(document.querySelector('[data-scene]')).toBeNull();
  lift.show('compare', pair, 568);
  expect(lift.content.hidden).toBe(true);
  expect(find('.lift-pair').hidden).toBe(false);
  lift.show('days', pair, 568);
  expect(find('.lift-field').hidden).toBe(true);
  expect(find('.lift-threads path').getAttribute('d')).toBe('');
  lift.show('evidence', pair, 568);
  expect(find('.lift-world').hidden).toBe(true);
  expect(document.body.classList.contains('is-lifted')).toBe(false);
  expect(setHorizon).toHaveBeenLastCalledWith(0);
  lift.dispose();
  expect(document.querySelector('.lift-world')).toBeNull();
  const next = await createLift(options);
  next.show('earth', pair, 568);
  expect(addLayer).toHaveBeenCalledOnce();
  next.show(null, [], 0);
  next.dispose();
});

it('cancels a rising horizon when navigation changes halfway through the flight', async () => {
  const { options, setCamera, setHorizon, change, camera, draw } = setup();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  let tick: FrameRequestCallback = vi.fn();
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => {
    tick = frame;
    return 42;
  });
  const cancel = vi.fn();
  vi.stubGlobal('cancelAnimationFrame', cancel);
  vi.spyOn(performance, 'now').mockReturnValue(0);
  const lift = await createLift(options);
  lift.show('earth', pair, 0);
  camera.rotateY(Math.PI / 3);
  camera.updateMatrixWorld();
  draw();
  expect(find('.lift-pin').hidden).toBe(true);
  lift.show('compare', pair, 568);
  tick(625);
  expect(setCamera).toHaveBeenCalledWith({ target: pair[0]?.place, distance: 3.35 }, 'glide');
  expect(setHorizon).toHaveBeenLastCalledWith(0.5);
  lift.show(null, [], 0);
  expect(cancel).toHaveBeenLastCalledWith(42);
  expect(setHorizon).toHaveBeenLastCalledWith(0);
  expect(find('.lift-world').hidden).toBe(true);
  const hidden = find('.lift-field');
  expect(hidden.hidden).toBe(true);
  // A final turn or tap in flight must not shift or reopen the next comparison.
  hidden.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
  hidden.dispatchEvent(new Event('tap'));
  expect(find('.lift-recentre').hidden).toBe(true);
  expect(change).not.toHaveBeenCalled();
  lift.dispose();
});
