// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/snowball.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Thing } from '../../ui/told/things';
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

function fakeContext(failing = false, lessMotion = false) {
  vi.stubGlobal('matchMedia', () => ({ matches: lessMotion }));
  const drawn: unknown[] = [];
  const ownTime = {
    watch: vi.fn(),
    watching: () => false,
    arrive: vi.fn<(event: unknown, ma: number) => string>(() => 'clock'),
  };
  const timeline = { playing: vi.fn(() => false) };
  const cards: MarkerCardContent[] = [];
  const refresh = vi.fn();
  const setCamera = vi.fn();
  const context = {
    base: '/',
    fetchJson: () =>
      failing
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(new Response(JSON.stringify(sites))),
    globe: { addLayer: () => ({ update: (input: unknown) => drawn.push(input) }) },
    notify: vi.fn(),
    change: (update: (state: ViewState) => ViewState) => {
      update(on);
    },
    cards: {
      tell: (_by: string, thing: Thing | null) => {
        if (thing !== null && 'card' in thing) cards.push(thing.card);
      },
    },
    camera: { setCamera },
    timeline,
    ownTime,
    refresh,
  } as unknown as FeatureContext<Capability>;
  return { context, drawn, cards, refresh, setCamera, ownTime, timeline };
}

async function loaded(state: ViewState, failing = false, lessMotion = false) {
  const fake = fakeContext(failing, lessMotion);
  const shown = mountSnowball(fake.context);
  shown.show?.(state, JD);
  await vi.waitFor(() => {
    expect(fake.refresh).toHaveBeenCalled();
  });
  shown.show?.(state, JD);
  return { ...fake, shown };
}

describe('the snowball layer’s body', () => {
  it('loads its places, marks them near a glaciation, and goes to a place', async () => {
    const fake = fakeContext();
    const shown = mountSnowball(fake.context);
    // A place asked for before its marks are drawn is gone to once they are.
    shown.pick?.('franklin');
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the snowball glaciations’ places…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Sturtian glaciation');
    await Promise.resolve();
    expect(fake.setCamera).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ distance: 1.4 }),
    );
    expect(fake.cards.map(({ title }) => title)).toEqual(['Sturtian glaciation']);
    shown.pick?.('elatina');
    expect(fake.cards).toHaveLength(1);
    shown.unpick?.();
    shown.show?.({ ...on, ma: 640 }, JD);
    shown.pick?.('elatina');
    expect(fake.cards[1]?.facts[0]?.[1]).toContain('Flinders Ranges');
    expect(shown.finds?.(on)).toEqual([2426, 717.5, 658.5, 649.9, 634.7]);
    expect(shown.spans?.(on)).toEqual([
      [2460, 2426],
      [717.5, 658.5],
      [649.9, 634.7],
    ]);
    expect(shown.finds?.(off)).toEqual([]);
    expect(shown.spans?.(off)).toEqual([]);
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

  it('opens a glaciation’s clock from a place’s story, deep time waiting just before it began', async () => {
    const { shown, cards, ownTime } = await loaded({ ...on, snowball: 'slush' });
    shown.pick?.('otavi');
    const action = cards.at(-1)?.action;
    expect(action?.label).toBe('Watch it in its own time');
    action?.run();
    const [event, ma] = ownTime.watch.mock.calls[0] as unknown as [
      { key: string; drawn: string; views: { place: { latitude: number } }[] },
      number,
    ];
    expect(event.key).toBe('snowball-sturtian');
    expect(event.drawn).toContain('Slushball');
    expect(ma).toBeCloseTo(717.6);
    // Facing the Franklin province, near the equator then.
    expect(Math.abs(event.views[0]?.place.latitude ?? 99)).toBeLessThan(10);
  });

  it('hands over to the clock as play passes a glaciation’s start, not as it passes its end', async () => {
    const { shown, ownTime, timeline } = await loaded({ ...on, ma: 718 });
    timeline.playing.mockReturnValue(true);
    shown.show?.({ ...on, ma: 718 }, JD);
    shown.show?.({ ...on, ma: 717.4 }, JD);
    expect(ownTime.arrive).toHaveBeenCalledOnce();
    expect(ownTime.arrive.mock.calls[0]?.[1]).toBeCloseTo(717.6);
    shown.show?.({ ...on, ma: 659 }, JD);
    shown.show?.({ ...on, ma: 658 }, JD);
    expect(ownTime.arrive).toHaveBeenCalledOnce();
  });

  it('tells of the Makganyene, with no clock to watch (#1551)', async () => {
    const { shown, cards } = await loaded({ ...on, ma: 2430 });
    shown.pick?.('griqualand-west');
    expect(cards.at(-1)?.title).toBe('Makganyene glaciation');
    expect(cards.at(-1)?.action).toBeUndefined();
  });

  it('hands over nothing with reduced motion', async () => {
    const { shown, ownTime, timeline } = await loaded({ ...on, ma: 718 }, false, true);
    timeline.playing.mockReturnValue(true);
    shown.show?.({ ...on, ma: 718 }, JD);
    shown.show?.({ ...on, ma: 717.4 }, JD);
    expect(ownTime.arrive).not.toHaveBeenCalled();
  });

  it('draws the ice deep time passes through, its skin to zoom into, and none once past (#1573)', async () => {
    const { shown, drawn } = await loaded(on);
    const ice = () =>
      drawn.filter((each) => each === null || (typeof each === 'object' && 'reach' in each));
    expect(ice().at(-1)).toEqual({ reach: 90, dust: 0 });
    shown.show?.({ ...on, ma: 653 }, JD);
    expect(ice().at(-1)).toBeNull();
    shown.show?.({ ...on, layers: new Set() }, JD);
    expect(ice().at(-1)).toBeNull();
  });
});
