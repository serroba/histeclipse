import { describe, expect, it, vi } from 'vitest';

import caves from '../../../public/data/caves.json';
import type { CaveMark } from '../../data/caves';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Thing } from '../../ui/told/things';
import type { Capability, FeatureContext } from '../feature';
import { cavesFeature } from '.';

const base = defaultViewState(new Date('2026-01-01T00:00:00Z'));
/** The ice-age span, with Caves on, 64,000 years ago. */
const on: ViewState = {
  ...base,
  ma: 0.064,
  deepScale: 'ice',
  layers: withLayer(base.layers, 'caves', true),
};
const ICE = { ma: 0.064, scale: 'ice' } as const;

/** A context that records what the feature asks of the app (#380): no globe, no page. */
function fakeContext(options: { readonly failing?: boolean } = {}) {
  const drawn: (readonly CaveMark[] | null)[] = [];
  const cards: MarkerCardContent[] = [];
  const refresh = vi.fn();
  const notify = vi.fn();
  let view = on;
  const change = vi.fn((next: (state: ViewState) => ViewState) => {
    view = next(view);
  });
  const setCamera = vi.fn();
  let told = false;
  const context = {
    base: '/',
    fetchJson: () =>
      options.failing === true
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(new Response(JSON.stringify(caves))),
    globe: {
      addLayer: () => ({ update: (input: readonly CaveMark[] | null) => drawn.push(input) }),
    },
    notify,
    cards: {
      tell: (_by: string, thing: Thing | null) => {
        told = thing !== null;
        if (thing !== null && 'card' in thing) cards.push(thing.card);
      },
    },
    camera: { setCamera },
    timeline: { playing: () => false },
    change,
    refresh,
  } as unknown as FeatureContext<Capability>;
  return { context, drawn, cards, refresh, notify, setCamera, view: () => view, told: () => told };
}

async function loaded() {
  const fake = fakeContext();
  const shown = cavesFeature.mount(fake.context, fake.context);
  shown.deep?.(on, ICE);
  await vi.waitFor(() => {
    expect(fake.refresh).toHaveBeenCalled();
  });
  return { ...fake, shown, chip: shown.deep?.(on, ICE) };
}

describe('the caves as a feature (#1493)', () => {
  it('has its chip in the deep-time bar, and is offered on the ice-age span only, off until turned on', () => {
    expect(cavesFeature.deepChip).toEqual({ label: 'Caves', why: 'caves' });
    const { context, drawn } = fakeContext();
    const shown = cavesFeature.mount(context, context);
    const off = { ...on, layers: base.layers };
    expect(shown.deep?.(off, ICE)).toEqual({ offered: true, on: false, note: null });
    expect(shown.deep?.(off, { ma: 150, scale: 'all' })).toEqual({
      offered: false,
      on: false,
      note: null,
    });
    expect(shown.deep?.(on, null)).toBeNull();
    expect(drawn).toEqual([null, null, null]);
  });

  it('watches where the view is while it shows, and not otherwise', () => {
    const near = { ...on, camera: { ...on.camera, distance: 1.1 } };
    expect(cavesFeature.watches(near)).toEqual([near.camera]);
    expect(cavesFeature.watches({ ...near, deepScale: 'all' })).toEqual([null]);
    expect(cavesFeature.watches({ ...near, ma: null })).toEqual([null]);
  });

  it('says it is loading, then marks the caves growing then, with the source', async () => {
    const { context } = fakeContext();
    const first = cavesFeature.mount(context, context).deep?.(on, ICE);
    expect(first?.note).toEqual(['Caves: loading…']);
    const { drawn, chip } = await loaded();
    expect(chip?.on).toBe(true);
    const marks = drawn.at(-1) ?? [];
    expect(marks.length).toBeGreaterThan(5);
    const text = (chip?.note ?? [])
      .map((part) => (typeof part === 'string' ? part : 'text' in part ? part.text : ''))
      .join('');
    expect(text).toMatch(/^Caves: \d+ of \d+ with a speleothem growing now/);
    expect(text).toContain('SISALv3');
  });

  it('Given a cave tapped, Then the view flies to it, its story says how it was dated, and the method’s leads back (#1485)', async () => {
    const { drawn, cards, shown, setCamera, view, told } = await loaded();
    const mark = (drawn.at(-1) ?? []).find((each) =>
      each.growing.some((speleothem) => speleothem.dates['u-th'] !== undefined),
    );
    if (mark === undefined) throw new Error('no cave dated by U–Th growing then');
    shown.pick?.(String(mark.cave.id));
    expect(setCamera).toHaveBeenCalledExactlyOnceWith({ target: mark.point, distance: 1.06 });
    const card = cards.at(-1);
    expect(card?.title).toBe(mark.cave.name);
    expect(card?.facts[0]?.[1]).toMatch(/^A cave with /);
    expect(card?.facts[1]?.[0]).toMatch(/\(growing then\)$/);
    const step = card?.related?.find(
      (each) => each.label === 'How was this dated? Uranium-series (U–Th)',
    );
    step?.run();
    const method = cards.at(-1);
    expect(method?.facts).toContainEqual([
      'As the source puts it',
      expect.stringMatching(/^[\d,]+ uranium–thorium dates in its age models \(SISALv3\)$/),
    ]);
    method?.related?.at(-1)?.run();
    expect(cards.at(-1)?.title).toBe(mark.cave.name);
    shown.pick?.('no-such-cave');
    expect(cards.at(-1)?.title).toBe(mark.cave.name);
    // Let go as the view draws back from it.
    shown.show?.(view(), 2451545);
    expect(told()).toBe(true);
    shown.show?.({ ...view(), camera: { ...view().camera, distance: 2 } }, 2451545);
    expect(told()).toBe(false);
  });

  it('Given only what radiocarbon dated, asked from a cave’s method card, Then only its caves, said so (#1485)', async () => {
    const { drawn, cards, shown, view, told } = await loaded();
    const mark = (drawn.at(-1) ?? [])[0];
    if (mark === undefined) throw new Error('no cave growing then');
    shown.pick?.(String(mark.cave.id));
    cards.at(-1)?.related?.[0]?.run();
    const only = cards.at(-1)?.related?.[0];
    expect(only?.label).toMatch(/^Show only what .+ dated$/);
    only?.run();
    const dated = { ...on, dated: 'radiocarbon' as const };
    expect(view().dated).not.toBeNull();
    // Seen from above, among the others it dated.
    expect(told()).toBe(false);
    expect(view().camera.distance).toBeGreaterThan(3);
    const chip = shown.deep?.(dated, ICE);
    const marks = drawn.at(-1) ?? [];
    expect(marks.length).toBeLessThan((drawn.at(-2) ?? []).length);
    for (const each of marks)
      for (const speleothem of each.growing) expect(speleothem.dates.radiocarbon).toBeDefined();
    const words = (chip?.note ?? [])
      .map((part) => (typeof part === 'string' ? part : 'text' in part ? part.text : ''))
      .join('');
    expect(words).toMatch(/Only the caves dated by Radiocarbon: \d+ in all\. Show every cave$/);
  });

  it('says so when the caves cannot be loaded', async () => {
    const { context, notify } = fakeContext({ failing: true });
    const shown = cavesFeature.mount(context, context);
    shown.deep?.(on, ICE);
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('Could not load the caves: offline');
    });
    expect(shown.deep?.(on, ICE)?.note).toEqual(['Caves: could not load.']);
  });
});
