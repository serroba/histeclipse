// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import pathways from '../../../public/data/ssp-pathways/index.json';

import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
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
  } as unknown as FeatureContext;
  return { context, drawn, fetched, refresh, notify };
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
});
