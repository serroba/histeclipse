import { describe, expect, it, vi } from 'vitest';

import details from '../../../public/data/volcano-details.json';
import volcanoes from '../../../public/data/volcanoes.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import type { MarkerCardContent } from '../../ui/markerCard';
import { RESTING, type Capability, type FeatureContext } from '../feature';
import type { Thing } from '../../ui/told/things';
import { mountVolcanoes } from './body';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'volcanoes', true) };
/** The year Tambora erupted. */
const in1815: ViewState = { ...on, time: moveToYear(on.time, astronomicalYear(1815)) };
const JD = 2451545;

/** A context that records what the feature asks of the app (#380): no globe, no page. */
function fakeContext(options: { readonly failing?: boolean; readonly travelling?: boolean } = {}) {
  const drawn: unknown[] = [];
  const cards: MarkerCardContent[] = [];
  const refresh = vi.fn();
  const notify = vi.fn();
  const calibrated = vi.fn();
  const changes: ((state: ViewState) => ViewState)[] = [];
  const setCamera = vi.fn();
  let told = false;
  const context = {
    base: '/',
    fetchJson: (url: string) =>
      options.failing === true
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(
            new Response(JSON.stringify(url.endsWith('details.json') ? details : volcanoes)),
          ),
    globe: { addLayer: () => ({ update: (input: unknown) => drawn.push(input) }) },
    notify,
    cards: {
      tell: (_by: string, thing: Thing | null) => {
        told = thing !== null;
        if (thing !== null && 'card' in thing) cards.push(thing.card);
      },
    },
    camera: { setCamera },
    timeline: { travelling: () => options.travelling === true },
    radiocarbon: {
      curves: () => Promise.resolve({ curves: { intcal20: 'north', shcal20: 'south' } }),
    },
    datingCard: { open: calibrated },
    change: (update: (state: ViewState) => ViewState) => {
      changes.push(update);
      update(in1815);
    },
    refresh,
  } as unknown as FeatureContext<Capability>;
  return {
    context,
    drawn,
    cards,
    refresh,
    notify,
    calibrated,
    changes,
    setCamera,
    told: () => told,
  };
}

/** A volcano's card, by its eruptions near the year: picked, and its summary in. */
async function cardFor(
  year: number,
  which: (marks: readonly { volcano: { number: number; name: string } }[]) => number | undefined,
) {
  const { context, drawn, cards, refresh, calibrated, changes, setCamera, told } = fakeContext();
  const shown = mountVolcanoes(context);
  const state: ViewState = { ...on, time: moveToYear(on.time, astronomicalYear(year)) };
  shown.show?.(state, JD);
  await vi.waitFor(() => {
    expect(refresh).toHaveBeenCalled();
  });
  shown.show?.(state, JD);
  const marks = drawn.at(-1) as readonly { volcano: { number: number; name: string } }[];
  const number = which(marks);
  if (number === undefined) throw new Error('no such volcano that year');
  shown.pick?.(String(number));
  return { cards, calibrated, changes, setCamera, told };
}

/** Shown once the eruptions have loaded. */
async function loaded(context: FeatureContext<Capability>, refresh: ReturnType<typeof vi.fn>) {
  const shown = mountVolcanoes(context);
  shown.show?.(in1815, JD);
  await vi.waitFor(() => {
    expect(refresh).toHaveBeenCalled();
  });
  shown.show?.(in1815, JD);
  return shown;
}

describe('the volcanoes, the feature’s body', () => {
  it('draws nothing and says nothing while its layer is off', () => {
    const { context, drawn } = fakeContext();
    const shown = mountVolcanoes(context);
    shown.show?.(off, JD);
    expect(drawn).toEqual([null]);
    expect(shown.said?.()).toBeNull();
  });

  it('rests while the reader travels through the years', () => {
    const { context, drawn } = fakeContext({ travelling: true });
    const shown = mountVolcanoes(context);
    shown.show?.(in1815, JD);
    expect(drawn).toEqual([null]);
    expect(shown.said?.()).toBe(RESTING);
  });

  it('says it is loading, then marks the year’s eruptions, Tambora among them', async () => {
    const { context, drawn, refresh } = fakeContext();
    const shown = mountVolcanoes(context);
    shown.show?.(in1815, JD);
    expect(shown.said?.()).toBe('Loading the eruptions…');
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(1);
    });
    shown.show?.(in1815, JD);
    const marks = drawn[0] as readonly { volcano: { name: string } }[];
    expect(marks.some(({ volcano }) => volcano.name === 'Tambora')).toBe(true);
    expect(shown.said?.()).toMatch(/1815/);
    // Another moment of the same year draws nothing new.
    shown.show?.(in1815, JD + 0.5);
    expect(drawn).toHaveLength(1);
  });

  it('flies to a volcano and tells of it in the corner, then again with its summary once that loads', async () => {
    const { context, drawn, cards, refresh, setCamera } = fakeContext();
    const shown = await loaded(context, refresh);
    const marks = drawn[0] as readonly { volcano: { number: number; name: string } }[];
    const tambora = marks.find(({ volcano }) => volcano.name === 'Tambora');
    if (tambora === undefined) throw new Error('no Tambora');
    shown.pick?.(String(tambora.volcano.number));
    expect(cards).toHaveLength(1);
    expect(setCamera).toHaveBeenCalledExactlyOnceWith({
      target: { latitude: -8.25, longitude: 118 },
      distance: 1.06,
    });
    await vi.waitFor(() => {
      expect(cards).toHaveLength(2);
    });
    shown.pick?.('no-such-volcano');
    expect(cards).toHaveLength(2);
  });

  it('Given the view gone from it, Then its summary arriving late does not tell of it again', async () => {
    const { context, drawn, cards, refresh, told } = fakeContext();
    const shown = await loaded(context, refresh);
    const marks = drawn[0] as readonly { volcano: { number: number } }[];
    const first = marks[0];
    if (first === undefined) throw new Error('no eruption');
    shown.pick?.(String(first.volcano.number));
    shown.show?.({ ...in1815, focus: 'mars' }, JD);
    expect(told()).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(cards).toHaveLength(1);
  });

  it('Given Tambora in 1815, Then its card says how the eruption was dated, and the method’s card leads back (#1485)', async () => {
    const { cards } = await cardFor(
      1815,
      (marks) => marks.find(({ volcano }) => volcano.name === 'Tambora')?.volcano.number,
    );
    const step = cards[0]?.related?.[0];
    expect(step?.label).toBe('How was this dated? Written or seen at the time');
    step?.run();
    const method = cards.at(-1);
    expect(method?.title).toBe('How was this dated? Written or seen at the time');
    expect(method?.facts).toContainEqual([
      'As the source puts it',
      'Observations: Reported (Smithsonian Global Volcanism Program)',
    ]);
    // The summary arriving now leaves the method’s card open, not the volcano’s.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(cards.at(-1)?.title).toBe(method?.title);
    method?.related?.at(-1)?.run();
    expect(cards.at(-1)?.title).toBe('Tambora');
    // Back, with the summary that loaded while the method's card was open.
    expect(cards.at(-1)?.note).not.toBe('Loading its summary…');
  });

  it('Given an eruption dated by radiocarbon, Then its method’s card carries an age across the hemisphere’s curve (#1485)', async () => {
    // The first eruption in the file that the GVP dates by calibrated radiocarbon.
    const calibratedAt = volcanoes.evidence.indexOf('Isotopic: 14C (calibrated)');
    const radiocarbon = volcanoes.eruptions.find((row) => row[7] === calibratedAt);
    const [number, year] = radiocarbon ?? [];
    if (number === undefined || year === undefined)
      throw new Error('no radiocarbon-dated eruption');
    const { cards, calibrated } = await cardFor(year, () => number);
    const step = cards[0]?.related?.find((each) => each.label.endsWith('Radiocarbon'));
    step?.run();
    cards.at(-1)?.action?.run();
    await vi.waitFor(() => {
      expect(calibrated).toHaveBeenCalledOnce();
    });
    const volcano = volcanoes.volcanoes.find((each) => each.number === number);
    expect(calibrated).toHaveBeenCalledWith(
      ...((volcano?.latitude ?? 0) < 0 ? ['south', 'SHCal20'] : ['north', 'IntCal20']),
    );
  });

  it('Given Tatun in 648, When the reader asks for only what U–Th dated, Then the view says so (#1485)', async () => {
    const { cards, changes, setCamera, told } = await cardFor(
      648,
      (marks) =>
        marks.find(({ volcano }) => volcano.name === 'Tatun Volcanic Group')?.volcano.number,
    );
    cards[0]?.related?.find((each) => each.label.endsWith('(U–Th)'))?.run();
    const only = cards.at(-1)?.related?.[0];
    expect(only?.label).toBe('Show only what Uranium-series (U–Th) dated');
    only?.run();
    expect(changes.some((update) => update(on).dated === 'u-th')).toBe(true);
    // The view rises from it, to where the others that U–Th dated are seen.
    expect(told()).toBe(false);
    expect((setCamera.mock.lastCall?.[0] as ViewState['camera']).distance).toBeGreaterThan(3);
  });

  it('Given only what U–Th dated, Then only its eruptions are marked, it says so, and offers them all again (#1485)', async () => {
    const { context, drawn, refresh, changes } = fakeContext();
    const shown = mountVolcanoes(context);
    expect(shown.action?.()).toBeNull();
    const in648: ViewState = {
      ...on,
      time: moveToYear(on.time, astronomicalYear(648)),
      dated: 'u-th',
    };
    shown.show?.(in648, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(in648, JD);
    const marks = drawn.at(-1) as readonly {
      volcano: { name: string };
      eruptions: readonly { evidence: string }[];
    }[];
    expect(marks.map(({ volcano }) => volcano.name)).toContain('Tatun Volcanic Group');
    expect(
      new Set(marks.flatMap(({ eruptions }) => eruptions.map((each) => each.evidence))),
    ).toEqual(new Set(['Isotopic: Uranium-series']));
    expect(shown.said?.()).toContain('Only eruptions dated by Uranium-series (U–Th): 31');
    const every = shown.action?.();
    expect(every?.label).toBe('Show every eruption again');
    every?.run();
    expect(changes[0]?.(in648).dated).toBeNull();
  });

  it('says so when the eruptions cannot be loaded, waits on its chip, and tries again from there (#762)', async () => {
    const { context, notify } = fakeContext({ failing: true });
    const shown = mountVolcanoes(context);
    shown.show?.(in1815, JD);
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('Could not load the eruptions: offline');
    });
    shown.show?.(in1815, JD);
    expect(shown.said?.()).toBe('Could not load the eruptions.');
    expect(notify).toHaveBeenCalledOnce();
    const failed = shown.load?.();
    if (failed?.state !== 'failed') throw new Error('expected a failed load');
    failed.retry();
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledTimes(2);
    });
  });
});
