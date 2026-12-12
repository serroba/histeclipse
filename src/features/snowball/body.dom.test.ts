// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/snowball.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { mountSnowball } from './body';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = {
  ...off,
  layers: withLayer(off.layers, 'snowball', true),
  ma: 700,
  deepScale: 'eons',
};
const JD = 2451545;

afterEach(() => {
  vi.unstubAllGlobals();
});

function fakeContext(failing = false) {
  const drawn: unknown[] = [];
  const cards: MarkerCardContent[] = [];
  const refresh = vi.fn();
  const context = {
    base: '/',
    fetchJson: () =>
      failing
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(new Response(JSON.stringify(sites))),
    globe: { addLayer: () => ({ update: (input: unknown) => drawn.push(input) }) },
    notify: vi.fn(),
    change: vi.fn(),
    cards: { show: (card: MarkerCardContent) => cards.push(card), open: () => true },
    timeline: { playing: () => false },
    refresh,
  } as unknown as FeatureContext<Capability>;
  return { context, drawn, cards, refresh };
}

describe('the snowball layer’s body', () => {
  it('loads its places, marks them near a glaciation, and opens a place’s card', async () => {
    const fake = fakeContext();
    const shown = mountSnowball(fake.context);
    // A place asked for before its marks are drawn opens once they are.
    shown.pick?.('franklin');
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the snowball glaciations’ places…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Sturtian glaciation');
    expect(fake.cards.map(({ title }) => title)).toEqual(['Sturtian glaciation']);
    shown.pick?.('elatina');
    expect(fake.cards).toHaveLength(1);
    shown.unpick?.();
    shown.show?.({ ...on, ma: 640 }, JD);
    shown.pick?.('elatina');
    expect(fake.cards[1]?.facts[0]?.[1]).toContain('Flinders Ranges');
    expect(shown.finds?.(on)).toEqual([717.5, 658.5, 649.9, 634.7]);
    expect(shown.finds?.(off)).toEqual([]);
    shown.show?.(off, JD);
    expect(fake.drawn.at(-1)).toBeNull();
    expect(shown.said?.()).toBeNull();
  });

  it('says when its places could not be loaded', async () => {
    const fake = fakeContext(true);
    const shown = mountSnowball(fake.context);
    shown.show?.(on, JD);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Could not load the snowball glaciations’ places.');
  });
});
