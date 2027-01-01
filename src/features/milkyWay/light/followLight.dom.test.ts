// @vitest-environment happy-dom
import { Matrix4, Vector3 } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import catalogue from '../../../../e2e/fixtures/universe/landmarks.json' with { type: 'json' };
import { HORIZON, expansionAt, TODAY } from '../../../astro/expansion';
import { IDENTITY } from '../../../astro/matrix';
import { loadLandmarks, retryUniverse } from '../../../data/scientificSources';
import type { Projection } from '../../../globe/galaxyProjection';
import { CAMERA_DISTANCE_RANGE, defaultViewState, type ViewState } from '../../../state/viewState';
import type { SpaceContext } from '../outerLayer';
import { followedLight } from './followLight';

vi.mock('../../../data/scientificSources', () => ({
  loadLandmarks: vi.fn(),
  retryUniverse: vi.fn(),
}));
const load = vi.mocked(loadLandmarks);
type Catalogue = Awaited<ReturnType<typeof loadLandmarks>>;

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetAllMocks();
  document.body.replaceChildren();
});

/** A pen that keeps what it writes and the rings it draws. */
function pen() {
  const texts: string[] = [];
  const rings: number[] = [];
  const lines: [number, number][] = [];
  const ctx = new Proxy<Record<string, unknown>>(
    {},
    {
      get: (held, name: string) => {
        if (name in held) return held[name];
        if (name === 'fillText') return (text: string) => texts.push(text);
        if (name === 'arc') return (_x: number, _y: number, r: number) => rings.push(r);
        if (name === 'lineTo') return (x: number, y: number) => lines.push([x, y]);
        if (name === 'createRadialGradient') return () => ({ addColorStop: vi.fn() });
        return vi.fn();
      },
    },
  );
  return { ctx: ctx as unknown as CanvasRenderingContext2D, texts, rings, lines };
}

function setup(width = 1280) {
  const root = document.createElement('div');
  const notes = document.createElement('div');
  const canvas = document.createElement('canvas');
  root.append(canvas, notes);
  document.body.append(root);
  const resized = vi.fn();
  document.body.addEventListener('science-resize', resized);
  const frame = vi.fn();
  const select = vi.fn();
  const setCamera = vi.fn();
  let state: ViewState = {
    ...defaultViewState(new Date('2026-12-20T00:00:00Z')),
    cosmos: 'mom-z14',
    ageGyr: 7,
  };
  const change = vi.fn((update: (state: ViewState) => ViewState) => {
    state = update(state);
  });
  const context = { camera: { setCamera }, change, fetchJson: vi.fn() } as unknown as SpaceContext;
  const light = followedLight(context, { root, notes, canvas, frame }, () => IDENTITY, select);
  const own = root.querySelector<HTMLCanvasElement>('.light-sky');
  if (!own) throw new Error('No canvas');
  const ink = pen();
  const getContext = vi.spyOn(own, 'getContext').mockReturnValue(ink.ctx);
  const draw = (
    key: string | null,
    ageGyr = 7,
    cosmicScale: ViewState['cosmicScale'] = 'physical',
    observed = true,
  ) => {
    for (const list of [ink.texts, ink.rings, ink.lines]) list.length = 0;
    const then = expansionAt(ageGyr);
    const stretch = cosmicScale === 'comoving' ? 1 : then.scale;
    const view = {
      width,
      height: 800,
      matrix: new Matrix4(),
      eye: new Vector3(),
      stretch,
      closer: 1,
      horizonMly: (then.horizon / then.scale) * stretch * 1000,
      // From beside: a million light-years to 5/1000 of a pixel.
      project: ({ x, y }: Vector3) => ({
        x: 600 + x * stretch * 0.005,
        y: 400 + y * stretch * 0.005,
        scale: 0.005,
      }),
    } as unknown as Projection;
    return light.draw(view, 130_000, key, { ageGyr, observed, cosmicScale });
  };
  const button = (name: string) => {
    const found = [...notes.querySelectorAll('button')].find(
      (b) => b.textContent.startsWith(name) || b.getAttribute('aria-label') === name,
    );
    if (!found) throw new Error(`No button ${name}`);
    return found;
  };
  const row = (mark: string) => notes.querySelector(`[data-mark=${mark}] dd`)?.textContent;
  return {
    ...{ root, notes, own, ink, getContext, draw, button, row, select, setCamera, frame, resized },
    state: () => state,
    title: () => notes.querySelector('h3')?.textContent,
    story: () => {
      const told = notes.querySelector<HTMLElement>('.light-story');
      if (!told) throw new Error('No story');
      return told;
    },
  };
}

const loaded = async () => {
  await vi.waitFor(() => {
    expect(document.querySelectorAll('option').length).toBeGreaterThan(10);
  });
};

it('draws nothing and asks for nothing until a light is followed', () => {
  const { root, own, draw, getContext, resized, story } = setup();
  for (const key of [null, 'desi', 'galaxy-andromeda', 'famous-stephans-quintet'])
    expect(draw(key)).toBe(false);
  expect(root.hasAttribute('data-follows-light')).toBe(false);
  expect(own.hidden).toBe(true);
  // Shown, it would hide the notes after it.
  expect(story().hidden).toBe(true);
  expect(getContext).not.toHaveBeenCalled();
  expect(load).not.toHaveBeenCalled();
  expect(resized).not.toHaveBeenCalled();
});

it('follows a light in the view and tells of it in the corner', async () => {
  load.mockResolvedValue(catalogue as unknown as Catalogue);
  const { root, notes, own, draw, ink, title, row, frame, resized, story } = setup();
  expect(draw('mom-z14')).toBe(true);
  // The rings stand before the measured galaxies have come.
  expect(title()).toBe('Light on its way to us');
  expect(ink.texts).toContain('Where the oldest light left');
  expect(row('light')).toBe('…');
  await loaded();
  expect(frame).toHaveBeenCalled();
  expect(load).toHaveBeenCalledOnce();
  draw('mom-z14');
  expect(title()).toBe('Light from MoM-z14');
  expect([row('light'), row('source'), row('oldest'), row('horizon')]).toEqual([
    '5.1',
    '19.3',
    '25.8',
    '21.2',
  ]);
  expect(ink.texts).toEqual(
    expect.arrayContaining(['MoM-z14', 'Where the oldest light left', 'Horizon then, from here']),
  );
  expect(ink.texts.join()).not.toContain('15 billion');
  expect(notes.querySelector('.told-more a')?.getAttribute('href')).toContain('http');
  expect(root.hasAttribute('data-follows-light')).toBe(true);
  expect(own.hidden).toBe(false);
  expect(story().hidden).toBe(false);
  expect(resized).toHaveBeenCalledOnce();
  notes.querySelector('.told-more')?.dispatchEvent(new Event('toggle'));
  expect(resized).toHaveBeenCalledTimes(2);
  expect(draw(null)).toBe(false);
  expect(own.hidden).toBe(true);
  expect(resized).toHaveBeenCalledTimes(3);
});

it('moves the clock, the spacing and the light followed from the story', async () => {
  load.mockResolvedValue(catalogue as unknown as Catalogue);
  const { draw, button, state, setCamera, select, notes, row } = setup();
  draw('mom-z14');
  button('When it left').click();
  expect(state().ageGyr).toBe(7);
  await loaded();
  draw('mom-z14');
  button('When it left').click();
  expect(state().ageGyr).toBe(0.283);
  draw('mom-z14', 0.283);
  expect(button('When it left').getAttribute('aria-pressed')).toBe('true');
  expect(row('light')).toBe('2.2');

  button('Today’s spacing').click();
  expect(state().cosmicScale).toBe('comoving');
  draw('mom-z14', 7, 'comoving');
  expect(button('Today’s spacing').getAttribute('aria-pressed')).toBe('true');
  expect(row('source')).toBe('33.9');
  button('Today’s spacing').click();
  expect(state().cosmicScale).toBe('physical');

  const chooser = notes.querySelector('select');
  if (!chooser) throw new Error('No chooser');
  const choose = (id: string) => {
    chooser.value = id;
    chooser.dispatchEvent(new Event('change'));
  };
  // A nearer one's light leaves later: the clock waits for it.
  choose('3c-273');
  expect(state()).toMatchObject({ cosmos: '3c-273', ageGyr: 11.74 });
  expect(setCamera).toHaveBeenLastCalledWith(
    expect.objectContaining({ distance: expect.closeTo(CAMERA_DISTANCE_RANGE.max, -17) as number }),
  );
  choose('cmb');
  expect(state()).toMatchObject({ cosmos: 'cmb', ageGyr: 11.74 });
  button('Stop following this light').click();
  expect(select).toHaveBeenCalledExactlyOnceWith(null);
});

it('tells of the oldest light, and takes an unknown source for it', async () => {
  load.mockResolvedValue(catalogue as unknown as Catalogue);
  const { draw, title, notes, row, ink } = setup(375);
  draw('cmb', TODAY);
  expect(title()).toBe('The oldest light');
  expect(row('light')).toBe('here');
  expect(notes.querySelector<HTMLElement>('[data-mark=source]')?.hidden).toBe(true);
  expect(notes.textContent).toContain('from the dashed sphere');
  // Its ring names it: the path's end is not named a second time.
  expect(ink.texts).not.toContain('The oldest light');
  await loaded();
  draw('a-source-dropped-since');
  expect(title()).toBe('The oldest light');
});

it('leaves out what is too small to read, and the light before it has left', async () => {
  load.mockResolvedValue(catalogue as unknown as Catalogue);
  const { draw, ink, row } = setup();
  draw('3c-273', 0.0004);
  await loaded();
  draw('3c-273', 0.0004);
  expect(ink.texts).toEqual([]);
  expect(row('light')).toBe('not left yet');
  draw('3c-273', 7);
  // The source's own name would lie on home's.
  expect(ink.texts).not.toContain('3C 273');
  expect(row('light')).toBe('not left yet');
});

it('offers to try again when the measured galaxies do not come', async () => {
  load.mockRejectedValueOnce(new Error('offline'));
  const { draw, notes, button, title } = setup();
  draw('mom-z14');
  await vi.waitFor(() => {
    expect(notes.textContent).toContain('could not be loaded');
  });
  draw('mom-z14');
  expect(title()).toBe('Light on its way to us');
  load.mockResolvedValue(catalogue as unknown as Catalogue);
  button('Try again').click();
  expect(retryUniverse).toHaveBeenCalledOnce();
  await loaded();
  draw('mom-z14');
  expect(title()).toBe('Light from MoM-z14');
  expect(notes.querySelector<HTMLElement>('[role=status]')?.hidden).toBe(true);
});

it('tells its story with no canvas to draw on', () => {
  load.mockReturnValue(new Promise(() => undefined));
  const { draw, getContext, row } = setup();
  getContext.mockReturnValue(null);
  expect(draw('cmb', TODAY)).toBe(true);
  expect(row('horizon')).toBe(HORIZON.toFixed(1));
});
