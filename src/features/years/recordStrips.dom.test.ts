// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import temperatureJson from '../../../public/data/holocene-temperature.json';
import type { LoadOnce } from '../../state/loadOnce';
import type { Layer, ViewState } from '../../state/viewState';
import { recordStrips } from './recordStrips';

describe('the records under the years’ slider', () => {
  it('Given a layer on, Then only its record is fetched, and once loaded its strip shows', () => {
    const fetched: string[] = [];
    const loaded = new Map<string, unknown>();
    const once = <T>(what: string, fetch: () => Promise<T>): LoadOnce<T> =>
      ({
        want: () => {
          fetched.push(what);
          void fetch();
        },
        value: () => (loaded.get(what) ?? null) as T | null,
      }) as LoadOnce<T>;
    const fetchJson = vi.fn(() => new Promise<Response>(() => undefined));
    const strips = recordStrips(
      { base: '/', fetchJson, why: () => document.createElement('button') },
      once,
      vi.fn(),
      { onMeasured: vi.fn(), onLevel: vi.fn() },
    );
    const state = {
      layers: new Set<Layer>(['temperature']),
      mode: 'globe',
      ma: null,
      time: { date: { year: 1900 } },
      climate: { scenario: 'SSP2-4.5', compare: null },
    } as unknown as ViewState;
    const shown = { first: 1750, last: 2010 };
    strips.show(state, shown);
    expect(fetched).toEqual(['the temperature over the years']);
    expect(fetchJson).toHaveBeenCalledWith('/data/holocene-temperature.json');
    expect(strips.temperature.hidden).toBe(true);
    loaded.set('the temperature over the years', temperatureJson);
    strips.show(state, shown);
    expect(strips.temperature.hidden).toBe(false);
    expect(strips.co2.hidden).toBe(true);
    // Air on asks for the air's record too.
    strips.show({ ...state, layers: new Set<Layer>(['air']) }, shown);
    expect(fetched).toContain('the air’s carbon dioxide');
    expect(fetchJson).toHaveBeenCalledWith('/data/atmosphere.json');
    // Only years that reach the paths ask for them (#2180), each with its layer.
    expect(fetched).not.toContain('the paths’ warming');
    const ahead = { first: 1750, last: 2100 };
    strips.show(state, ahead);
    expect(fetched).toContain('the paths’ warming');
    // And for when each path passes each warming level (#2183).
    expect(fetched).toContain('the warming levels');
    expect(strips.levels.hidden).toBe(false);
    expect(fetchJson).toHaveBeenCalledWith('/data/warming-series.json');
    expect(fetched).not.toContain('the paths’ carbon dioxide');
    strips.show({ ...state, layers: new Set<Layer>(['air']) }, ahead);
    expect(fetched).toContain('the paths’ carbon dioxide');
    expect(fetchJson).toHaveBeenCalledWith('/data/ssp-pathways/index.json');
  });
});
