// @vitest-environment happy-dom
import { Matrix4 } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { loadLandmarks } from '../../data/scientificSources';
import catalogue from '../../../e2e/fixtures/universe/landmarks.json' with { type: 'json' };
import { loadDeepContext, loadGalaxyContext, type GalaxyContext } from '../../data/survey';
import { KM_PER_MLY } from '../../globe/galaxyProjection';
import { EARTH_RADIUS_KM } from '../../globe/spaceFrame';
import type { GalaxyPoints, Kind } from './galaxyPoints';
import { skyCoverage } from './skyCoverage';

vi.mock('../../data/scientificSources', () => ({ loadLandmarks: vi.fn(), retryUniverse: vi.fn() }));
vi.mock('../../data/survey', () => ({ loadGalaxyContext: vi.fn(), loadDeepContext: vi.fn() }));
const data: GalaxyContext = {
  schemaVersion: 1,
  sources: ['desiDR1', 'hecateV2'],
  total: 1,
  rows: [[0, 10, 0.02]],
  local: { total: 1, rows: [[10, 35, 2]] },
};
const load = vi.mocked(loadGalaxyContext);
afterEach(() => {
  vi.resetAllMocks();
});

function setup() {
  const notes = document.createElement('div');
  const invalidate = vi.fn();
  const root = document.createElement('div');
  root.append(notes);
  const points = {
    set: vi.fn<GalaxyPoints['set']>(),
    draw: vi.fn<GalaxyPoints['draw']>(),
    dispose: vi.fn(),
  };
  const layer = skyCoverage(notes, vi.fn(), invalidate, root, points);
  const pen = { save: vi.fn(), restore: vi.fn(), fillRect: vi.fn() };
  const view = {
    width: 800,
    height: 600,
    matrix: new Matrix4(),
    stretch: 1,
    closer: 1,
    horizonMly: 46_186,
    project: (point: { x: number }) => ({ x: point.x === 0 ? 400 : 250, y: 300, scale: 2 }),
  };
  function draw(range = 1200, isolated = false) {
    const distance = (range * KM_PER_MLY) / EARTH_RADIUS_KM;
    layer.paint(view, distance, isolated);
    layer.draw(pen as unknown as CanvasRenderingContext2D, view, distance, isolated);
  }
  /** Which populations the last frame drew, and which have been handed to the GPU. */
  const shown = () => points.draw.mock.lastCall?.[3];
  const loaded = () => points.set.mock.calls.map(([kind]): Kind => kind);
  return {
    notes,
    root,
    view,
    draw,
    dispose: () => {
      layer.dispose();
    },
    invalidate,
    shown,
    loaded,
  };
}

it('defers data at home, respects the strip filter and keeps the same backdrop on return', async () => {
  const { notes, draw, shown, loaded, invalidate } = setup();
  load.mockResolvedValue(data);
  draw(1);
  expect(notes.querySelector('details')?.hidden).toBe(true);
  draw(4800, true);
  expect(notes.querySelector('summary')?.textContent).toContain('One survey region');
  expect(load).not.toHaveBeenCalled();
  draw();
  draw();
  await Promise.resolve();
  expect(invalidate).toHaveBeenCalledOnce();
  expect(notes.textContent).toContain('CC BY 4.0');
  expect(notes.textContent).toContain('5.2 billion');
  expect(loaded()).toEqual(['field']);
  draw(4800, true);
  expect(shown()).toEqual({ field: false, red: false, quasars: false });
  draw(10);
  expect(shown()?.field).toBe(true);
  draw(1);
  expect(shown()?.field).toBe(false);
  draw(1);
  draw();
  expect(load).toHaveBeenCalledOnce();
});

it('retries only on demand after an outage', async () => {
  const { notes, draw, loaded } = setup();
  load.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(data);
  draw();
  await Promise.resolve();
  draw();
  expect(notes.querySelector('summary')?.textContent).toContain('unavailable');
  expect(load).toHaveBeenCalledOnce();
  notes.querySelector('button')?.click();
  await Promise.resolve();
  draw();
  expect(load).toHaveBeenCalledTimes(2);
  expect(loaded()).toEqual(['field']);
});

it.each([true, false])('ignores late response after disposal, success %s', async (ok) => {
  const { draw, dispose, invalidate } = setup();
  if (ok) load.mockResolvedValue(data);
  else load.mockRejectedValue(new Error('offline'));
  draw();
  dispose();
  await Promise.resolve();
  expect(invalidate).not.toHaveBeenCalled();
});

it('loads quasars and landmarks only on reaching their distance, keeps original observations linked', async () => {
  const { root, notes, view, draw, shown, loaded } = setup();
  load.mockResolvedValue(data);
  vi.mocked(loadDeepContext).mockResolvedValue({
    schemaVersion: 1,
    sources: ['desiDR1'],
    total: 3,
    rows: [[13, 5, 0.6]],
    quasars: { total: 1, rows: [[25, 70, 2.1]] },
  });
  vi.mocked(loadLandmarks).mockResolvedValue(
    catalogue as Awaited<ReturnType<typeof loadLandmarks>>,
  );
  draw(1200);
  expect(loadDeepContext).not.toHaveBeenCalled();
  expect(loadLandmarks).not.toHaveBeenCalled();
  draw(22800);
  await Promise.resolve();
  view.project = (p) => ({ x: p.x === 0 ? 400 : 180, y: 80, scale: 1 });
  draw(22800);
  expect(loaded()).toEqual(['field', 'red', 'quasars']);
  expect(shown()).toEqual({ field: true, red: true, quasars: true });
  const pins = [...root.querySelectorAll<HTMLButtonElement>('.distant-pin')];
  expect(pins).toHaveLength(5);
  expect(pins.filter((p) => p.hidden !== true)).toHaveLength(1);
  pins[0]?.click();
  expect(notes.querySelector('details')?.open).toBe(true);
  expect(notes.querySelector('.distant-reading')?.textContent).toContain('3C 273');
  const menu = notes.querySelector('select');
  if (!menu) throw new Error('Missing list');
  menu.value = 'jades-gs-z14-0';
  menu.dispatchEvent(new Event('change'));
  expect(notes.querySelector('.distant-reading')?.textContent).toContain('33.74');
  expect(notes.querySelectorAll('.distant-reading a')).toHaveLength(2);
  draw(22800, true);
  expect(shown()).toEqual({ field: false, red: false, quasars: false });
  expect(root.querySelector('.distant-pins')?.hasAttribute('hidden')).toBe(true);
  draw(100);
  expect(menu.parentElement?.hidden).toBe(true);
  draw(22800);
  expect(loadDeepContext).toHaveBeenCalledOnce();
});
