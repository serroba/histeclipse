// @vitest-environment happy-dom
import { PerspectiveCamera, Vector3 } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { TODAY } from '../../astro/expansion';
import { IDENTITY } from '../../astro/matrix';
import type { Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';
import { sceneFromKm } from '../../globe/spaceFrame';
import { defaultViewState, type ViewState } from '../../state/viewState';
import { neighbourSky } from './neighbourSky';
import { SURVEY, type SpaceContext } from './outerLayer';
import { outerSpace } from './outerSpace';
import { surveySky } from './surveySky';

vi.mock('./neighbourSky', () => ({ neighbourSky: vi.fn() }));
vi.mock('./surveySky', () => ({ surveySky: vi.fn() }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

function setup() {
  vi.stubGlobal('devicePixelRatio', 3);
  const container = document.createElement('div');
  const globe = document.createElement('canvas');
  container.append(globe);
  document.body.append(container);
  const box = new DOMRect(21, 48, 640, 360);
  vi.spyOn(container, 'getBoundingClientRect').mockReturnValue(box);
  Object.defineProperties(container, {
    clientWidth: { configurable: true, get: () => box.width },
    clientHeight: { get: () => box.height },
  });
  const camera = new PerspectiveCamera(45, box.width / box.height);
  const requestRender = vi.fn();
  const spaceToScene = vi.fn<LayerHost['spaceToScene']>().mockReturnValue(sceneFromKm);
  const host = { container, camera, spaceToScene, requestRender } as unknown as LayerHost;
  const setCamera = vi.fn();
  const change = vi.fn<(update: (state: ViewState) => ViewState) => void>();
  const context = {
    camera: { setCamera },
    change,
    fetchJson: vi.fn(),
    zoomRail: { setWayIn: vi.fn() },
  } as unknown as SpaceContext;
  const sky = { draw: vi.fn(), hit: vi.fn().mockReturnValue(false) };
  const viewer = {
    draw: vi.fn(),
    hit: vi.fn(),
    render: vi.fn(),
    snapshot: vi.fn(() => ({ cosmos: 'desi', ageGyr: null, cosmicScale: 'physical' as const })),
    dispose: vi.fn(),
  };
  const strip = { update: vi.fn().mockReturnValue(viewer), hide: vi.fn(), hit: vi.fn() };
  vi.mocked(neighbourSky).mockReturnValue(sky);
  vi.mocked(surveySky).mockReturnValue(strip);
  const select = vi.fn();
  const layer = outerSpace(host, context, { select, compare: vi.fn() });
  const canvas = container.querySelector<HTMLCanvasElement>('.outside-sky canvas');
  if (!canvas) throw new Error('Missing galaxy overlay');
  const pen = { setTransform: vi.fn(), clearRect: vi.fn() };
  const getContext = vi
    .spyOn(canvas, 'getContext')
    .mockReturnValue(pen as unknown as CanvasRenderingContext2D);
  function draw(key: string | null = null, distance = SURVEY / 2, closeUp = false) {
    camera.position.z = distance;
    camera.updateMatrixWorld();
    layer.draw(distance, key, IDENTITY, TODAY, false, closeUp);
  }
  function tap(target: HTMLElement = globe, movement = 0) {
    const event = { bubbles: true, clientX: box.left + 70, clientY: box.top + 125 };
    target.dispatchEvent(new PointerEvent('pointerdown', event));
    target.dispatchEvent(new MouseEvent('click', { ...event, clientX: event.clientX + movement }));
  }
  return {
    box,
    container,
    camera,
    spaceToScene,
    requestRender,
    setCamera,
    change,
    sky,
    strip,
    viewer,
    select,
    layer,
    canvas,
    pen,
    getContext,
    draw,
    tap,
  };
}

it('paints the shared view once per change in camera, dimensions or selection', () => {
  const { spaceToScene, draw, container, pen, canvas, box, sky, strip, viewer, requestRender } =
    setup();
  spaceToScene.mockReturnValueOnce(null);
  draw();
  expect(container.dataset['extragalactic']).toBeUndefined();
  expect(sky.draw).not.toHaveBeenCalled();
  draw();
  expect(container.dataset['extragalactic']).toBe('true');
  expect(canvas.width).toBe(2 * box.width);
  expect(canvas.height).toBe(2 * box.height);
  expect(pen.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
  expect(pen.clearRect).toHaveBeenCalledWith(0, 0, box.width, box.height);
  expect(strip.update).not.toHaveBeenCalled();
  draw();
  expect(sky.draw).toHaveBeenCalledOnce();
  box.width = 500;
  draw();
  expect(canvas.width).toBe(1000);
  box.height = 400;
  draw();
  expect(canvas.height).toBe(800);
  draw(null, SURVEY / 3);
  expect(sky.draw).toHaveBeenCalledTimes(4);
  draw('galaxy-m31', SURVEY / 3);
  expect(sky.draw).toHaveBeenCalledTimes(5);
  expect(requestRender).toHaveBeenCalled();
  strip.update.mockReturnValueOnce(undefined);
  draw('desi', SURVEY * 2);
  expect(strip.update).toHaveBeenCalledWith('desi');
  expect(viewer.draw).not.toHaveBeenCalled();
  const invalidate = vi.mocked(surveySky).mock.calls[0]?.[3];
  invalidate?.();
  draw('desi', SURVEY * 2);
  expect(viewer.draw).toHaveBeenCalledWith(
    pen,
    expect.objectContaining({ width: 500, height: 400 }),
    false,
  );
  expect(sky.draw).toHaveBeenLastCalledWith(
    pen,
    viewer.draw.mock.calls[0]?.[1],
    SURVEY * 2,
    'desi',
    // Nothing in space for it: its marker shows whole.
    0,
  );
});

it('lays the names out again when the distance beside the knob moves, the camera at rest (#2451)', () => {
  const { draw, sky, container, pen } = setup();
  const reading = document.createElement('span');
  reading.className = 'zoom-reading';
  document.body.append(reading);
  const at = vi.spyOn(reading, 'getBoundingClientRect');
  const expectTaken = (taken: readonly object[]) => {
    const view: unknown = expect.objectContaining({ taken });
    expect(sky.draw).toHaveBeenLastCalledWith(pen, view, SURVEY / 2, null, 0);
  };
  at.mockReturnValue(new DOMRect(121, 148, 136, 34));
  draw();
  // In the globe's own px, not the page's.
  expect(container.contains(reading)).toBe(false);
  expectTaken([{ x: 100, y: 100, w: 136, h: 34 }]);
  draw();
  expect(sky.draw).toHaveBeenCalledOnce();
  at.mockReturnValue(new DOMRect(221, 148, 136, 34));
  draw();
  expect(sky.draw).toHaveBeenCalledTimes(2);
  expectTaken([{ x: 200, y: 100, w: 136, h: 34 }]);
  at.mockReturnValue(new DOMRect(0, 0, 0, 0));
  draw();
  expectTaken([]);
});

it('skips an unavailable context and repaints after hiding and returning', () => {
  const { draw, getContext, layer, container, sky, requestRender } = setup();
  getContext.mockReturnValueOnce(null);
  draw();
  expect(sky.draw).not.toHaveBeenCalled();
  layer.hide();
  layer.hide();
  expect(container.dataset['extragalactic']).toBeUndefined();
  expect(requestRender).toHaveBeenCalledOnce();
  draw();
  expect(sky.draw).toHaveBeenCalledOnce();
});

it('routes taps in canvas coordinates, prioritises nearby galaxies and leaves drags alone', () => {
  const { draw, tap, sky, strip, container, layer } = setup();
  tap();
  draw();
  tap(container);
  tap(undefined, 6);
  expect(sky.hit).not.toHaveBeenCalled();
  tap();
  expect(sky.hit).toHaveBeenCalledWith(70, 125);
  expect(strip.hit).not.toHaveBeenCalled();
  draw('desi', SURVEY * 2);
  sky.hit.mockReturnValueOnce(true);
  tap();
  expect(strip.hit).not.toHaveBeenCalled();
  tap();
  expect(strip.hit).toHaveBeenCalledWith(70, 125);
  layer.hide();
  tap();
  expect(sky.hit).toHaveBeenCalledTimes(3);
  draw('desi', SURVEY * 2);
  layer.dispose();
  expect(container.querySelector('.outside-sky')).toBeNull();
  expect(container.dataset['extragalactic']).toBeUndefined();
  tap();
  expect(sky.hit).toHaveBeenCalledTimes(3);
  expect(strip.hit).toHaveBeenCalledOnce();
});

it('shows no galaxy near ours in front of a black hole whose model hides them', () => {
  const { draw, sky, container } = setup();
  const seen = () => {
    const [, view] = sky.draw.mock.lastCall as [unknown, Projection];
    return view.project(new Vector3(0, 0, 0));
  };
  draw();
  expect(seen()).not.toBeNull();
  container.toggleAttribute('data-modelled', true);
  draw(null, SURVEY / 3);
  expect(seen()).toBeNull();
  container.toggleAttribute('data-modelled', false);
  draw();
  expect(seen()).not.toBeNull();
});

it('selects, focuses and clears a nearby galaxy inline, with a way back to the Milky Way', () => {
  const { container, select, setCamera, draw, change } = setup();
  draw();
  const nearby = container.querySelector<HTMLDetailsElement>('.sky-nearby');
  const choices = container.querySelector<HTMLSelectElement>('[aria-label="Find a nearby galaxy"]');
  if (!nearby || !choices) throw new Error('Missing nearby galaxy controls');
  const click = (text: string) => {
    const button = [...nearby.querySelectorAll('button')].find((item) => item.textContent === text);
    if (!button) throw new Error('Missing ' + text);
    button.click();
  };
  choices.value = 'm31';
  choices.dispatchEvent(new Event('change'));
  expect(select).toHaveBeenLastCalledWith('galaxy-m31');
  expect(setCamera).toHaveBeenCalledOnce();
  draw('galaxy-m31');
  expect(nearby.open).toBe(true);
  expect(nearby.querySelector('summary')?.textContent).toContain('Andromeda');
  expect(nearby.querySelector('.neighbour-card')).not.toBeNull();
  expect(container.querySelector('dialog')).toBeNull();
  Object.defineProperty(container, 'clientWidth', { configurable: true, value: 1024 });
  click('Zoom to galaxy');
  expect(setCamera).toHaveBeenCalledTimes(2);
  // Gone to, the camera turns round it (#2036): selected, and orbited from beyond it.
  const gone = change.mock.lastCall?.[0](defaultViewState(new Date('2026-06-01T12:00:00Z')));
  expect(gone).toMatchObject({
    close: { kind: 'galaxy', id: 'm31' },
    cosmos: 'galaxy-m31',
    focus: 'earth',
    camera: setCamera.mock.lastCall?.[0] as unknown,
  });
  click('Clear selection');
  expect(select).toHaveBeenLastCalledWith(null);
  draw();
  expect(nearby.open).toBe(false);
  expect(choices.value).toBe('');
  expect(nearby.querySelector('.neighbour-card')).toBeNull();
  draw('galaxy-m33');
  expect(choices.value).toBe('m33');
  choices.value = '';
  choices.dispatchEvent(new Event('change'));
  expect(select).toHaveBeenLastCalledWith(null);
  expect(setCamera).toHaveBeenCalledTimes(2);
  select.mockClear();
  const back = vi.mocked(neighbourSky).mock.calls[0]?.[2];
  back?.();
  expect(select).toHaveBeenCalledWith(null);
  expect(setCamera).toHaveBeenCalledTimes(3);
});

it('leads from NGC 7320 on to the Quintet behind it, and back (#2038)', () => {
  const { container, draw, change } = setup();
  const press = (name: string) => {
    const buttons = [...container.querySelectorAll('button')];
    buttons.find((button) => button.textContent === name)?.click();
    return change.mock.lastCall?.[0](defaultViewState(new Date('2026-06-01T12:00:00Z'))).close;
  };
  draw('galaxy-ngc7320');
  expect(press('Go on to the other four')).toEqual({ kind: 'famous', id: 'stephans-quintet' });
  draw('famous-stephans-quintet');
  expect(press('Go to NGC 7320')).toEqual({ kind: 'galaxy', id: 'ngc7320' });
});

it('shows in a nearby galaxy’s card how each part is known while the camera turns round it (#2037)', () => {
  const { container, draw } = setup();
  const chips = () => container.querySelector<HTMLElement>('.sky-nearby .grade-chips');
  draw('galaxy-m51');
  expect(chips()?.hidden).toBe(true);
  draw('galaxy-m51', SURVEY / 2, true);
  expect(chips()?.hidden).toBe(false);
  expect(chips()?.getAttribute('aria-label')).toBe('How each part of Whirlpool (M51) is known');
  draw('galaxy-m51');
  expect(chips()?.hidden).toBe(true);
  // The Clouds have no close-up, so no chips.
  draw('galaxy-lmc', SURVEY / 2, true);
  expect(container.querySelector('.sky-nearby .neighbour-card')).not.toBeNull();
  expect(chips()).toBeNull();
});

it('offers the way in to M87’s black hole in its card, once the camera turns round it', () => {
  const { container, draw } = setup();
  const way = () => container.querySelector<HTMLElement>('.sky-nearby .heart-entrance');
  draw('galaxy-m87');
  expect(way()?.hidden).toBe(true);
  draw('galaxy-m87', SURVEY / 2, true);
  expect(way()?.hidden).toBe(false);
  expect(way()?.textContent).toBe('Zoom in to its black hole');
  // The whole galaxy is in view: its card, and no story yet.
  expect(container.querySelector<HTMLElement>('.heart-story')?.hidden).toBe(true);
  draw('galaxy-m51', SURVEY / 2, true);
  expect(way()).toBeNull();
  draw();
  expect(way()).toBeNull();
});

it('scrolls to the new selection and tolerates a temporarily detached inspector', () => {
  const { container, draw } = setup();
  const controls = container.querySelector('.sky-nearby');
  const inspector = controls?.parentElement;
  const notes = inspector?.parentElement;
  if (!controls || !inspector || !notes) throw new Error('Missing galaxy inspector');
  notes.scrollTop = 80;
  draw('galaxy-m31');
  expect(notes.scrollTop).toBe(0);
  inspector.remove();
  draw('galaxy-m33');
  expect(controls.querySelector('summary')?.textContent).toContain('Triangulum');
});

it('flies to a tapped galaxy at both nearby and survey scales', () => {
  const { setCamera, draw, select, change } = setup();
  const choose = vi.mocked(neighbourSky).mock.calls[0]?.[1];
  draw();
  choose?.('galaxy-m87');
  expect(setCamera).toHaveBeenCalledOnce();
  draw('desi', SURVEY * 2);
  choose?.('galaxy-m87');
  expect(setCamera).toHaveBeenCalledTimes(2);
  for (const [update] of change.mock.calls)
    expect(update(defaultViewState(new Date()))).toMatchObject({
      cosmos: 'galaxy-m87',
      close: { kind: 'galaxy', id: 'm87' },
      camera: setCamera.mock.calls[0]?.[0] as unknown,
    });
  choose?.('galaxy-lmc');
  expect(select).toHaveBeenLastCalledWith('galaxy-lmc');
  expect(setCamera).toHaveBeenCalledTimes(3);
});

it('goes to what is picked as the reader zooms in, until the camera turns round it', () => {
  const { container, change, setCamera, draw, layer } = setup();
  const canvas = container.querySelector('canvas');
  const zoomIn = () =>
    canvas?.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true }));
  const start = defaultViewState(new Date('2026-06-01T12:00:00Z'));
  draw('famous-ton-618', 3e19);
  zoomIn();
  expect(change).toHaveBeenCalledExactlyOnceWith(expect.any(Function), 'step');
  expect(change.mock.lastCall?.[0](start)).toMatchObject({
    cosmos: 'famous-ton-618',
    close: { kind: 'famous', id: 'ton-618' },
  });
  expect(setCamera).toHaveBeenCalledOnce();
  // Round it already, in a universe the clock has turned back, or once the view is another.
  draw('famous-ton-618', 3e19, true);
  zoomIn();
  layer.draw(3e19, 'famous-ton-618', IDENTITY, TODAY / 2, false);
  zoomIn();
  draw('famous-ton-618', 3e19);
  layer.hide();
  zoomIn();
  expect(change).toHaveBeenCalledOnce();
});

it('frames a tapped survey galaxy and keeps its identifier in the link', () => {
  const { draw, setCamera, change } = setup();
  draw('desi', SURVEY * 2);
  const fly = vi.mocked(surveySky).mock.calls[0]?.[4];
  fly?.({ ra: 219, dec: 2.8, distanceMly: 5000, standOff: 1500 });
  const state = { ...defaultViewState(new Date()), cosmos: 'desi-0-1-39627854840859337' };
  const next = change.mock.lastCall?.[0](state);
  expect(next?.cosmos).toBe(state.cosmos);
  expect(next?.camera.distance).toBeGreaterThan(SURVEY);
  expect(setCamera).toHaveBeenCalledWith(next?.camera);
});

it('keeps the selected marker available through clock changes and hides the early glow on return', () => {
  const { layer, draw, container, sky, select } = setup();
  const key = 'famous-stephans-quintet';
  draw(key);
  expect(container.querySelector('.famous-pin[aria-pressed="true"]')).not.toBeNull();
  layer.draw(SURVEY * 2, key, IDENTITY, 8, true);
  expect(sky.draw).toHaveBeenCalledTimes(2);
  const glow = container.querySelector<HTMLElement>('.before-light');
  layer.before('nuclei');
  layer.before('nuclei');
  expect(glow?.hidden).toBe(false);
  layer.before(null);
  expect(glow?.hidden).toBe(true);
  vi.mocked(neighbourSky).mock.calls[0]?.[1](null);
  expect(select).toHaveBeenCalledWith(null);
});

it('starts the neutron-star journey from NGC 4993 and leaves the survey asleep during the flight', () => {
  const { draw, container, change, sky, strip, layer, tap } = setup();
  draw('galaxy-ngc4993');
  const follow = [...container.querySelectorAll('button')].find(
    (item) => item.textContent === 'Follow the gravitational wave to Earth',
  );
  follow?.click();
  const start = change.mock.calls.at(-1)?.[0];
  expect(start?.(defaultViewState(new Date('2017-08-17')))).toMatchObject({
    wave: 'gw170817',
    waveChapter: 'journey',
  });
  layer.draw(SURVEY * 2, null, IDENTITY, TODAY, false, false, true);
  tap();
  expect(sky.hit).not.toHaveBeenCalled();
  expect(strip.update).not.toHaveBeenCalled();
  layer.dispose();
});
