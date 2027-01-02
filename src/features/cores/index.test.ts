import { describe, expect, it, vi } from 'vitest';

import served from '../../../public/data/cores.json';
import profiles from '../../../public/data/core-profiles.json';
import type { CoreMark } from '../../data/cores';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Thing } from '../../ui/told/things';
import type { Capability, FeatureContext } from '../feature';
import { coresDated, coresFeature } from '.';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'cores', true) };
/** 1963: the bomb tests' caesium-137 peaks. */
const bombs: ViewState = { ...on, time: moveToYear(on.time, astronomicalYear(1963)) };
const JD = 2451545;

/** A context that records what the feature asks of the app (#380): no globe, no page. */
function fakeContext(options: { readonly failing?: boolean; readonly noProfiles?: boolean } = {}) {
  const drawn: (readonly CoreMark[] | null)[] = [];
  const cards: MarkerCardContent[] = [];
  const refresh = vi.fn();
  const setCamera = vi.fn();
  let told = false;
  let view: ViewState = bombs;
  const change = vi.fn((next: (state: ViewState) => ViewState) => {
    view = next(view);
  });
  const context = {
    base: '/',
    fetchJson: (url: string) =>
      options.failing === true ||
      (options.noProfiles === true && url.endsWith('core-profiles.json'))
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(
            new Response(JSON.stringify(url.endsWith('core-profiles.json') ? profiles : served)),
          ),
    globe: {
      addLayer: () => ({ update: (marks: readonly CoreMark[] | null) => drawn.push(marks) }),
    },
    notify: vi.fn(),
    cards: {
      tell: (_by: string, thing: Thing | null) => {
        told = thing !== null;
        if (thing !== null && 'card' in thing) cards.push(thing.card);
      },
    },
    camera: { setCamera },
    timeline: { travelling: () => false },
    refresh,
    change,
  } as unknown as FeatureContext<Capability>;
  return { context, drawn, cards, refresh, setCamera, view: () => view, told: () => told };
}

async function loaded(state: ViewState, options: { readonly noProfiles?: boolean } = {}) {
  const fake = fakeContext(options);
  const shown = coresFeature.mount(fake.context, fake.context);
  shown.show?.(state, JD);
  await vi.waitFor(() => {
    expect(fake.refresh).toHaveBeenCalled();
  });
  shown.show?.(state, JD);
  return { ...fake, shown };
}

describe('the sediment cores as a feature (#1502)', () => {
  it('is shown again when the layers, deep time or the dating method change and, while on, as the view moves', () => {
    const near = { ...on, camera: { ...on.camera, distance: 1.1 } };
    expect(coresFeature.watches(near)).toEqual([on.layers, on.ma, on.dated, near.camera]);
    expect(coresFeature.watches({ ...near, ma: 66 }).at(-1)).toBeNull();
    expect(coresFeature.picks).toBe('core');
  });

  it('draws and says nothing while its layer is off, or in deep time', () => {
    const { context, drawn } = fakeContext();
    const shown = coresFeature.mount(context, context);
    shown.show?.(off, JD);
    shown.show?.({ ...on, ma: 100 }, JD);
    expect(drawn).toEqual([null]);
    expect(shown.said?.()).toBeNull();
    expect(shown.action?.()).toBeNull();
  });

  it('says it is loading, then marks the cores holding 1963, ringing those its fallout peaks in', async () => {
    const fake = fakeContext();
    const shown = coresFeature.mount(fake.context, fake.context);
    shown.show?.(bombs, JD);
    expect(shown.said?.()).toBe('Loading the sediment cores…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(bombs, JD);
    shown.show?.(bombs, JD);
    const marks = fake.drawn.at(-1) ?? [];
    expect(marks.length).toBeGreaterThan(1000);
    expect(marks.filter((mark) => mark.peak === '1963').length).toBeGreaterThan(300);
    expect(shown.said?.()).toMatch(
      /^[\d,]+ sediment cores hold mud laid down in 1963, dated by lead-210 and caesium-137\. In [\d,]+ of them, the caesium-137 of the peak of the bomb tests marks this year\.$/,
    );
    expect(fake.drawn.filter((each) => each !== null)).toHaveLength(1);
  });

  it('Given a core tapped, Then the view flies to it and tells of it, with its drawing, how it was dated, and only what that dated', async () => {
    const { shown, drawn, cards, view, setCamera, told } = await loaded(bombs);
    const butrint = (drawn.at(-1) ?? []).find(
      (mark) => mark.core.peaks['1963'] !== undefined && mark.core.rate !== null,
    );
    if (butrint === undefined) throw new Error('no core with a marker and a rate');
    shown.pick?.(String(butrint.index));
    expect(setCamera).toHaveBeenCalledExactlyOnceWith({ target: butrint.point, distance: 1.05 });
    await vi.waitFor(() => {
      expect(cards).toHaveLength(2);
    });
    const card = cards.at(-1);
    expect(card?.title).toBe(butrint.core.name);
    expect(card?.model?.caption).toMatch(/not the measured profile/);
    expect(card?.links.map((link) => link.href)).toContain(
      'https://doi.org/10.1594/PANGAEA.931493',
    );
    card?.related?.find((step) => step.label.endsWith('Lead-210 and caesium-137'))?.run();
    const method = cards.at(-1);
    expect(method?.title).toBe('How was this dated? Lead-210 and caesium-137');
    method?.related?.[0]?.run();
    expect(view().dated).toBe('pb210-cs137');
    // From above, where the others it dated are seen.
    expect(told()).toBe(false);
    expect(view().camera.distance).toBeGreaterThan(3);
    shown.pick?.('99999');
    expect(cards.at(-1)).toBe(method);
  });

  it('Given a core with a measured profile, Then its card says what was measured and draws it (#1657)', async () => {
    const { shown, cards } = await loaded(bombs);
    const index = served.cores.findIndex((core) => core.name === 'Trondheimsfjord');
    shown.pick?.(String(index));
    await vi.waitFor(() => {
      expect(cards).toHaveLength(2);
    });
    const card = cards.at(-1);
    expect(card?.facts.find(([name]) => name === 'Measured')?.[1]).toMatch(
      /^17 depths: excess lead-210 as the table gives it, and caesium-137, in Bq\/kg, with their errors \(.+, the supplement's table, core MC 99-1\)$/,
    );
    expect(card?.links[0]?.href).toBe('https://doi.org/10.5194/cp-10-305-2014');
    expect(card?.model?.caption).toMatch(/The dots are measured/);
    expect(card?.model?.caption).not.toMatch(/not the measured profile/);
  });

  it('Given the profiles cannot be loaded, Then the core is told of without them', async () => {
    const { shown, cards } = await loaded(bombs, { noProfiles: true });
    const index = served.cores.findIndex((core) => core.name === 'Trondheimsfjord');
    shown.pick?.(String(index));
    await vi.waitFor(() => {
      expect(cards).toHaveLength(2);
    });
    for (const { facts } of cards) expect(facts.some(([name]) => name === 'Measured')).toBe(false);
  });

  it('Given a dating method picked, Then by lead-210 and caesium-137 every core, by another none, said so, and every core again', async () => {
    const { shown, drawn, view } = await loaded(bombs);
    shown.show?.({ ...bombs, dated: 'pb210-cs137' }, JD);
    expect((drawn.at(-1) ?? []).length).toBeGreaterThan(1000);
    expect(shown.said?.()).toMatch(
      / Only the records dated by Lead-210 and caesium-137: every core here\.$/,
    );
    shown.show?.({ ...bombs, dated: 'u-th' }, JD);
    expect(drawn.at(-1)).toEqual([]);
    expect(shown.said?.()).toBe(
      'None of the cores is dated by Uranium-series (U–Th): each is dated by lead-210 and caesium-137.',
    );
    const again = shown.action?.();
    expect(again?.label).toBe('Show every core again');
    again?.run();
    expect(view().dated).toBeNull();
  });

  it('says so when the cores cannot be loaded', async () => {
    const { context, refresh } = fakeContext({ failing: true });
    const shown = coresFeature.mount(context, context);
    shown.show?.(bombs, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(bombs, JD);
    expect(shown.said?.()).toBe('Could not load the sediment cores.');
  });

  it('names what a method shows of the cores', () => {
    expect(coresDated(null)).toEqual({ show: true, said: null });
  });
});
