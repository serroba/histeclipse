// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ownJson from '../../../public/data/forest-loss/index.json' with { type: 'json' };
import { CAUSES, ForestLossSchema } from '../../data/forestLoss';
import type { ForestView } from '../../data/forestLossViews';
import type { PackedMonth } from '../../globe/packedMaps';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { loadImage } from '../../util/loadImage';
import type { FeatureContext } from '../feature';
import { mountForestLoss } from './body';
import { CAUSE_COLOURS, causeSwatches, forestColours, lossStops } from './colours';
import { forestKey } from './key';
import { forestBrief, placeWords, yearMapped } from './said';
import { forestLossFeature } from '.';

vi.mock('../../util/loadImage', () => ({ loadImage: vi.fn() }));
beforeEach(() => {
  vi.mocked(loadImage).mockImplementation(() =>
    Promise.resolve({ width: 1440, height: 720 } as HTMLImageElement),
  );
  // Every place on the map: a quarter of the forest lost, or, as a cause, logging in half of it.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      ({
        drawImage: vi.fn(),
        getImageData: () => ({ data: new Uint8ClampedArray(1440 * 720 * 4).fill(124) }),
      }) as unknown as CanvasRenderingContext2D,
  );
});
afterEach(() => vi.restoreAllMocks());

const spell = v.parse(ForestLossSchema, ownJson);

describe('the colours of forest loss (#503)', () => {
  const colours = (view: ForestView, bytes: readonly (readonly number[])[]) => {
    const made = forestColours(view)(new Uint8ClampedArray(bytes.flat()));
    return bytes.map((_, at) => [...made.slice(at * 4, at * 4 + 4)]);
  };

  it('Given standing forest, Then it is green, and goes to red as it is lost; no forest is clear', () => {
    const [none, standing, half, all] = colours('lost', [
      [0, 0, 0, 255],
      [1, 1, 1, 255],
      [179, 179, 179, 255],
      [253, 253, 253, 255],
    ]);
    expect(none).toEqual([0, 0, 0, 0]);
    expect(standing).toEqual([22, 84, 58, 175]);
    expect(half?.slice(0, 3)).toEqual([151, 25, 44]);
    expect(all?.slice(0, 3)).toEqual([150, 24, 44]);
    // One year takes the last colour at a far smaller share.
    expect(colours('years', [[80, 80, 80, 255]])[0]?.slice(0, 3)).toEqual([150, 24, 44]);
    expect(lossStops[0]).toBe('rgb(22 84 58)');
  });

  it('Given a cause, Then its colour, fainter where it leads by less', () => {
    const [fire, faint, none] = colours('cause', [
      [150, 248, 0, 255],
      [150, 124, 0, 255],
      [0, 0, 0, 255],
    ]);
    expect(fire).toEqual([...CAUSE_COLOURS.wildfire, 240]);
    expect(faint).toEqual([...CAUSE_COLOURS.wildfire, 175]);
    expect(none).toEqual([0, 0, 0, 0]);
    expect(causeSwatches.map(([cause]) => cause)).toEqual(CAUSES);
  });
});

/** A map of one square: its first two bytes. */
const map = (first: number, second = 0) => ({
  width: 1,
  height: 1,
  data: new Uint8ClampedArray([first, second, 0, 255]),
});

describe('what is said of forest loss (#503)', () => {
  it('Given all the years, or their causes, Then what the map is of', () => {
    expect(forestBrief(spell, 'lost', 2010)?.short).toBe('the forest lost from 2001 to 2025');
    expect(forestBrief(spell, 'lost', 2010)?.full).toContain('Some of it has grown back since');
    expect(forestBrief(spell, 'cause', 2010)?.short).toContain('farming in the tropics');
    expect(forestBrief(spell, 'cause', 2010)?.full).toMatch(/from 2001 to 2025/);
    expect(forestBrief(spell, 'lost', 2000)).toBeNull();
  });

  it('Given a year, Then that year’s loss, and whose it is after the record', () => {
    expect(forestBrief(spell, 'years', 2016)?.short).toBe('the forest lost in 2016');
    expect(forestBrief(spell, 'years', 2016)?.full).toMatch(/older method.*later ones\.$/);
    expect(forestBrief(spell, 'years', 2026)?.short).toBe('the forest lost in 2025');
    expect(forestBrief(spell, 'years', 2026)?.full).toMatch(/ends in 2025\.$/);
    expect([2000, 2001, 2026].map((year) => yearMapped(spell, year))).toEqual([null, 2001, 2025]);
  });

  it('Given a place, Then the share of its forest lost, and that some may be back', () => {
    const at = { latitude: -10, longitude: -55 };
    const lost = placeWords(map(127), spell, 'lost', at);
    expect(lost).toMatch(/^Of the forest here in 2000, about 25% was lost from 2001 to 2025\./);
    expect(lost).toContain('may have grown back');
    expect(placeWords(map(51), spell, 2016, at)).toContain('about 3.9% was lost in 2016.');
    expect(placeWords(map(51), spell, 2016, at)).not.toContain('grown back');
    expect(placeWords(map(5), spell, 2016, at)).toContain('less than 0.1% was lost');
    expect(placeWords(map(1), spell, 'lost', at)).toContain('none was lost from 2001 to 2025.');
    expect(placeWords(map(0), spell, 'lost', at)).toBe(
      'There was little or no forest here in 2000.',
    );
  });

  it('Given a place’s cause, Then what took most of it, and in how much of the square', () => {
    const at = { latitude: 60, longitude: 100 };
    const fire = placeWords(map(150, 186), spell, 'cause', at);
    expect(fire).toMatch(/^Most of the forest lost here from 2001 to 2025 went to wildfire\./);
    expect(fire).toContain('about 75% of the square kilometres where any was lost');
    expect(placeWords(map(0), spell, 'cause', at)).toContain('names no cause here');
  });
});

const off = defaultViewState(new Date('2026-12-27T12:00:00Z'));
const on: ViewState = {
  ...off,
  mode: 'globe',
  ma: null,
  layers: withLayer(off.layers, 'forestLoss', true),
};
const as = (forest: ForestView, year: number): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
  forest,
});
const JD = 2451545;
const location = { latitude: 0, longitude: 20 } as ViewState['location'];

/** Earth's release as published, or out of reach until it is back. */
function mounted(earth = { up: true }, travelling = () => false) {
  const update = vi.fn<(packed: PackedMonth | null) => void>();
  const setEvenLight = vi.fn();
  const change = vi.fn<(to: (state: ViewState) => ViewState) => void>();
  const asked: string[] = [];
  const added: HTMLElement[] = [];
  const fetchJson = (url: string): Promise<Response> => {
    asked.push(url);
    if (!url.startsWith('https://'))
      return Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8')));
    if (!earth.up) return Promise.reject(new Error('offline'));
    const file = url.slice(url.lastIndexOf('/') + 1);
    const kept = file.endsWith('.json') ? file : '2025.webp';
    const body = readFileSync(`e2e/fixtures/forest-loss/${kept}`);
    return Promise.resolve(new Response(new Uint8Array(body)));
  };
  const context = {
    base: '/',
    fetchJson,
    globe: { addLayer: () => ({ update }) },
    evenLight: { setEvenLight },
    overPage: { add: (root: HTMLElement) => added.push(root) },
    timeline: { travelling },
    refresh: vi.fn(),
    notify: vi.fn(),
    change,
  } as unknown as FeatureContext<'evenLight' | 'overPage' | 'timeline'>;
  const feature = mountForestLoss(context);
  /** Shows a view until `ready`, as each load asks for the moment again. */
  const until = (state: ViewState, ready: () => boolean) =>
    vi.waitFor(() => {
      feature.show?.(state, JD);
      expect(ready()).toBe(true);
    });
  const shown = () => update.mock.lastCall?.[0] ?? null;
  const hereText = () => [feature.here?.({ ...on, location }) ?? []].flat()[0]?.text;
  return { feature, context, asked, setEvenLight, change, shown, until, hereText, key: added[0] };
}

describe('Forest loss on the globe (#503)', () => {
  it('Given the layer off, Then nothing is asked for, said or lit', () => {
    const { feature, asked, key, setEvenLight, shown } = mounted();
    feature.show?.(off, JD);
    expect([asked, key?.hidden, shown()]).toEqual([[], true, null]);
    expect(setEvenLight).toHaveBeenLastCalledWith(false, 'forestLoss');
    expect([feature.said?.(), feature.brief?.(), feature.here?.(off), feature.load?.()]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it('Given all the years, then the causes, Then the site’s own maps are painted, and Earth is not asked', async () => {
    const { feature, shown, until, key, asked, hereText } = mounted();
    await until(as('lost', 2010), () => shown() !== null);
    const lost = shown();
    expect(vi.mocked(loadImage)).toHaveBeenCalledExactlyOnceWith('/data/forest-loss/lost.webp');
    expect(feature.said?.()).toContain('How much of the forest of 2000');
    expect(key?.textContent).toContain('of the forest of 2000 lost');
    expect(feature.here?.({ ...on, location: null })).toBeNull();
    expect(feature.here?.({ ...on, location })).toMatchObject({
      title: 'Forest loss',
      why: 'forestLoss',
    });
    expect(hereText()).toMatch(/^Of the forest here in 2000, about 24%/);
    await until(as('cause', 2010), () => shown() !== null && shown() !== lost);
    expect(vi.mocked(loadImage)).toHaveBeenLastCalledWith('/data/forest-loss/cause.webp');
    expect(asked).toEqual(['/data/forest-loss/index.json']);
    expect(hereText()).toContain('went to logging');
    expect(feature.load?.()).toBeNull();
    // Before the record there is nothing to show of it.
    feature.show?.(as('cause', 1990), JD);
    expect([shown(), feature.brief?.()]).toEqual([null, null]);
  });

  it('Given 2025 year by year, Then Earth’s map is painted, and stays as the last after it', async () => {
    const { feature, shown, until, key, hereText } = mounted();
    await until(as('years', 2025), () => shown() !== null);
    expect(hereText()).toContain('was lost in 2025.');
    expect(key?.textContent).not.toContain('map of');
    feature.show?.(as('years', 2026), JD);
    expect(shown()).not.toBeNull();
    expect(key?.textContent).toContain('(map of 2025)');
    feature.show?.(off, JD);
    expect(shown()).toBeNull();
  });

  it('Given the years playing fast, Then the last map waits', async () => {
    let playing = false;
    const { feature, shown, until } = mounted({ up: true }, () => playing);
    await until(as('years', 2025), () => shown() !== null);
    playing = true;
    feature.show?.(as('years', 2025), JD);
    feature.show?.(as('years', 1990), JD);
    expect(shown()).not.toBeNull();
    playing = false;
    feature.show?.(as('years', 1990), JD);
    expect(shown()).toBeNull();
  });

  it('Given Earth out of reach, Then the loss since 2000 stands in and says so, and Try again brings the year’s', async () => {
    const earth = { up: false };
    const { feature, shown, until, key, hereText } = mounted(earth);
    await until(as('years', 2025), () => shown() !== null);
    const spare = shown();
    expect(key?.textContent).toContain('all since then, as the year’s map did not load');
    expect(hereText()).toContain('from 2001 to 2025');
    earth.up = true;
    const load = feature.load?.();
    expect(load?.state).toBe('failed');
    if (load?.state === 'failed') load.retry();
    await until(as('years', 2025), () => shown() !== null && feature.load?.() === null);
    expect(shown()).not.toBe(spare);
    expect(key?.textContent).not.toContain('did not load');
  });

  it('Given its front, Then its body is wanted only on Earth over the years', () => {
    expect(forestLossFeature.watches(on)).toContain('lost');
    const { context } = mounted();
    const front = forestLossFeature.mount(context, context as never);
    front.show?.(off, JD);
    expect(front.load?.()).toBeNull();
    front.show?.(on, JD);
    expect(front.load?.()).not.toBeNull();
  });
});

describe('Forest loss’s key (#503)', () => {
  it('Given a way, Then its button is pressed and its colours are named; a tap picks another', () => {
    const { context, change } = mounted();
    let root: HTMLElement | undefined;
    const key = forestKey({
      ...context,
      overPage: { add: (each: HTMLElement) => (root = each) },
    });
    const part = (name: string) => root?.querySelector<HTMLElement>(`.forest-${name}`);
    key.show({ picked: 'lost', drawn: 'lost', note: null });
    const buttons = [...(root?.querySelectorAll('button') ?? [])];
    expect(buttons.map((each) => [each.textContent, each.getAttribute('aria-pressed')])).toEqual([
      ['Since 2000', 'true'],
      ['Causes', 'false'],
      ['Year by year', 'false'],
    ]);
    expect(part('ticks')?.textContent).toBe('0%25%50%+');
    expect(part('causes')?.hidden).toBe(true);
    buttons[1]?.click();
    expect(change.mock.lastCall?.[0](on).forest).toBe('cause');
    key.show({ picked: 'cause', drawn: 'cause', note: null });
    expect([part('ramp')?.hidden, part('causes')?.hidden]).toEqual([true, false]);
    expect(part('causes')?.textContent).toContain('shifting farming');
    key.show({ picked: 'years', drawn: 'years', note: 'map of 2025' });
    expect(part('ticks')?.textContent).toBe('0%2%4%+');
    expect(root?.textContent).toContain('of the forest of 2000 lost (map of 2025)');
    key.show(null);
    expect(root?.hidden).toBe(true);
  });
});
