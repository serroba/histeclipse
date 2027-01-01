import { describe, expect, it, vi } from 'vitest';

import telescopes from '../../../public/data/telescopes.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import type { Capability, FeatureContext } from '../feature';
import type { Thing } from '../../ui/told/things';
import { groundModel, type HeldSite } from './groundModelLayer';
import type { TelescopeMark } from './telescopeMarks';
import { telescopesFeature } from '.';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'telescopes', true) };
const inYear = (year: number): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
});
const JD = 2451545;

/** A context that records what the feature asks of the app (#380): no globe, no page. */
function fakeContext(failing = false) {
  const drawn: (readonly TelescopeMark[] | null)[] = [];
  const sites: (HeldSite | null)[] = [];
  const change = vi.fn();
  const told: (Thing | null)[] = [];
  const refresh = vi.fn();
  const notify = vi.fn();
  const context = {
    base: '/',
    fetchJson: () =>
      failing
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(new Response(JSON.stringify(telescopes))),
    globe: {
      // The marks first, then the model at a site (#864).
      addLayer: (factory: unknown) =>
        factory === groundModel
          ? { update: (input: HeldSite | null) => sites.push(input) }
          : { update: (input: readonly TelescopeMark[] | null) => drawn.push(input) },
    },
    change,
    notify,
    cards: { tell: (_: string, thing: Thing | null) => told.push(thing) },
    timeline: { travelling: () => true },
    refresh,
  } as unknown as FeatureContext<Capability>;
  return { context, drawn, sites, told, refresh, notify, change };
}

async function loaded(year: number) {
  const fake = fakeContext();
  const shown = telescopesFeature.mount(fake.context, fake.context);
  shown.show?.(inYear(year), JD);
  await vi.waitFor(() => {
    expect(fake.refresh).toHaveBeenCalled();
  });
  shown.show?.(inYear(year), JD);
  return { ...fake, shown };
}

describe('the Telescopes layer as a feature (#848)', () => {
  it('is shown again when the layers, the view or deep time change', () => {
    expect(telescopesFeature.watches(on)).toEqual([on.layers, on.mode, on.ma, on.on]);
  });

  it('draws nothing and says nothing while its layer is off', () => {
    const { context, drawn } = fakeContext();
    const shown = telescopesFeature.mount(context, context);
    shown.show?.(off, JD);
    expect(drawn).toEqual([null]);
    expect(shown.said?.()).toBeNull();
  });

  it('says it is loading, then marks the year’s telescopes, even as the years play', async () => {
    const { drawn, shown } = await loaded(1950);
    expect(drawn.at(-1)?.map((mark) => mark.key)).toContain('hale');
    expect(shown.said?.()).toMatch(/great telescopes on the ground working in 1950/);
    // The same year again changes nothing.
    const before = drawn.length;
    shown.show?.(inYear(1950), JD);
    expect(drawn).toHaveLength(before);
  });

  it('flies to a telescope on a tap, and tells of it there, the others on its site a step away', async () => {
    const { told, shown, change } = await loaded(2026);
    const changed = (): ViewState =>
      (change.mock.calls.at(-1)?.[0] as (state: ViewState) => ViewState)(inYear(2026));
    shown.pick?.('keck+subaru');
    expect(changed().on).toEqual({ kind: 'site', id: 'keck' });
    shown.show?.(changed(), JD);
    const keck = told.at(-1);
    if (!keck || !('card' in keck)) throw new Error('nothing told');
    expect(keck.card.title).toBe('Keck Observatory');
    // The camera is on it: put away, its name stays.
    expect(keck.stays).toBe(true);
    expect(keck.card.related?.map(({ label }) => label)).toEqual([
      'Subaru Telescope',
      'All telescopes',
    ]);
    keck.card.related?.[0]?.run();
    expect(changed().on).toEqual({ kind: 'site', id: 'subaru' });
    keck.card.related?.[1]?.run();
    expect(changed().list).toBe('telescopes');
    // Shown again there, it is told of once.
    const before = told.length;
    shown.show?.({ ...inYear(2026), on: { kind: 'site', id: 'keck' } }, JD);
    expect(told).toHaveLength(before);
    shown.show?.(inYear(2026), JD);
    expect(told.at(-1)).toBeNull();
    const asked = change.mock.calls.length;
    shown.pick?.('no-such-telescope');
    expect(change).toHaveBeenCalledTimes(asked);
  });

  it('tells the reader when the telescopes cannot load, waits on its chip, and tries again from there (#762)', async () => {
    const { context, notify, drawn } = fakeContext(true);
    const shown = telescopesFeature.mount(context, context);
    shown.show?.(inYear(2000), JD);
    expect(shown.load?.()).toEqual({ state: 'loading' });
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('Could not load the telescopes: offline');
    });
    shown.show?.(inYear(2001), JD);
    expect(shown.said?.()).toBe('Could not load the telescopes.');
    expect(drawn).toHaveLength(0);
    expect(notify).toHaveBeenCalledOnce();
    const failed = shown.load?.();
    if (failed?.state !== 'failed') throw new Error('expected a failed load');
    failed.retry();
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledTimes(2);
    });
  });

  it('Given the view at Keck, Then Keck stands there with Subaru beside it (#864)', async () => {
    const { shown, sites } = await loaded(2026);
    shown.show?.({ ...inYear(2026), on: { kind: 'site' as const, id: 'keck' } }, JD);
    const at = sites.at(-1);
    expect(at?.held.id).toBe('keck');
    expect(at?.near.map(({ id }) => id).sort()).toEqual(['keck', 'subaru']);
    shown.show?.({ ...inYear(2026), on: { kind: 'craft' as const, id: 'd01093' } }, JD);
    expect(sites.at(-1)).toBeNull();
  });
});
