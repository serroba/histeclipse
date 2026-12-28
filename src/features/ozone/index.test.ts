import { describe, expect, it, vi } from 'vitest';

import history from '../../../public/data/ozone/history.json';
import maps from '../../../public/data/ozone/maps.json';
import shell from '../../../public/data/ozone/shell.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import type { Capability, FeatureContext } from '../feature';
import { ozoneLayer } from './ozoneLayer';
import type * as Seasons from './ozoneSeasons';
import { ozoneShellLayer } from './ozoneShellLayer';
import { ozoneFeature } from '.';

// Each October's image, standing in for the file: its name, so a test can tell which.
vi.mock('../../util/loadImage', () => ({
  loadImage: (url: string) =>
    url.includes('october-1990')
      ? Promise.reject(new Error('offline'))
      : Promise.resolve({ url, width: 361, height: 181 }),
}));

// A picture's pixels, standing in for it: every column of air from 20 to 26 km.
vi.mock('./ozoneSeasons', async (original) => {
  const real = await original<typeof Seasons>();
  return {
    ...real,
    earthPictures: () => {
      let asked2007 = 0;
      return (first: string) => {
        // 2007 cannot be reached the first time.
        if (first === '2007-07-01' && ++asked2007 === 1)
          return Promise.reject(new Error('offline'));
        const pixels = new Uint8ClampedArray(92 * 61 * 120 * 4);
        for (let at = 0; at < pixels.length; at += 4) pixels.set([100, 160, 100, 255], at);
        return Promise.resolve(pixels);
      };
    },
  };
});

/** The view on a day of a year, at noon. */
function onDay(state: ViewState, year: number, month: number, day: number): ViewState {
  const date = { ...state.time.date, year: astronomicalYear(year), month, day };
  return { ...state, time: { date, minuteOfDay: 720 } };
}

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'ozone', true) };
const inYear = (year: number): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
});
const JD = 2451545;

/** A context that records what the feature draws: the cap and the panel apart. */
function fakeContext(options: { readonly failures?: number } = {}) {
  let failures = options.failures ?? 0;
  const caps: unknown[] = [];
  const panels: unknown[] = [];
  const surfaces: unknown[] = [];
  const lights: [boolean, string | undefined][] = [];
  const refresh = vi.fn();
  const notify = vi.fn();
  const context = {
    base: '/',
    fetchJson: (url: string) => {
      // The record and the maps' index are asked for together: one failure fails both.
      if (url.endsWith('history.json')) failures -= 1;
      return failures >= 0
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(
            new Response(
              JSON.stringify(
                url.endsWith('maps.json') ? maps : url.endsWith('shell.json') ? shell : history,
              ),
            ),
          );
    },
    evenLight: { setEvenLight: (on: boolean, by?: string) => lights.push([on, by]) },
    globe: {
      addLayer: (factory: unknown) => ({
        update: (input: unknown) =>
          (factory === ozoneLayer ? caps : factory === ozoneShellLayer ? surfaces : panels).push(
            input,
          ),
      }),
    },
    notify,
    refresh,
  } as unknown as FeatureContext<Capability>;
  return { context, caps, panels, surfaces, lights, refresh, notify };
}

describe('the ozone layer as a feature', () => {
  it('Given the layer off, Then nothing is drawn or said', () => {
    const { context, caps, panels } = fakeContext();
    const shown = ozoneFeature.mount(context, context);
    shown.show?.({ ...inYear(2006), layers: off.layers }, JD);
    expect(caps).toEqual([null]);
    expect(panels).toEqual([null]);
    expect(shown.said?.()).toBeNull();
  });

  it('Given the layer on, Then the globe is lit evenly, once, and the sun’s day and night return when it goes off or the view leaves Earth (#823)', () => {
    const { context, lights } = fakeContext();
    const shown = ozoneFeature.mount(context, context);
    shown.show?.(off, JD);
    expect(lights).toEqual([]);
    shown.show?.(inYear(2006), JD);
    shown.show?.(inYear(2007), JD);
    expect(lights).toEqual([[true, 'ozone']]);
    shown.show?.({ ...inYear(2007), focus: 'mars' }, JD);
    expect(lights).toEqual([
      [true, 'ozone'],
      [false, 'ozone'],
    ]);
  });

  it('Given it on, Then it loads once, and draws each year’s October once its map has come, nothing in its place until then, the hole’s cap if it cannot come, and nothing for years outside', async () => {
    const { context, caps, panels, refresh } = fakeContext();
    const shown = ozoneFeature.mount(context, context);
    shown.show?.(inYear(2006), JD);
    expect(shown.said?.()).toBe('Loading the ozone record…');
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    shown.show?.(inYear(2006), JD);
    // While that October's map is fetched, nothing on the globe: no cap for a moment before
    // the map (a flicker); its record in words and beside the globe at once.
    expect(caps).toEqual([]);
    expect(panels.at(-1)).toMatchObject({
      text: '2006: 26.6 million km², lowest 98 DU.',
      map: null,
    });
    expect(shown.said?.()).toMatch(/^The Antarctic ozone hole in the spring of 2006/);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    shown.show?.(inYear(2006), JD);
    // Then the map: the whole Earth's ozone that October, the hole in its own shape.
    expect(caps.at(-1)).toMatchObject({
      map: { year: 2006, image: { url: '/data/ozone/october-2006.webp' }, encoding: maps.encoding },
    });
    expect(panels.at(-1)).toMatchObject({
      map: 'Globe: ozone in October 2006, Dobson units.',
    });
    expect(shown.said?.()).toMatch(
      /^Ozone over the whole Earth, October 2006.*The Antarctic ozone hole in the spring of 2006: 26\.6 million km²/,
    );
    // The same year again draws nothing new.
    const drawn = caps.length;
    shown.show?.(inYear(2006), JD);
    expect(caps).toHaveLength(drawn);

    // 1995: no satellite measured the hole day by day, but the reanalysis has its October;
    // the year before's map stays until it comes.
    shown.show?.(inYear(1995), JD);
    expect(caps.at(-1)).toMatchObject({ map: { year: 2006 } });
    expect(shown.said?.()).toMatch(/No satellite measured/);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(3);
    });
    shown.show?.(inYear(1995), JD);
    expect(caps.at(-1)).toMatchObject({ map: { year: 1995 } });
    expect(shown.said?.()).toContain('NASA’s record leaves it empty');

    // A map that cannot be fetched: the hole's cap instead.
    shown.show?.(inYear(1990), JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(4);
    });
    shown.show?.(inYear(1990), JD);
    expect(caps.at(-1)).toEqual({ capMkm2: 19.2 });
    expect(shown.said?.()).toContain('Drawn as a cap of that area');

    // 1975: before NASA's record, the reanalysis's map alone, with its gaps said.
    shown.show?.(inYear(1975), JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(5);
    });
    shown.show?.(inYear(1975), JD);
    expect(caps.at(-1)).toMatchObject({ map: { year: 1975 } });
    expect(shown.said?.()).toContain('NASA’s record of the hole runs from 1979');
    // 1977: left out of the reanalysis, and said so; 1900: nothing at all.
    shown.show?.(inYear(1977), JD);
    expect(caps.at(-1)).toBeNull();
    expect(shown.said?.()).toContain('under a tenth of the Earth');
    shown.show?.(inYear(1900), JD);
    expect(caps.at(-1)).toBeNull();
    // In deep time it rests.
    shown.show?.({ ...on, ma: 100 }, JD);
    expect(caps.at(-1)).toBeNull();
    expect(panels.at(-1)).toBeNull();
  });

  it('Given it on, Then its load is said loading until the record arrives, and nothing once drawn', async () => {
    const { context, refresh } = fakeContext();
    const shown = ozoneFeature.mount(context, context);
    expect(shown.load?.()).toBeNull();
    shown.show?.(inYear(2006), JD);
    expect(shown.load?.()).toEqual({ state: 'loading' });
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    expect(shown.load?.()).toBeNull();
  });

  it('Given the record does not load, Then it says so, waits rather than trying at each moment, and loads when tried again (#751)', async () => {
    const { context, notify, refresh, caps } = fakeContext({ failures: 1 });
    const shown = ozoneFeature.mount(context, context);
    shown.show?.(inYear(2006), JD);
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('Could not load the ozone record: offline');
    });
    expect(refresh).toHaveBeenCalledOnce();
    const failed = shown.load?.();
    expect(failed?.state).toBe('failed');
    shown.show?.(inYear(2006), JD);
    shown.show?.(inYear(2007), JD);
    expect(shown.said?.()).toBe('Could not load the ozone record.');
    expect(notify).toHaveBeenCalledOnce();
    if (failed?.state === 'failed') failed.retry();
    expect(shown.load?.()).toEqual({ state: 'loading' });
    shown.show?.(inYear(2007), JD);
    expect(shown.said?.()).toBe('Loading the ozone record…');
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(3);
    });
    shown.show?.(inYear(2007), JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(4);
    });
    shown.show?.(inYear(2007), JD);
    expect(caps.at(-1)).toMatchObject({ map: { year: 2007 } });
    expect(notify).toHaveBeenCalledOnce();
  });

  it('Given a day from July to December of a year with a season, Then that day’s surface is drawn round the Earth once its season has come, and nothing painted on the ground (#804)', async () => {
    const { context, caps, panels, surfaces, refresh } = fakeContext();
    const shown = ozoneFeature.mount(context, context);
    const september = onDay(on, 2006, 9, 25);
    shown.show?.(september, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    // Until its season has come: nothing yet, not the year's map for a moment (a flicker).
    shown.show?.(september, JD);
    expect(surfaces).toEqual([]);
    expect(caps).toEqual([]);
    expect(panels.at(-1)).toMatchObject({ surface: false, map: null });
    await vi.waitFor(() => {
      shown.show?.(september, JD);
      expect(surfaces.at(-1)).toMatchObject({ rows: 61, columns: 120 });
    });
    expect(caps.at(-1)).toBeNull();
    expect(panels.at(-1)).toMatchObject({
      surface: true,
      map: 'Globe: the ozone layer on 25 September 2006, coloured by total ozone, Dobson units; its heights drawn 40 times larger.',
    });
    expect(shown.said?.()).toMatch(
      /^The ozone layer on 25 September 2006 at 12:00 UT.*The Antarctic ozone hole in the spring of 2006/,
    );

    // The same day again draws nothing new; the next day is another surface.
    const drawn = surfaces.length;
    shown.show?.(september, JD);
    expect(surfaces).toHaveLength(drawn);
    shown.show?.(onDay(on, 2006, 9, 26), JD);
    expect(surfaces).toHaveLength(drawn + 1);
    expect(surfaces.at(-1)).not.toBe(surfaces.at(-2));

    // A date outside the season: the year's map again, once it has come (the surface stays
    // until then); the layer off takes the surface away.
    await vi.waitFor(() => {
      shown.show?.(inYear(2006), JD);
      expect(caps.at(-1)).toMatchObject({ map: { year: 2006 } });
    });
    expect(surfaces.at(-1)).toBeNull();
    expect(panels.at(-1)).toMatchObject({ surface: false });
    shown.show?.({ ...september, layers: off.layers }, JD);
    expect(surfaces.at(-1)).toBeNull();
  });

  it('Given a season that cannot be fetched, Then the year’s map stays, the panel and the chip say so, and Try again draws the day (#804, #1996)', async () => {
    const { context, caps, panels, surfaces, refresh } = fakeContext();
    const shown = ozoneFeature.mount(context, context);
    const day = onDay(on, 2007, 9, 25);
    shown.show?.(day, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    await vi.waitFor(() => {
      shown.show?.(day, JD);
      expect(caps.at(-1)).toMatchObject({ map: { year: 2007 } });
    });
    expect(surfaces.at(-1)).toBeNull();
    expect(JSON.stringify(panels.at(-1))).toContain('This day’s own shape could not be loaded.');
    const load = shown.load?.();
    if (load?.state !== 'failed') throw new Error('the chip does not say it failed');
    load.retry();
    await vi.waitFor(() => {
      shown.show?.(day, JD);
      expect(surfaces.at(-1)).not.toBeNull();
    });
    expect(shown.load?.()).toBeNull();
  });
});
