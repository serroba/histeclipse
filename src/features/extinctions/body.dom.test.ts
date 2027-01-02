// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/extinctions.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Thing } from '../../ui/told/things';
import type { Capability, FeatureContext } from '../feature';
import { createOwnTime } from '../ownTime';
import { mountExtinctions } from './body';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'extinctions', true), ma: 66 };
const JD = 2451545;

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

function fakeContext(
  options: { failing?: boolean; pace?: 'slow' | 'normal'; lessMotion?: boolean } = {},
) {
  vi.stubGlobal('matchMedia', () => ({ matches: options.lessMotion === true }));
  const drawn: unknown[] = [];
  const cards: MarkerCardContent[] = [];
  const evidence = vi.fn();
  const setCamera = vi.fn();
  const refresh = vi.fn();
  const playing = { at: vi.fn(), end: vi.fn() };
  const strikes = {
    playImpact: vi.fn(() => playing),
    flyTo: vi.fn(),
    setInsets: vi.fn(),
    zoomTo: vi.fn(),
    on: document.createElement('div'),
  };
  const timeline = { playing: vi.fn(() => false) };
  const lent = {
    base: '/',
    fetchJson: () =>
      options.failing === true
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(new Response(JSON.stringify(sites))),
    globe: { addLayer: () => ({ update: (input: unknown) => drawn.push(input) }) },
    notify: vi.fn(),
    change: (update: (state: ViewState) => ViewState) => {
      update(on);
    },
    cards: {
      evidence,
      tell: (_by: string, thing: Thing | null) => {
        if (thing !== null && 'card' in thing) cards.push(thing.card);
      },
    },
    camera: { setCamera },
    timeline,
    strikes,
    deepTime: { hold: vi.fn(() => true), resume: vi.fn(), pace: () => options.pace ?? 'slow' },
    overPage: {
      add: (element: HTMLElement) => {
        document.body.append(element);
      },
    },
    refresh,
  } as unknown as FeatureContext<Capability>;
  const context = { ...lent, ownTime: createOwnTime(lent, lent) };
  return { context, drawn, cards, evidence, refresh, setCamera, strikes, timeline };
}

async function loaded(state: ViewState, options: Parameters<typeof fakeContext>[0] = {}) {
  const fake = fakeContext(options);
  const shown = mountExtinctions(fake.context);
  shown.show?.(state, JD);
  await vi.waitFor(() => {
    expect(fake.refresh).toHaveBeenCalled();
  });
  shown.show?.(state, JD);
  return { ...fake, shown };
}

const clockTitle = () => document.querySelector('.strike-clock')?.getAttribute('aria-label');

/** The fumes drawn last: what a province's clock gave its fumes, not its facts (#1268). */
function fumed(drawn: readonly unknown[]): unknown {
  return drawn.findLast((each) => typeof each === 'object' && each !== null && 'spread' in each);
}

describe('the extinctions, the feature’s body', () => {
  it('draws nothing, says nothing and eases nothing while its layer is off', () => {
    const { context, drawn } = fakeContext();
    const shown = mountExtinctions(context);
    shown.show?.(off, JD);
    expect(drawn).toEqual([null]);
    expect(shown.said?.()).toBeNull();
    expect(shown.finds?.(off)).toEqual([]);
    expect(shown.finds?.(on)).toContain(251.9);
  });

  it('says it is loading, then marks Chicxulub, the Deccan Traps and El Kef', async () => {
    const fake = fakeContext();
    const shown = mountExtinctions(fake.context);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the extinctions’ places…');
    // Named before they are in: nothing to open yet.
    shown.pick?.('chicxulub');
    expect(fake.cards).toEqual([]);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('End-Cretaceous extinction');
    const marks = fake.drawn.at(-1) as readonly { site: { id: string } }[];
    expect(marks.map((mark) => mark.site.id)).toEqual([
      'chicxulub',
      'deccan-traps',
      'el-kef',
      'gubbio',
    ]);
    // Loaded: nothing to report.
    expect(shown.load?.()).toBeNull();
  });

  it('goes to a place a passage named once its mark is drawn, and forgets it if another is tapped or the layer goes (#1233)', async () => {
    const fake = fakeContext();
    const shown = mountExtinctions(fake.context);
    shown.show?.(on, JD);
    shown.pick?.('el-kef');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    await Promise.resolve();
    expect(fake.cards.map((card) => card.title)).toEqual(['End-Cretaceous extinction']);
    expect(fake.setCamera).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ distance: 1.25 }),
    );
    // The view goes to the place itself, not to the extinction's causes.
    expect(fake.strikes.flyTo).not.toHaveBeenCalled();
    // Shown again: it is not gone to twice.
    shown.show?.(on, JD);
    expect(fake.cards).toHaveLength(1);
    // Named, then another marker tapped: it is forgotten.
    shown.show?.({ ...on, ma: 100 }, JD);
    shown.pick?.('chicxulub');
    shown.unpick?.();
    shown.show?.(on, JD);
    await Promise.resolve();
    expect(fake.cards).toHaveLength(1);
    // Named, then the layer off: forgotten too.
    shown.show?.({ ...on, ma: 100 }, JD);
    shown.pick?.('chicxulub');
    shown.show?.(off, JD);
    shown.show?.(on, JD);
    await Promise.resolve();
    expect(fake.cards).toHaveLength(1);
  });

  it('goes as near as suits the place: a province of lava from higher than a cliff or a crater', async () => {
    const { shown, setCamera } = await loaded({ ...on, ma: 252 });
    for (const [place, distance] of [
      ['norilsk', 1.6],
      ['meishan', 1.25],
    ] as const) {
      shown.pick?.(place);
      expect(setCamera).toHaveBeenLastCalledWith(expect.objectContaining({ distance }));
    }
  });

  it('Given a link to a view already at a place, Then the globe is not turned away from it; as time plays past, it is', async () => {
    const at: ViewState = { ...on, camera: { ...on.camera, distance: 1.25 } };
    const { shown, strikes, timeline } = await loaded(at);
    expect(strikes.flyTo).not.toHaveBeenCalled();
    timeline.playing.mockReturnValue(true);
    shown.show?.(at, JD);
    expect(strikes.flyTo).toHaveBeenCalled();
  });

  it('draws nothing again as the view alone moves', async () => {
    const { shown, drawn } = await loaded(on);
    const before = drawn.length;
    shown.show?.({ ...on, camera: { ...on.camera, distance: 2.5 } }, JD);
    expect(drawn).toHaveLength(before);
  });

  it('plays the requested strike on the journey timeline once its data arrives, without a card', async () => {
    const fake = fakeContext();
    const shown = mountExtinctions(fake.context);
    const impact = { ...on, explore: 'chicxulub' };
    shown.show?.(impact, JD);
    shown.pick?.('watch:chicxulub');
    expect(fake.strikes.playImpact).not.toHaveBeenCalled();
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(impact, JD);
    shown.show?.(impact, JD);
    expect(fake.strikes.playImpact).toHaveBeenCalledOnce();
    expect(fake.cards).toEqual([]);
    expect(document.querySelector('.strike-clock')?.getAttribute('role')).toBe('region');
    expect(document.querySelector('.strike-clock-close')?.textContent).toBe('Deep time');
  });

  it('restores a paused impact at the saved camera and pauses again to open My journey', async () => {
    const { context, strikes, refresh } = fakeContext();
    const shown = mountExtinctions(context);
    const impact = { ...on, explore: 'chicxulub' };
    // A fresh journey link can name the clock before either the feature or the data is ready.
    shown.pick?.('paused:3600');
    shown.show?.(impact, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(impact, JD);
    const clock = document.querySelector<HTMLElement>('.strike-clock');
    expect(clock?.dataset['playing']).toBe('false');
    expect(clock?.querySelector('.strike-clock-when')?.textContent).toBe('1 hour after');
    expect(strikes.flyTo).not.toHaveBeenCalled();
    clock?.querySelector<HTMLButtonElement>('.strike-clock-play')?.click();
    expect(clock?.dataset['playing']).toBe('true');
    document.dispatchEvent(new Event('life-journey'));
    expect(clock?.dataset['playing']).toBe('false');
    clock?.querySelector<HTMLButtonElement>('.strike-clock-close')?.click();
  });

  it('shows the same evidence inline only in the active Chicxulub journey', async () => {
    const { shown, cards, evidence } = await loaded({ ...on, explore: 'chicxulub' });
    shown.pick?.('chicxulub');
    expect(evidence).toHaveBeenCalledOnce();
    expect(cards).toHaveLength(0);
    shown.show?.(on, JD);
    shown.pick?.('chicxulub');
    expect(cards).toHaveLength(1);
    expect(evidence).toHaveBeenCalledWith(
      expect.objectContaining({
        facts: cards[0]?.facts,
        links: cards[0]?.links,
      }),
    );
  });

  it('watches the end-Cretaceous from a place’s story as Chicxulub’s strike, on a clock named for the extinction', async () => {
    const { shown, cards, strikes } = await loaded(on);
    shown.pick?.('nowhere');
    shown.pick?.('deccan-traps');
    const card = cards.at(-1);
    expect(card?.title).toBe('End-Cretaceous extinction');
    card?.action?.run();
    expect(clockTitle()).toBe('The end-Cretaceous, in its own time');
    expect(strikes.playImpact).toHaveBeenCalledWith(expect.objectContaining({ driven: true }));
    expect(strikes.zoomTo).toHaveBeenCalledWith(3.4);
  });

  it('turns the globe to the extinction deep time is near, unless motion is to be less (#1266)', async () => {
    const { strikes } = await loaded({ ...on, ma: 252 });
    expect(strikes.flyTo).toHaveBeenCalledTimes(1);
    expect(strikes.zoomTo).toHaveBeenLastCalledWith(3.2);
    document.body.replaceChildren();
    const still = await loaded({ ...on, ma: 252 }, { lessMotion: true });
    expect(still.strikes.flyTo).not.toHaveBeenCalled();
  });

  it('watches the end-Permian from a place’s story, the traps fuming', async () => {
    const { shown, cards, drawn, strikes } = await loaded({ ...on, ma: 252 });
    shown.pick?.('norilsk');
    cards.at(-1)?.action?.run();
    expect(clockTitle()).toBe('The end-Permian, in its own time');
    expect(strikes.zoomTo).toHaveBeenCalledWith(2.3);
    expect(fumed(drawn)).toMatchObject({ spread: 8.5, fuming: { lava: 0, gas: 0, haze: 0 } });
  });

  it('watches the end-Triassic and the end-Guadalupian from their places, each province fuming (#1201)', async () => {
    const triassic = await loaded({ ...on, ma: 201.5 });
    triassic.shown.pick?.('kuhjoch');
    triassic.cards.at(-1)?.action?.run();
    expect(clockTitle()).toBe('The end-Triassic, in its own time');
    // Centred between its lavas, now on either side of the Atlantic.
    const camp = fumed(triassic.drawn) as { center: { longitude: number }; spread: number };
    expect(camp.spread).toBe(12.1);
    expect(camp.center.longitude).toBeGreaterThan(-25);
    expect(camp.center.longitude).toBeLessThan(-5);
    document.body.replaceChildren();
    const guadalupian = await loaded({ ...on, ma: 259.8 });
    guadalupian.shown.pick?.('emeishan-traps');
    guadalupian.cards.at(-1)?.action?.run();
    expect(clockTitle()).toBe('The end-Guadalupian, in its own time');
    expect(fumed(guadalupian.drawn)).toMatchObject({ spread: 2.7 });
  });

  it('watches the end-Ordovician’s ice and the Late Devonian’s seas from their places (#1202)', async () => {
    const ordovician = await loaded({ ...on, ma: 444 });
    ordovician.shown.pick?.('dobs-linn');
    ordovician.cards.at(-1)?.action?.run();
    expect(clockTitle()).toBe('The end-Ordovician, in its own time');
    expect(ordovician.drawn.at(-1)).toMatchObject({ seas: { ice: 14, anoxia: 0 } });
    // Its oxygen-poor water over 15% of the seafloor, in nine patches (#1230).
    expect(ordovician.drawn.at(-1)).toHaveProperty('patches.length', 9);
    document.body.replaceChildren();
    const devonian = await loaded({ ...on, ma: 372.2 });
    devonian.shown.pick?.('viluy-traps');
    devonian.cards.at(-1)?.action?.run();
    expect(clockTitle()).toBe('The Late Devonian, in its own time');
    expect(devonian.drawn.at(-1)).toMatchObject({ ice: null });
  });

  it('at Slow, hands over to the end-Permian’s clock as deep time plays past it, once', async () => {
    const { shown, timeline } = await loaded({ ...on, ma: 253 });
    timeline.playing.mockReturnValue(true);
    shown.show?.({ ...on, ma: 253 }, JD);
    shown.show?.({ ...on, ma: 251.8 }, JD);
    expect(clockTitle()).toBe('The end-Permian, in its own time');
    shown.show?.({ ...on, ma: 251.7 }, JD);
    expect(document.querySelectorAll('.strike-clock')).toHaveLength(1);
  });

  it('faster, offers it; for a reader who asks for less motion, or while not playing, nothing', async () => {
    const offered = await loaded({ ...on, ma: 253 }, { pace: 'normal' });
    offered.timeline.playing.mockReturnValue(true);
    offered.shown.show?.({ ...on, ma: 253 }, JD);
    offered.shown.show?.({ ...on, ma: 251.8 }, JD);
    expect(document.querySelector('.strike-offer')?.textContent).toBe(
      'Watch the end-Permian in its own time',
    );
    document.body.replaceChildren();
    for (const [options, playing] of [
      [{ lessMotion: true }, true],
      [{}, false],
    ] as const) {
      const still = await loaded({ ...on, ma: 253 }, options);
      still.timeline.playing.mockReturnValue(playing);
      still.shown.show?.({ ...on, ma: 253 }, JD);
      still.shown.show?.({ ...on, ma: 251.8 }, JD);
      expect(document.querySelector('.strike-clock, .strike-offer')).toBeNull();
    }
  });

  it('says so when the places cannot be loaded', async () => {
    const { context } = fakeContext({ failing: true });
    const shown = mountExtinctions(context);
    shown.show?.(on, JD);
    await vi.waitFor(() => {
      shown.show?.(on, JD);
      expect(shown.said?.()).toBe('Could not load the extinctions’ places.');
    });
  });
});
