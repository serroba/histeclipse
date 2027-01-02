// @vitest-environment happy-dom
import { Matrix4, Vector3 } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { loadLandmarks } from '../../data/scientificSources';
import catalogue from '../../../e2e/fixtures/universe/landmarks.json' with { type: 'json' };
import { loadGalaxyContext, type GalaxyContext } from '../../data/survey';
import { KM_PER_MLY } from '../../globe/galaxyProjection';
import { EARTH_RADIUS_KM } from '../../globe/spaceFrame';
import type { GalaxyPoints } from './galaxyPoints';
import { skyCoverage } from './skyCoverage';
import { tileField, type TileField } from './tileField';

vi.mock('../../data/scientificSources', () => ({ loadLandmarks: vi.fn(), retryUniverse: vi.fn() }));
vi.mock('../../data/survey', () => ({ loadGalaxyContext: vi.fn() }));
vi.mock('./tileField', () => ({ TILES_FROM_MLY: 70, tileField: vi.fn() }));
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
    put: vi.fn<GalaxyPoints['put']>(),
    drop: vi.fn(),
    count: 0,
    draw: vi.fn<GalaxyPoints['draw']>(),
    dispose: vi.fn(),
  };
  const tiles = {
    update: vi.fn<TileField['update']>().mockReturnValue(false),
    opacity: vi.fn<TileField['opacity']>().mockReturnValue(0.5),
    totals: undefined as number[] | undefined,
    failed: false,
    retry: vi.fn(),
    dispose: vi.fn(),
  };
  vi.mocked(tileField).mockReturnValue(tiles);
  const requestFrame = vi.fn();
  const fly = vi.fn();
  const follow = vi.fn();
  const layer = skyCoverage(notes, vi.fn(), invalidate, root, points, requestFrame, fly, follow);
  const pen = { save: vi.fn(), restore: vi.fn(), fillRect: vi.fn() };
  const view = {
    width: 800,
    height: 600,
    matrix: new Matrix4(),
    eye: new Vector3(),
    stretch: 1,
    closer: 1,
    horizonMly: 46_186,
    project: (point: { x: number }) => ({ x: point.x === 0 ? 400 : 250, y: 300, scale: 2 }),
  };
  function draw(range = 1200, isolated = false, ageGyr?: number, selected?: string) {
    const distance = (range * KM_PER_MLY) / EARTH_RADIUS_KM;
    layer.paint(view, distance, isolated);
    layer.draw(
      pen as unknown as CanvasRenderingContext2D,
      view,
      distance,
      isolated,
      ageGyr,
      selected,
    );
  }
  /** How the last frame drew the nearby galaxies and a DESI tile, and what reached the GPU. */
  const shown = () => {
    const opacity = points.draw.mock.lastCall?.[3];
    return { local: opacity?.('local'), tile: opacity?.('1/3') };
  };
  const loaded = () => points.put.mock.calls.map(([key]) => key);
  return {
    tiles,
    fly,
    follow,
    requestFrame,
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
  expect(notes.textContent).toContain('nearby galaxies across the sky');
  expect(loaded()).toEqual(['local']);
  draw(4800, true);
  expect(shown()).toEqual({ local: 0, tile: 0 });
  draw(10);
  expect(shown()).toEqual({ local: 1, tile: 0.5 });
  draw(1);
  expect(shown().local).toBe(0);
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
  expect(loaded()).toEqual(['local']);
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

it('keeps both surveys at overview level until the journey hands the sky back to the reader', () => {
  const story = document.createElement('dialog');
  story.className = 'cosmic-story';
  document.body.append(story);
  try {
    const { draw, tiles, invalidate, dispose } = setup();
    load.mockResolvedValue(data);
    story.showModal();
    draw(1200);
    expect(tiles.update.mock.calls.map((call) => call[3])).toEqual([true, true]);
    tiles.update.mockClear();
    story.close();
    expect(invalidate).toHaveBeenCalled();
    draw(1200);
    expect(tiles.update.mock.calls.map((call) => call[3])).toEqual([false, false]);
    dispose();
  } finally {
    story.remove();
  }
});

it('asks for DESI’s tiles only when shown, describes every target, keeps frames coming while tiles fade', () => {
  const { notes, draw, tiles, requestFrame, invalidate } = setup();
  load.mockResolvedValue(data);
  draw(10);
  const desi = () => notes.querySelector<HTMLElement>('.desi-tiles');
  expect(desi()?.hidden).toBe(true);
  expect(tiles.update).toHaveBeenCalledWith(
    expect.anything(),
    expect.closeTo(10),
    expect.any(Number),
    false,
  );
  tiles.update.mockClear();
  draw(4800, true);
  expect(tiles.update).not.toHaveBeenCalled();
  tiles.totals = [15000, 8000, 9000, 5000];
  tiles.update.mockReturnValue(true);
  draw(4800);
  expect(requestFrame).toHaveBeenCalledOnce();
  expect(desi()?.hidden).toBe(false);
  expect(desi()?.textContent).toContain('about 9.5 million');
  expect(desi()?.textContent).toContain('1 in 256');
  tiles.failed = true;
  draw(4800);
  expect(notes.querySelector('summary')?.textContent).toBe('DESI galaxies unavailable');
  notes.querySelector<HTMLButtonElement>('.desi-tiles button')?.click();
  expect(tiles.retry).toHaveBeenCalledOnce();
  expect(invalidate).toHaveBeenCalled();
  tiles.failed = false;
  draw(4800);
  expect(desi()?.textContent).toContain('million');
});

it('loads landmarks only on reaching their distance, keeps original observations linked', async () => {
  const { root, notes, view, draw, shown, tiles, fly, follow } = setup();
  load.mockResolvedValue(data);
  vi.mocked(loadLandmarks).mockResolvedValue(
    catalogue as Awaited<ReturnType<typeof loadLandmarks>>,
  );
  draw(1200);
  expect(loadLandmarks).not.toHaveBeenCalled();
  draw(22800);
  await Promise.resolve();
  view.project = (p) => ({ x: p.x === 0 ? 400 : 180, y: 80, scale: 1 });
  draw(22800);
  expect(shown()).toEqual({ local: 1, tile: 0.5 });
  const pins = [...root.querySelectorAll<HTMLButtonElement>('.distant-pin')];
  expect(pins).toHaveLength(16);
  expect(pins.filter((p) => p.hidden !== true)).toHaveLength(1);
  pins[0]?.click();
  expect(fly).toHaveBeenCalledOnce();
  expect(notes.querySelector('details')?.open).toBe(true);
  expect(notes.querySelector('.distant-reading')?.textContent).toContain('3C 273');
  notes.querySelector<HTMLButtonElement>('.distant-reading button')?.click();
  expect(follow).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: '3c-273' }));
  const menu = notes.querySelector('select');
  if (!menu) throw new Error('Missing list');
  menu.value = 'jades-gs-z14-0';
  menu.dispatchEvent(new Event('change'));
  // How far away it was and its region is, on one scale for them all.
  const bars = [...notes.querySelectorAll('.galaxy-distance')];
  expect(bars.map((bar) => bar.textContent)).toEqual([
    'When the light left2.2',
    'The same region today33.7',
  ]);
  expect(bars.map((bar) => bar.querySelector('meter')?.getAttribute('max'))).toEqual([
    '33.857',
    '33.857',
  ]);
  // Whose measurements they are, and the model.
  const credit = notes.querySelector('.distant-credit')?.textContent;
  expect(credit).toContain('Schmidt');
  expect(credit).toContain('Flat ΛCDM');
  expect(credit).toContain('Accessed 2026-12-21 · Licence · ');
  expect(notes.querySelector('.distant-reading')?.textContent).toContain(
    'about 290 million years old',
  );
  expect(notes.querySelectorAll('.distant-reading > a')).toHaveLength(2);
  menu.value = 'jades-gs-z13-0';
  menu.dispatchEvent(new Event('change'));
  // Both readings of its spectrum, the paper's from the break and the later one from its lines.
  expect(notes.querySelector('.distant-reading')?.textContent).toContain('z = 13.2');
  expect(notes.querySelector('.distant-reading')?.textContent).toContain('C III]');
  expect(notes.querySelector('.distant-reading')?.textContent).toContain('z = 12.8479');
  expect(notes.querySelectorAll('.distant-reading a')).toHaveLength(3);
  draw(22800, true);
  expect(shown()).toEqual({ local: 0, tile: 0 });
  expect(root.querySelector('.distant-pins')?.hasAttribute('hidden')).toBe(true);
  draw(100);
  expect(menu.parentElement?.hidden).toBe(true);
  draw(22800);
  expect(loadLandmarks).toHaveBeenCalledOnce();
  expect(tiles.dispose).not.toHaveBeenCalled();
});

it('moves a distant name under its marker, then drops it, to keep clear of the distance (#2451)', async () => {
  const { root, view, draw } = setup();
  load.mockResolvedValue(data);
  vi.mocked(loadLandmarks).mockResolvedValue(
    catalogue as Awaited<ReturnType<typeof loadLandmarks>>,
  );
  draw(22800);
  await Promise.resolve();
  view.project = (p) => ({ x: p.x === 0 ? 400 : 180, y: 80, scale: 1 });
  const attributes = (y: number, h: number) => {
    Object.assign(view, { taken: [{ x: 150, y, w: 136, h }] });
    draw(22800);
    const pin = root.querySelector('.distant-pin:not([hidden])');
    return ['data-label', 'data-below', 'data-covered'].filter(
      (name) => pin?.hasAttribute(name) === true,
    );
  };
  expect(attributes(300, 19)).toEqual(['data-label']);
  expect(attributes(50, 19)).toEqual(['data-label', 'data-below']);
  expect(attributes(63, 34)).toEqual(['data-below', 'data-covered']);
});

it('shows each distant object only from the universe’s age when its light left (#1952)', async () => {
  const { root, view, draw } = setup();
  load.mockResolvedValue(data);
  vi.mocked(loadLandmarks).mockResolvedValue(
    catalogue as Awaited<ReturnType<typeof loadLandmarks>>,
  );
  draw(22800);
  await Promise.resolve();
  // Spread apart, so none hides another.
  view.project = (p) => ({
    x: 100 + ((Math.abs(p.x) * 7) % 600),
    y: 80 + ((Math.abs(p.x) * 3) % 400),
    scale: 1,
  });
  const named = () =>
    [...root.querySelectorAll<HTMLButtonElement>('.distant-pin')]
      .filter((pin) => pin.hidden !== true)
      .map((pin) => pin.title);
  draw(22800, false, 0.2);
  expect(named()).toEqual([]);
  draw(22800, false, 0.2828);
  expect(named()).toEqual([]);
  draw(22800, false, 0.2829);
  expect(named()).toEqual(['MoM-z14']);
  draw(22800, false, 0.283);
  expect(named()).toEqual(['MoM-z14']);
  draw(22800, false, 0.29);
  expect(named()).toEqual(['JADES-GS-z14-0', 'MoM-z14']);
  draw(22800, false, 0.3);
  expect(named()).toContain('JADES-GS-z14-1');
  draw(22800, false, 0.5);
  expect(named()).toContain('GN-z11');
  expect(named()).not.toContain('ULAS J1120+0641');
  draw(22800);
  expect(named()).toContain('3C 273');
  // Closer in, at 300 million years: space was smaller, so the earliest are within reach.
  draw(18000, false, 0.3);
  expect(named()).toEqual([]);
  view.stretch = 0.13;
  draw(18000, false, 0.3);
  expect(named()).toContain('MoM-z14');
});

it('frees DESI’s tiles with the layer', () => {
  const { dispose, tiles } = setup();
  dispose();
  // The mock gives DESI's field and the 6dF Galaxy Survey's the same object: both are freed.
  expect(tiles.dispose).toHaveBeenCalledTimes(2);
});

it('gives the requested Webb landmark priority over coincident pins and opens the guide once', async () => {
  const { root, notes, draw } = setup();
  load.mockResolvedValue(data);
  vi.mocked(loadLandmarks).mockResolvedValue(
    catalogue as Awaited<ReturnType<typeof loadLandmarks>>,
  );
  draw(22800);
  await Promise.resolve();
  draw(22800, false, undefined, 'mom-z14');
  expect(notes.querySelector('select')?.value).toBe('mom-z14');
  expect(root.querySelector('.distant-pin:not([hidden])')?.textContent).toBe('MoM-z14');
  const guide = notes.querySelector('details');
  if (!guide) throw new Error('Missing guide');
  expect(guide.open).toBe(true);
  guide.open = false;
  draw(22800, false, undefined, 'mom-z14');
  expect(guide.open).toBe(false);
  draw(22800, false, undefined, 'jades-gs-z14-0');
  expect(guide.textContent).toContain('290 million years');
  draw(22800);
  expect(guide.open).toBe(false);
  expect(notes.querySelector('select')?.value).toBe('');
});

it('keeps the selected Webb pin out of the phone header and away from home', async () => {
  const { root, view, draw } = setup();
  load.mockResolvedValue(data);
  vi.mocked(loadLandmarks).mockResolvedValue(
    catalogue as Awaited<ReturnType<typeof loadLandmarks>>,
  );
  draw(22800);
  await Promise.resolve();
  document.body.append(root);
  const pins = root.querySelector<HTMLElement>('.distant-pins');
  pins?.style.setProperty('--hud-right', '300px');
  pins?.style.setProperty('--hud-bottom', '100px');
  view.width = 400;
  let target = { x: 240, y: 60, scale: 1 };
  view.project = (point) => (point.x === 0 ? { x: 200, y: 300, scale: 1 } : target);
  const hidden = () => {
    draw(22800, false, undefined, 'mom-z14');
    return pins?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.hidden;
  };
  expect(hidden()).toBe(true);
  target = { ...target, x: 209, y: 301 };
  expect(hidden()).toBe(true);
  target = { ...target, x: 200, y: 120 };
  expect(hidden()).toBe(false);
  target = { ...target, x: 200, y: 250 };
  expect(hidden()).toBe(false);
  root.remove();
});
