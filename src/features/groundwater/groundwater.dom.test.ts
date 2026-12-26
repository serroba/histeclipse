// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { loadGroundwater, type Groundwater } from '../../data/groundwater';
import type { HistoryPainter, LayerHost } from '../../globe/layerHost';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import type { FeatureContext } from '../feature';
import { mountGroundwater } from './body';
import type { GroundwaterNeeds } from './here';
import type { groundwaterLayer } from './paint';
import { groundwaterBrief, placeWords, within, yearShown } from './said';
import { COLOURS, RECORD, stepOf } from './steps';
import { groundwaterFeature } from '.';

const folder = 'e2e/fixtures/groundwater/';
const earth = (url: string): Promise<Response> =>
  Promise.resolve(
    new Response(
      new Uint8Array(
        url.endsWith('/manifest.json')
          ? readFileSync(`${folder}manifest.json`)
          : gunzipSync(readFileSync(`${folder}groundwater.json.gz`)),
      ),
    ),
  );
let water: Groundwater;
beforeAll(async () => {
  water = await loadGroundwater(earth);
});

const HOUSTON = { latitude: 29.7, longitude: -95.4 } as NonNullable<ViewState['location']>;
const SAHARA = { latitude: 23, longitude: 10 } as NonNullable<ViewState['location']>;

describe('the steps groundwater is coloured by (#2081)', () => {
  it('Given how far it moved, Then five steps, grey between', () => {
    expect(
      [-0.6, -0.5, -0.2, -0.1, 0, 0.1, 0.11, 0.5, 0.51].map((m) => stepOf(m, 'trend')),
    ).toEqual([0, 1, 1, 2, 2, 2, 3, 3, 4]);
    expect([-6, -3, 0.4, 3, 6].map((m) => stepOf(m, 'years'))).toEqual([0, 1, 2, 3, 4]);
  });

  it('Given the file, Then the key’s years are its own', () => {
    expect(water).toMatchObject(RECORD);
  });
});

describe('what is said of the groundwater (#2081)', () => {
  it('Given the trends, Then how many aquifers dropped and rose; before 2000, where to look', () => {
    expect(groundwaterBrief(water, 'trend', 2015)).toEqual({
      short: 'trends since 2000',
      full: 'From 2000 to 2022 the water dropped by more than 10 cm a year in 608 of 1,693 aquifers, and rose as fast in 94.',
    });
    expect(groundwaterBrief(water, 'trend', 1980)?.full).toContain('Pick “Year by year”');
    expect([1999, 2000, 2026].map((year) => yearShown(water, 'trend', year))).toEqual([
      undefined,
      null,
      null,
    ]);
  });

  it('Given a year, Then its squares against 2000; past the record, that it stays', () => {
    expect(groundwaterBrief(water, 'years', 1950)).toEqual({
      short: 'against 2000',
      full: 'In 1950, of 181 squares with enough wells, the water was more than a metre higher than in 2000 in 105, and more than a metre lower in 20.',
    });
    expect(groundwaterBrief(water, 'years', 2000)?.full).toContain('the same everywhere');
    expect(groundwaterBrief(water, 'years', 2026)?.full).toMatch(
      /^In 2022, of 279 .* ends in 2022/,
    );
    expect(groundwaterBrief(water, 'years', 2026)?.short).toBe('as in 2022, against 2000');
    expect(groundwaterBrief(water, 'years', 1949)).toBeNull();
  });

  it('Given a place, Then its aquifer’s trend, and how many wells it is from', () => {
    const kern = placeWords(water, 'trend', 2015, { latitude: 35.5, longitude: -119.3 });
    expect(kern).toMatch(
      /^Northern Kern Basin .*: the water dropped by 99 cm a year from 2000 to 2022\. It is the middle trend of 601 wells\.$/,
    );
    expect(placeWords(water, 'trend', 2015, SAHARA)).toContain('No aquifer studied here');
    expect(placeWords(water, 'trend', 1980, HOUSTON)).toBeNull();
    const only = (trend: number, wells: number): Groundwater => ({
      ...water,
      aquifers: [{ name: 'Here', trend, wells, rings: [[0, 0, 0, 2, 2, 2, 2, 0]] }],
    });
    const at = { latitude: 1, longitude: 1 };
    expect(placeWords(only(0, 1), 'trend', 2015, at)).toBe(
      'Here: the water stayed level from 2000 to 2022. It is from one well. So few wells may not speak for the whole aquifer.',
    );
    expect(placeWords(only(-1.25, 4), 'trend', 2015, at)).toContain('rose by 1.3 m a year');
  });

  it('Given a place year by year, Then its square against 2000, or that too little is shared', () => {
    expect(placeWords(water, 'years', 1950, HOUSTON)).toBe(
      'In 1950 the water in this square was 14.9 m higher than in 2000. It is fitted from 1,048 wells, over about 100 km.',
    );
    expect(placeWords(water, 'years', 2020, HOUSTON)).toContain('11.0 m higher than in 2000');
    expect(placeWords(water, 'years', 2000, HOUSTON)).toContain('as deep as in 2000');
    expect(placeWords(water, 'years', 2020, SAHARA)).toBe('Too few wells shared here for 2020.');
  });

  it('Given a hole in an aquifer, Then a place in it is not in the aquifer', () => {
    const rings = [
      [0, 0, 0, 10, 10, 10, 10, 0],
      [4, 4, 4, 6, 6, 6, 6, 4],
    ];
    const at = (latitude: number, longitude: number) => within({ rings }, { latitude, longitude });
    expect([at(2, 2), at(5, 5), at(5, 11)]).toEqual([true, false, false]);
  });
});

const off = defaultViewState(new Date('2026-12-26T12:00:00Z'));
const on: ViewState = {
  ...off,
  mode: 'globe',
  ma: null,
  layers: withLayer(off.layers, 'groundwater', true),
};
const inYear = (year: number, more: Partial<ViewState> = {}): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
  ...more,
});
const JD = 2451545;

/** The feature over a globe that keeps what is painted, and a canvas that notes its colours. */
function mounted(fetchJson = earth, travelling = () => false) {
  const container = document.createElement('div');
  const show = vi.fn<(painter: HistoryPainter | null) => void>();
  const host = { container, historyPaint: () => ({ show }) } as unknown as LayerHost;
  const change = vi.fn<(to: (state: ViewState) => ViewState) => void>();
  const setEvenLight = vi.fn();
  const added: HTMLElement[] = [];
  const context = {
    base: '/',
    fetchJson,
    globe: { addLayer: (made: typeof groundwaterLayer) => made(host) },
    evenLight: { setEvenLight },
    overPage: { add: (root: HTMLElement) => added.push(root) },
    timeline: { travelling },
    refresh: vi.fn(),
    notify: vi.fn(),
    change,
  } as unknown as FeatureContext<GroundwaterNeeds>;
  const feature = mountGroundwater(context);
  const until = (state: ViewState, ready: () => boolean) =>
    vi.waitFor(() => {
      feature.show?.(state, JD);
      expect(ready()).toBe(true);
    });
  const painted = () => {
    const fills: { colour: string; alpha: number }[] = [];
    const brush = {
      canvas: { width: 360, height: 180 },
      globalAlpha: 1,
      fillStyle: '',
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      fill: () => fills.push({ colour: brush.fillStyle, alpha: brush.globalAlpha }),
      fillRect: () => fills.push({ colour: brush.fillStyle, alpha: brush.globalAlpha }),
    };
    const canvas = { width: 360, height: 180, getContext: () => brush };
    show.mock.lastCall?.[0]?.(canvas as unknown as HTMLCanvasElement, false);
    return fills;
  };
  return { feature, context, container, show, change, setEvenLight, until, painted, key: added[0] };
}

describe('groundwater on the globe (#2081)', () => {
  it('Given the layer off, Then nothing is asked for, said or lit', () => {
    const fetchJson = vi.fn(earth);
    const { feature, key, setEvenLight, container } = mounted(fetchJson);
    feature.show?.(off, JD);
    expect(fetchJson).not.toHaveBeenCalled();
    expect(key?.hidden).toBe(true);
    expect(container.dataset['groundwater']).toBe('off');
    expect(setEvenLight).toHaveBeenLastCalledWith(false, 'groundwater');
    expect([feature.said?.(), feature.brief?.(), feature.here?.(off), feature.load?.()]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it('Given it on, Then every aquifer is painted by its trend, paler from few wells', async () => {
    const { feature, container, until, painted, setEvenLight, show } = mounted();
    await until(on, () => container.dataset['groundwater'] === 'trend');
    const fills = painted().slice(1);
    expect(fills).toHaveLength(1693);
    expect(fills.filter(({ colour }) => colour === COLOURS[4])).toHaveLength(209);
    expect(fills.filter(({ alpha }) => alpha < 0.5)).toHaveLength(355);
    expect(setEvenLight).toHaveBeenLastCalledWith(true, 'groundwater');
    expect(feature.said?.()).toContain('608 of 1,693 aquifers');
    expect(feature.here?.({ ...on, location: null })).toBeNull();
    expect(feature.here?.({ ...on, location: SAHARA })).toMatchObject({ why: 'groundwater' });
    // Nothing is painted again while it stays the same.
    const before = show.mock.calls.length;
    feature.show?.(inYear(2010), JD);
    expect(show.mock.calls).toHaveLength(before);
    feature.show?.(inYear(1980), JD);
    expect(container.dataset['groundwater']).toBe('off');
    expect(feature.here?.({ ...on, location: HOUSTON })).toBeNull();
  });

  it('Given year by year, Then the year’s squares are painted, and the last ones stay', async () => {
    const { feature, container, until, painted } = mounted();
    await until(
      inYear(1950, { groundwater: 'years' }),
      () => container.dataset['groundwater'] === '1950',
    );
    expect(painted().slice(1)).toHaveLength(181);
    feature.show?.(inYear(2026, { groundwater: 'years' }), JD);
    expect(container.dataset['groundwater']).toBe('2022');
  });

  it('Given the years playing fast, Then the map waits its turn', async () => {
    let playing = false;
    const { feature, container, until } = mounted(earth, () => playing);
    await until(
      inYear(1950, { groundwater: 'years' }),
      () => container.dataset['groundwater'] === '1950',
    );
    playing = true;
    feature.show?.(inYear(1951, { groundwater: 'years' }), JD);
    feature.show?.(inYear(1952, { groundwater: 'years' }), JD);
    expect(container.dataset['groundwater']).toBe('1951');
  });

  it('Given Earth out of reach, Then the layer offers to try again', async () => {
    const { feature, until } = mounted(() => Promise.reject(new Error('offline')));
    await until(on, () => feature.load?.()?.state === 'failed');
    expect(feature.brief?.()).toBeNull();
  });

  it('Given its front, Then its body is wanted only on Earth over the years', () => {
    expect(groundwaterFeature.watches(on)).toContain('trend');
    const { context } = mounted();
    const front = groundwaterFeature.mount(context, context as never);
    front.show?.(off, JD);
    expect(front.load?.()).toBeNull();
    front.show?.(on, JD);
    expect(front.load?.()).not.toBeNull();
  });

  it('Given its key, Then the view is pressed, its steps and units its own, and a tap changes it', () => {
    const { feature, key, change } = mounted();
    const said = () => key?.textContent.replace(/\s+/g, ' ') ?? '';
    feature.show?.(on, JD);
    const buttons = [...(key?.querySelectorAll('button') ?? [])];
    const pressed = () => buttons.map((each) => each.getAttribute('aria-pressed'));
    expect(pressed()).toEqual(['true', 'false']);
    expect(said()).toMatch(/rises0\.50\.10\.10\.5dropsmetres a year; paler from under 5 wells$/);
    feature.show?.(inYear(1980), JD);
    expect(said()).toMatch(/trends start in 2000$/);
    feature.show?.(inYear(1980, { groundwater: 'years' }), JD);
    expect(pressed()).toEqual(['false', 'true']);
    expect(said()).toMatch(/higher5115lowermetres, against 2000$/);
    feature.show?.(inYear(2026, { groundwater: 'years' }), JD);
    expect(said()).toMatch(/against 2000, as in 2022$/);
    buttons[1]?.click();
    expect(change.mock.lastCall?.[0](on).groundwater).toBe('years');
  });
});
