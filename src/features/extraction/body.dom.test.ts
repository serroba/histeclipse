// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import pathways from '../../../public/data/ssp-pathways/index.json';

import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import type { FeatureContext } from '../feature';
import { mountExtraction } from './body';
import { testExtraction } from './testExtraction';

const off = defaultViewState(new Date('1753-06-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'extraction', true) };

function fakeContext(options: { failing?: boolean; noPaths?: boolean } = {}) {
  const drawn: { lights: unknown[]; halo: unknown[] } = { lights: [], halo: [] };
  const added: unknown[][] = [drawn.lights, drawn.halo];
  const fetched: string[] = [];
  const refresh = vi.fn();
  const notify = vi.fn();
  const zoomTo = vi.fn();
  const context = {
    base: '/',
    fetchJson: (url: string) => {
      fetched.push(url);
      const paths = url.includes('ssp-pathways');
      return options.failing === true || (paths && options.noPaths === true)
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(new Response(JSON.stringify(paths ? pathways : testExtraction())));
    },
    globe: {
      addLayer: () => {
        const list = added.shift() ?? [];
        return { update: (input: unknown) => list.push(input) };
      },
    },
    notify,
    refresh,
    camera: { zoomTo },
  } as unknown as FeatureContext<'camera'>;
  return { context, drawn, fetched, refresh, notify, zoomTo };
}

describe('extraction, the feature’s body (#2076)', () => {
  it('draws and says nothing, and fetches nothing, while its layer is off', () => {
    const fake = fakeContext();
    const shown = mountExtraction(fake.context);
    shown.show?.(off, 0);
    expect(fake.drawn).toEqual({ lights: [null], halo: [null] });
    expect(shown.said?.()).toBeNull();
    expect(fake.fetched).toEqual([]);
    expect(shown.load?.()).toBeNull();
  });

  it('says it is loading, then lights the year shown and rings it with the halo', async () => {
    const fake = fakeContext();
    const shown = mountExtraction(fake.context);
    shown.show?.(on, 0);
    expect(shown.said?.()).toBe('Loading the record…');
    expect(shown.load?.()).toEqual({ state: 'loading' });
    expect(fake.fetched).toEqual([
      '/data/extraction/fossil-co2.json',
      '/data/ssp-pathways/index.json',
    ]);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(2);
    });
    shown.show?.(on, 0);
    expect(shown.load?.()).toBeNull();
    expect(fake.drawn.lights.at(-1)).toMatchObject({ year: 1753 });
    expect(fake.drawn.halo.at(-1)).toMatchObject({ year: 1753 });
    // The halo carries on along the five paths to 2100, and says so.
    const drawn = fake.drawn.halo.at(-1) as { paths: { name: string }[] };
    expect(drawn.paths.map((path) => path.name)).toEqual([
      'Very low',
      'Low',
      'Intermediate',
      'High',
      'Very high',
    ]);
    expect(shown.said?.()).toMatch(
      /^By 1753, 60% of all the fossil CO₂ emitted to 1754 had been emitted; half of it since 1753\. From 2015 to 2100 the halo follows paths, not forecasts\./,
    );
    shown.show?.({ ...on, mode: 'sky' }, 0);
    expect(fake.drawn.halo.at(-1)).toBeNull();
  });

  it('past today, has the halo follow the path picked on the bar to the year shown (#2189)', async () => {
    const fake = fakeContext();
    const shown = mountExtraction(fake.context);
    shown.show?.(on, 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(2);
    });
    // At a year of the record nothing is followed.
    shown.show?.(on, 0);
    expect(fake.drawn.halo.at(-1)).toMatchObject({ ahead: null });
    expect(shown.said?.()).not.toMatch(/a scenario, not a forecast/);
    expect(shown.brief?.()).toBeNull();
    // In 2100 the record is held at its last year, and the halo follows the path in the link.
    const time = { ...on.time, date: { ...on.time.date, year: astronomicalYear(2100) } };
    const ahead: ViewState = { ...on, time };
    shown.show?.(ahead, 0);
    expect(fake.drawn.halo.at(-1)).toMatchObject({
      year: 1754,
      ahead: { year: 2100, picked: 'SSP2-4.5' },
    });
    expect(shown.said?.()).toContain(
      'In 2100 the Intermediate path gives 14.5 Gt of fossil CO₂ a year: a scenario, not a forecast.',
    );
    // The lights are no projection: the chip says they are the record's last year's.
    expect(shown.brief?.()).toMatchObject({ short: 'lights as in 1754' });
    expect(shown.brief?.()?.full).toMatch(/^After today the lights stay as they were in 1754/);
    // Another path picked on the bar: the halo follows that one.
    shown.show?.({ ...ahead, climate: { ...ahead.climate, scenario: 'SSP5-8.5' } }, 0);
    expect(fake.drawn.halo.at(-1)).toMatchObject({ ahead: { year: 2100, picked: 'SSP5-8.5' } });
    expect(shown.said?.()).toContain('In 2100 the Very high path gives 127.8 Gt');
    // Off, the chip says nothing.
    shown.show?.({ ...ahead, mode: 'sky' }, 0);
    expect(shown.brief?.()).toBeNull();
  });

  it('holds the halo until the paths have come, so it is laid out once', async () => {
    const fake = fakeContext();
    let release: (value: Response) => void = () => undefined;
    const fetchJson = fake.context.fetchJson;
    Object.assign(fake.context, {
      fetchJson: (url: string) =>
        url.includes('ssp-pathways')
          ? new Promise<Response>((resolve) => {
              release = resolve;
            })
          : fetchJson(url),
    });
    const shown = mountExtraction(fake.context);
    shown.show?.(on, 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(1);
    });
    shown.show?.(on, 0);
    // The lights are on at once; the halo waits, and the chip still says loading.
    expect(fake.drawn.lights.at(-1)).toMatchObject({ year: 1753 });
    expect(fake.drawn.halo.at(-1)).toBeNull();
    expect(shown.load?.()).toEqual({ state: 'loading' });
    release(new Response(JSON.stringify(pathways)));
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(2);
    });
    shown.show?.(on, 0);
    expect(fake.drawn.halo.at(-1)).toMatchObject({ year: 1753 });
  });

  it('draws the record alone when the paths could not be loaded, and offers to try again', async () => {
    const fake = fakeContext({ noPaths: true });
    const shown = mountExtraction(fake.context);
    shown.show?.(on, 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(2);
    });
    shown.show?.(on, 0);
    expect(fake.drawn.halo.at(-1)).toMatchObject({ year: 1753, paths: [] });
    expect(shown.said?.()).toBe(
      'By 1753, 60% of all the fossil CO₂ emitted to 1754 had been emitted; half of it since 1753.',
    );
    expect(shown.load?.()).toMatchObject({ state: 'failed' });
    expect(fake.notify).toHaveBeenCalledWith(expect.stringContaining('the paths to 2100'));
  });

  it('says when the record could not be loaded', async () => {
    const fake = fakeContext({ failing: true });
    const shown = mountExtraction(fake.context);
    shown.show?.(on, 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, 0);
    expect(shown.said?.()).toBe('Could not load the record.');
  });

  it('steps the camera back where the halo says it has too little room, and returns (#2186)', async () => {
    const fake = fakeContext();
    const shown = mountExtraction(fake.context);
    const at = (distance: number, state = on): ViewState => ({
      ...state,
      camera: { ...state.camera, distance },
    });
    shown.show?.(at(4.5), 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(2);
    });
    shown.show?.(at(4.5), 0);
    const halo = fake.drawn.halo.at(-1) as { stand: { from: number; tell(times: number): void } };
    expect(halo.stand.from).toBe(4.5);
    halo.stand.tell(1.6);
    expect(fake.zoomTo).toHaveBeenLastCalledWith(4.5 * 1.6);
    shown.show?.(at(7.2), 0);
    shown.show?.(at(7.2, off), 0);
    expect(fake.zoomTo).toHaveBeenLastCalledWith(4.5);
  });
});
