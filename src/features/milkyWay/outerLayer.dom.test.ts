// @vitest-environment happy-dom
import { PerspectiveCamera } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { TODAY } from '../../astro/expansion';
import { rotationZ } from '../../astro/matrix';
import type { LayerHost } from '../../globe/layerHost';
import { defaultViewState, type ViewState } from '../../state/viewState';
import { closeNearest, famousCloseTarget } from './closeTargets';
import { famousByKey, famousTarget } from './famousObjects';
import { cameraAlong, closeCamera, targetCamera, targetKm } from './galaxyViews';
import { lightCamera } from './light/lightCamera';
import { outerLayer, SURVEY, type SpaceContext } from './outerLayer';
import type { outerSpace } from './outerSpace';

const create = vi.hoisted(() => vi.fn<typeof outerSpace>());
vi.mock('./outerSpace', () => ({ outerSpace: create }));

const turned = rotationZ(Math.PI / 4);
const start = defaultViewState(new Date('2026-06-01T12:00:00Z'));
const local = 1.6e16;
const web = 3.3e19;

/** What the scene is asked to draw today, for a view from `distance`. */
const drawn = (distance: number, key: string | null, closeUp = false) =>
  [distance, key, turned, TODAY, false, closeUp, false, 'physical'] as const;

function setup(focus: 'earth' | 'sun' = 'earth', base: ViewState = start) {
  const scene = { draw: vi.fn(), before: vi.fn(), hide: vi.fn(), dispose: vi.fn() };
  create.mockReset().mockReturnValue(scene);
  const camera = new PerspectiveCamera();
  const requestRender = vi.fn();
  const holdPoint = vi.fn();
  const hooks: (() => void)[] = [];
  const host = {
    camera,
    focus: () => focus,
    container: { clientWidth: 1200 },
    requestRender,
    afterRender: (hook: () => void) => hooks.push(hook),
    // Space as the scene has it: here a kilometre to a unit, the axes as they are.
    spaceToScene: () => (km: readonly [number, number, number]) => km,
    holdPoint,
  } as unknown as LayerHost<'holdPoint'>;
  const notify = vi.fn();
  const setCamera = vi.fn();
  const changes: ViewState[] = [];
  const context = {
    notify,
    camera: { setCamera },
    change: (change: (state: ViewState) => ViewState) =>
      changes.push(change({ ...base, ageGyr: 1, cosmicScale: 'comoving' })),
  } as unknown as SpaceContext;
  const layer = outerLayer(context, vi.fn())(host);
  function update(cosmos: string | null = null, distance = 3, available = true) {
    const state = { ...start, cosmos, camera: { ...start.camera, distance } };
    layer.update({ state, available, turned });
  }
  function frame(distance: number) {
    camera.position.set(distance, 0, 0);
    for (const hook of hooks) hook();
  }
  return { layer, update, frame, scene, requestRender, changes, setCamera, notify, holdPoint };
}

it.each(['stephans-quintet', 'hubble-ultra-deep-field', 'sloan-great-wall', 'bootes-void'])(
  'centres a journey visit to %s from an existing wide view',
  async (id) => {
    const { update, setCamera, frame, scene } = setup();
    const key = 'famous-' + id;
    const item = famousByKey(key);
    if (!item) throw new Error('missing survey destination');
    update(null, web);
    update('visit-' + id, web);
    const target = targetCamera(1200, famousTarget(item), turned);
    expect(setCamera).toHaveBeenCalledExactlyOnceWith(target, 'instant');
    frame(target.distance);
    await vi.dynamicImportSettled();
    frame(target.distance);
    expect(scene.draw).toHaveBeenLastCalledWith(...drawn(target.distance, key));
  },
);

it.each([
  ['orbiting M51', 'm51', 1.98e14, 'close', 'heart'],
  ['deep in M87, by its black hole', 'm87', 5.95e7, 'heart', 'close'],
])('preserves the saved angle and distance on a deep link %s', (_, id, distance, held, other) => {
  const state = {
    ...start,
    close: { kind: 'galaxy', id } as const,
    cosmos: 'galaxy-' + id,
    camera: { ...start.camera, distance },
  };
  const { layer, setCamera, holdPoint } = setup('earth', state);
  layer.update({ state, turned, available: true });
  expect(setCamera).not.toHaveBeenCalled();
  expect(holdPoint).toHaveBeenCalledWith(
    held,
    expect.objectContaining({ isVector3: true }),
    expect.any(Number),
  );
  expect(holdPoint).not.toHaveBeenCalledWith(
    other,
    expect.objectContaining({ isVector3: true }),
    expect.any(Number),
  );
  layer.dispose?.();
});

it('loads once on crossing the Milky Way, then draws from the live camera even between updates', async () => {
  const { update, frame, scene, requestRender, layer } = setup();
  frame(web);
  update(null, web, false);
  frame(web);
  update(null, web);
  frame(5e14);
  await vi.dynamicImportSettled();
  expect(create).not.toHaveBeenCalled();
  frame(local);
  frame(local);
  await vi.dynamicImportSettled();
  expect(create).toHaveBeenCalledOnce();
  expect(requestRender).toHaveBeenCalledOnce();
  frame(local);
  expect(scene.draw).toHaveBeenCalledWith(...drawn(local, null));
  frame(3);
  expect(scene.hide).toHaveBeenCalledOnce();
  frame(web);
  expect(scene.draw).toHaveBeenLastCalledWith(...drawn(web, null));
  expect(create).toHaveBeenCalledOnce();
  layer.dispose?.();
  frame(local);
  expect(scene.dispose).toHaveBeenCalledOnce();
  expect(scene.draw).toHaveBeenCalledTimes(2);
});

it('glides once for a legacy survey link, holding the target until the return trip', async () => {
  const { update, frame, setCamera, changes, scene } = setup();
  const key = 'desi-4-2-39627826472157338';
  update(key, 3, false);
  expect(setCamera).not.toHaveBeenCalled();
  update(key);
  update(key, local);
  expect(setCamera).toHaveBeenCalledExactlyOnceWith(
    cameraAlong([0, 0.28, 1], 22_250_000_000, turned),
  );
  frame(3);
  frame(SURVEY);
  await vi.dynamicImportSettled();
  expect(changes).toEqual([]);
  frame(web);
  expect(scene.draw).toHaveBeenCalledWith(...drawn(web, key));
  frame(SURVEY);
  expect(scene.draw).toHaveBeenLastCalledWith(...drawn(SURVEY, null));
  expect(changes).toHaveLength(1);
  expect(changes[0]).toMatchObject({ cosmos: null, ageGyr: null, cosmicScale: 'physical' });
});

it('keeps the viewing angle for a nearby galaxy and shares a new selection', async () => {
  const { update, frame, setCamera, changes } = setup();
  update('galaxy-andromeda');
  expect(setCamera).toHaveBeenCalledExactlyOnceWith({ ...start.camera, distance: local });
  frame(3);
  expect(changes).toEqual([]);
  frame(local);
  await vi.dynamicImportSettled();
  const select = create.mock.calls[0]?.[2].select;
  if (!select) throw new Error('Missing selection handler');
  select('galaxy-triangulum');
  expect(changes[0]).toMatchObject({
    cosmos: 'galaxy-triangulum',
    ageGyr: null,
    cosmicScale: 'physical',
  });
  update('galaxy-triangulum', local);
  frame(local);
  frame(5e14);
  expect(changes[1]?.cosmos).toBeNull();
  expect(setCamera).toHaveBeenCalledOnce();
});

it('keeps a distant camera for what it already shows', async () => {
  const { update, frame, setCamera, changes } = setup();
  update('desi', web);
  frame(web);
  update('galaxy-andromeda', local);
  frame(local);
  await vi.dynamicImportSettled();
  expect(setCamera).not.toHaveBeenCalled();
  expect(changes).toEqual([]);
});

it('goes out beside the path of a light followed from a link, unless it is out there already', async () => {
  const { update, setCamera } = setup();
  const beside = lightCamera('cmb', turned);
  update('cmb', 3);
  await vi.dynamicImportSettled();
  expect(setCamera).toHaveBeenCalledExactlyOnceWith(beside);
  const wide = setup();
  wide.update('3c-273', beside.distance);
  await vi.dynamicImportSettled();
  expect(wide.setCamera).not.toHaveBeenCalled();
  // Picked in the view from nearer in, it is seen whole.
  wide.update('cmb', web);
  await vi.dynamicImportSettled();
  expect(wide.setCamera).toHaveBeenCalledExactlyOnceWith(beside);
});

it('reports a failed load once, then retries only when zooming out again', async () => {
  const { update, frame, notify, scene } = setup();
  create.mockImplementationOnce(() => {
    throw new Error('offline');
  });
  update();
  frame(local);
  await vi.dynamicImportSettled();
  frame(web);
  await vi.dynamicImportSettled();
  expect(notify).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('retry'));
  expect(create).toHaveBeenCalledOnce();
  frame(3);
  frame(local);
  await vi.dynamicImportSettled();
  frame(local);
  expect(create).toHaveBeenCalledTimes(2);
  expect(scene.draw).toHaveBeenCalledOnce();
});

it('does not mount a late import after disposal', async () => {
  const { layer, frame, update, requestRender, notify } = setup();
  update();
  frame(local);
  layer.dispose?.();
  await vi.dynamicImportSettled();
  expect(create).not.toHaveBeenCalled();
  expect(requestRender).not.toHaveBeenCalled();
  expect(notify).not.toHaveBeenCalled();
});

it('keeps Andromeda selected as the flight passes through the Milky Way', () => {
  const state = {
    ...start,
    cosmos: 'galaxy-m31',
    close: { kind: 'galaxy', id: 'm31' } as const,
    camera: { ...start.camera, distance: 2.64e14 },
  };
  const { layer, frame, changes } = setup('earth', state);
  layer.update({ state, turned, available: true });
  frame(9e15);
  frame(4e14);
  frame(3.8e15);
  expect(changes).toEqual([]);
  frame(web);
  expect(changes.at(-1)?.close).toBeNull();
});

it('clears a nearby selection when continuing out to the survey', async () => {
  const { update, frame, changes } = setup();
  update('galaxy-m31', local);
  frame(local);
  frame(web);
  await vi.dynamicImportSettled();
  expect(changes[0]?.cosmos).toBeNull();
});

it('keeps physical distance when selecting from a planetary orbit', async () => {
  const { layer, frame, changes, setCamera } = setup('sun');
  layer.update({ state: { ...start, focus: 'sun' }, turned, available: true });
  frame(local);
  await vi.dynamicImportSettled();
  const select = create.mock.calls[0]?.[2].select;
  if (!select) throw new Error('Missing selection');
  select('galaxy-m31');
  expect(changes[0]).toMatchObject({
    focus: 'earth',
    camera: { distance: local },
    cosmos: 'galaxy-m31',
  });
  expect(setCamera).toHaveBeenCalledWith(expect.objectContaining({ distance: local }), 'instant');
  layer.update({ state: { ...start, cosmos: 'desi' }, turned, available: true });
  await Promise.resolve();
  expect(setCamera).toHaveBeenCalledTimes(2);
});

it.each(['moon-from-earth', 'earth-from-moon'] as const)(
  'waits for %s to detach before gliding to the survey',
  async (view) => {
    const { layer, update, setCamera } = setup();
    layer.update({ state: { ...start, view }, turned, available: false });
    update('desi');
    expect(setCamera).not.toHaveBeenCalled();
    await Promise.resolve();
    expect(setCamera).toHaveBeenCalledExactlyOnceWith(
      cameraAlong([0, 0.28, 1], 22_250_000_000, turned),
    );
  },
);

it('goes out to a famous object from Earth, and keeps it selected anywhere beyond the Galaxy until back at Earth (#1938)', async () => {
  const { update, frame, setCamera, changes } = setup();
  update('famous-ton-618');
  expect(setCamera).not.toHaveBeenCalled();
  await Promise.resolve();
  const item = famousByKey('famous-ton-618');
  if (!item) throw new Error('missing TON 618');
  expect(setCamera).toHaveBeenCalledExactlyOnceWith(targetCamera(1200, famousTarget(item), turned));
  frame(local);
  frame(web);
  frame(1e20);
  await vi.dynamicImportSettled();
  expect(changes).toEqual([]);
  // Back home at Earth, as for a galaxy, the selection goes.
  frame(3);
  expect(changes[0]?.cosmos).toBeNull();
});

it('frames a Webb target from the survey and releases it when zooming back inside the Galaxy', () => {
  const { update, frame, setCamera, changes } = setup();
  update('webb-mom-z14', web);
  expect(setCamera).toHaveBeenCalledExactlyOnceWith(expect.anything(), 'instant');
  frame(web);
  frame(local);
  expect(changes[0]?.cosmos).toBeNull();
});

describe('a body beyond the Galaxy gone to (#2036)', () => {
  const quintet = { kind: 'famous', id: 'stephans-quintet' } as const;
  const item = famousByKey('famous-stephans-quintet');
  if (!item) throw new Error('missing Stephan’s Quintet');
  // Its picture in space, faced from Earth's side (#2037).
  const target = famousCloseTarget(item);
  const closeUp = { ...start, close: quintet, cosmos: 'famous-stephans-quintet' };

  it('holds it where it is for the camera to turn round, and lets go when left', () => {
    const { layer, holdPoint } = setup('earth', closeUp);
    layer.update({
      state: { ...closeUp, camera: { ...start.camera, distance: web } },
      turned,
      available: true,
    });
    const [x, y, z] = targetKm(target);
    expect(holdPoint).toHaveBeenLastCalledWith(
      'close',
      expect.objectContaining({ x, y, z }),
      closeNearest({ kind: 'famous', id: 'stephans-quintet' }, target),
    );
    layer.update({
      state: { ...start, cosmos: 'famous-stephans-quintet' },
      turned,
      available: true,
    });
    expect(holdPoint).toHaveBeenCalledWith('heart', null);
    expect(holdPoint).toHaveBeenLastCalledWith('close', null);
  });

  it('tells the scene the selection is in its close-up, for its card to say how it is known (#2037)', async () => {
    const { layer, frame, scene } = setup('earth', closeUp);
    const near = { ...closeUp, camera: { ...start.camera, distance: local } };
    layer.update({ state: near, turned, available: true });
    frame(local);
    await vi.dynamicImportSettled();
    frame(local);
    const key = 'famous-stephans-quintet';
    expect(scene.draw).toHaveBeenLastCalledWith(...drawn(local, key, true));
    layer.update({ state: { ...near, close: null }, turned, available: true });
    frame(local);
    expect(scene.draw).toHaveBeenLastCalledWith(...drawn(local, key));
  });

  it('goes to it from a link with no camera of its own', async () => {
    const { layer, setCamera } = setup('earth', closeUp);
    layer.update({ state: closeUp, turned, available: true });
    await Promise.resolve();
    expect(setCamera).toHaveBeenCalledExactlyOnceWith(closeCamera(1200, target));
  });

  it('lets go of a close-up of a body too near to turn round, or not known', async () => {
    const unknown = {
      ...start,
      close: { kind: 'galaxy', id: 'lmc' } as const,
      cosmos: 'galaxy-lmc',
    };
    const { layer, holdPoint, changes } = setup('earth', unknown);
    layer.update({ state: unknown, turned, available: true });
    expect(holdPoint).toHaveBeenLastCalledWith('close', null);
    await Promise.resolve();
    expect(changes.at(-1)?.close).toBeNull();
  });

  it('leaves it when another body is picked, the camera where it is; keeps it for the same', async () => {
    const { layer, frame, changes, setCamera } = setup('earth', closeUp);
    layer.update({
      state: { ...closeUp, camera: { ...start.camera, distance: web } },
      turned,
      available: true,
    });
    frame(web);
    await vi.dynamicImportSettled();
    const select = create.mock.calls[0]?.[2].select;
    if (!select) throw new Error('Missing selection');
    select('famous-stephans-quintet');
    expect(changes.at(-1)?.close).toEqual(quintet);
    select('galaxy-m31');
    expect(changes.at(-1)).toMatchObject({ close: null, cosmos: 'galaxy-m31', focus: 'earth' });
    expect(setCamera).toHaveBeenLastCalledWith(
      expect.objectContaining({ distance: web }),
      'instant',
    );
  });
});
