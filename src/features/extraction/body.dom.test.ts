// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import { mountExtraction } from './body';
import { testExtraction } from './testExtraction';

const off = defaultViewState(new Date('1753-06-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'extraction', true) };

function fakeContext(options: { failing?: boolean } = {}) {
  const drawn: { lights: unknown[]; halo: unknown[] } = { lights: [], halo: [] };
  const added: unknown[][] = [drawn.lights, drawn.halo];
  const fetched: string[] = [];
  const refresh = vi.fn();
  const context = {
    base: '/',
    fetchJson: (url: string) => {
      fetched.push(url);
      return options.failing === true
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(new Response(JSON.stringify(testExtraction())));
    },
    globe: {
      addLayer: () => {
        const list = added.shift() ?? [];
        return { update: (input: unknown) => list.push(input) };
      },
    },
    notify: vi.fn(),
    refresh,
  } as unknown as FeatureContext;
  return { context, drawn, fetched, refresh };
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
    expect(fake.fetched).toEqual(['/data/extraction/fossil-co2.json']);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, 0);
    expect(fake.drawn.lights.at(-1)).toMatchObject({ year: 1753 });
    expect(fake.drawn.halo.at(-1)).toMatchObject({ year: 1753 });
    expect(shown.said?.()).toBe(
      'By 1753, 60% of all the fossil CO₂ emitted to 1754 had been emitted; half of it since 1753.',
    );
    shown.show?.({ ...on, mode: 'sky' }, 0);
    expect(fake.drawn.halo.at(-1)).toBeNull();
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
