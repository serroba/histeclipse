// @vitest-environment happy-dom
import { beforeAll, describe, expect, it, vi } from 'vitest';

import file from '../../../public/data/fishing.json' with { type: 'json' };
import { loadFishing, type Fishing } from '../../data/fishing';
import type { HistoryPainter, LayerHost } from '../../globe/layerHost';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import type { FeatureContext } from '../feature';
import { mountFishing } from './body';
import { landedColour } from './colours';
import type { FishingNeeds } from './here';
import { isCut, type fishingLayer } from './paint';
import { fishingBrief, placeWords, RECORD } from './said';
import { fishingFeature } from '.';

const site = () => Promise.resolve(Response.json(file));
let fishing: Fishing;
beforeAll(async () => {
  fishing = await loadFishing('/', site);
});

const PERU = { latitude: -10, longitude: -82 } as NonNullable<ViewState['location']>;
const BERN = { latitude: 47, longitude: 7.4 } as NonNullable<ViewState['location']>;

describe('the colours of the fish landed (#2081)', () => {
  it('Given more landed, Then paler, and the same from the top of the scale', () => {
    expect(landedColour(0)).toBe('rgb(52 26 40 / 0.92)');
    expect(landedColour(250)).toBe('rgb(186 72 72 / 0.92)');
    expect(landedColour(1000)).toBe('rgb(255 226 206 / 0.96)');
    expect(landedColour(1100)).toBe(landedColour(1000));
  });

  it('Given a side down the date line or along a pole, Then it is the map’s cut, not an edge', () => {
    expect([isCut(10, 180, 0, 180), isCut(90, -180, 90, 20)]).toEqual([true, true]);
    expect([isCut(10, 180, 0, 179), isCut(10, 20, 10, 40)]).toEqual([false, false]);
  });
});

describe('what is said of the fishing (#2081)', () => {
  it('Given a year, Then the world’s catch, and its largest once it is past', () => {
    expect(fishing).toMatchObject(RECORD);
    expect(fishingBrief(fishing, 1970)).toEqual({
      short: '58.2 million tonnes from the sea',
      full: 'In 1970 the world landed 58.2 million tonnes, 3.5 times 1950’s, of wild fish and other animals from the sea, and 4.6 million from rivers and lakes. Farms raised another 2.6 million tonnes.',
    });
    expect(fishingBrief(fishing, 1996)?.full).toMatch(
      /lakes\. No other year’s is as large\. Farms raised another 26\.7 million tonnes\.$/,
    );
    expect(fishingBrief(fishing, 2024)?.full).toMatch(
      /The most was 86\.4 million, in 1996\. Farms raised another 102\.7 million tonnes, more than all that was caught wild\.$/,
    );
    expect(fishingBrief(fishing, 2026)).toMatchObject({
      short: '79.6 million tonnes from the sea in 2024',
      full: expect.stringMatching(
        /^In 2024 .* ends in 2024, and stays as it was then\.$/,
      ) as string,
    });
    expect(fishingBrief(fishing, 1949)).toBeNull();
  });

  it('Given a place in the sea, Then its area’s catch, by the square kilometre, and its most', () => {
    expect(placeWords(fishing, 2024, PERU)).toBe(
      'Southeast Pacific: 9.0 million tonnes landed in 2024, or 292 kg from each square kilometre of sea; the most was 20.3 million tonnes, in 1994. The catch is counted over the whole area, and most of it comes from near the coasts.',
    );
    expect(placeWords(fishing, 1994, PERU)).toContain('; the most in any year.');
    const ross = { latitude: -70, longitude: -170 };
    expect(placeWords(fishing, 2024, ross)).toContain(
      'Antarctic Pacific: 3,000 tonnes landed in 2024, or less than 1 kg from each',
    );
    expect(placeWords(fishing, 1950, ross)).toContain('under 500 tonnes landed in 1950');
    expect(placeWords(fishing, 2024, BERN)).toMatch(/^Not in one of FAO’s sea areas\./);
    expect(placeWords(fishing, 1949, PERU)).toBeNull();
  });
});

const off = defaultViewState(new Date('2026-12-26T12:00:00Z'));
const on: ViewState = {
  ...off,
  mode: 'globe',
  ma: null,
  layers: withLayer(off.layers, 'fishing', true),
};
const inYear = (year: number, more: Partial<ViewState> = {}): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
  ...more,
});
const JD = 2451545;

/** The feature over a globe that keeps what is painted, and a canvas that notes its colours. */
function mounted(fetchJson: () => Promise<Response> = site, travelling = () => false) {
  const container = document.createElement('div');
  const show = vi.fn<(painter: HistoryPainter | null) => void>();
  const host = { container, historyPaint: () => ({ show }) } as unknown as LayerHost;
  const setEvenLight = vi.fn();
  const added: HTMLElement[] = [];
  const context = {
    base: '/',
    fetchJson,
    globe: { addLayer: (made: typeof fishingLayer) => made(host) },
    evenLight: { setEvenLight },
    overPage: { add: (root: HTMLElement) => added.push(root) },
    timeline: { travelling },
    refresh: vi.fn(),
    notify: vi.fn(),
  } as unknown as FeatureContext<FishingNeeds>;
  const feature = mountFishing(context);
  const until = (state: ViewState, ready: () => boolean) =>
    vi.waitFor(() => {
      feature.show?.(state, JD);
      expect(ready()).toBe(true);
    });
  const painted = () => {
    const fills: string[] = [];
    const moves = vi.fn();
    const brush = {
      canvas: { width: 360, height: 180 },
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      moveTo: moves,
      lineTo: moves,
      closePath: vi.fn(),
      stroke: vi.fn(),
      fill: () => fills.push(brush.fillStyle),
      fillRect: vi.fn(),
    };
    const canvas = { width: 360, height: 180, getContext: () => brush };
    show.mock.lastCall?.[0]?.(canvas as unknown as HTMLCanvasElement, false);
    return { fills, stroke: brush.stroke };
  };
  return { feature, context, container, show, setEvenLight, until, painted, key: added[0] };
}

describe('fishing on the globe (#2081)', () => {
  it('Given the layer off, Then nothing is asked for, said or lit', () => {
    const fetchJson = vi.fn(site);
    const { feature, key, setEvenLight, container } = mounted(fetchJson);
    feature.show?.(off, JD);
    expect(fetchJson).not.toHaveBeenCalled();
    expect(key?.hidden).toBe(true);
    expect(container.dataset['fishing']).toBe('off');
    expect(setEvenLight).toHaveBeenLastCalledWith(false, 'fishing');
    expect([feature.said?.(), feature.brief?.(), feature.here?.(off), feature.load?.()]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it('Given it on, Then each area is painted by its catch, and the last year stays', async () => {
    const { feature, container, until, painted, setEvenLight, show } = mounted();
    await until(on, () => container.dataset['fishing'] === '2024');
    const { fills, stroke } = painted();
    expect(fills).toHaveLength(19);
    // The Northwest Pacific's 868 kg a square kilometre is the most of any that year.
    expect(fills).toContain(landedColour(18_696e6 / 21_544e3));
    expect(stroke).toHaveBeenCalledTimes(19);
    expect(setEvenLight).toHaveBeenLastCalledWith(true, 'fishing');
    expect(feature.said?.()).toContain('79.6 million tonnes');
    expect(feature.here?.({ ...on, location: null })).toBeNull();
    expect(feature.here?.({ ...on, location: PERU })).toMatchObject({ why: 'fishing' });
    // Nothing is painted again while it stays the same.
    const before = show.mock.calls.length;
    feature.show?.(on, JD);
    expect(show.mock.calls).toHaveLength(before);
    feature.show?.(inYear(1900), JD);
    expect(container.dataset['fishing']).toBe('off');
    expect(feature.here?.({ ...on, location: PERU })).toBeNull();
  });

  it('Given the years playing fast, Then the map waits its turn', async () => {
    let playing = false;
    const { feature, container, until } = mounted(site, () => playing);
    await until(inYear(1950), () => container.dataset['fishing'] === '1950');
    playing = true;
    feature.show?.(inYear(1951), JD);
    feature.show?.(inYear(1952), JD);
    expect(container.dataset['fishing']).toBe('1951');
  });

  it('Given the file out of reach, Then the layer offers to try again', async () => {
    const { feature, until } = mounted(() => Promise.reject(new Error('offline')));
    await until(on, () => feature.load?.()?.state === 'failed');
    expect(feature.brief?.()).toBeNull();
  });

  it('Given its front, Then its body is wanted only on Earth over the years', () => {
    expect(fishingFeature.watches(on)).toContain('globe');
    const { context } = mounted();
    const front = fishingFeature.mount(context, context as never);
    front.show?.(off, JD);
    expect(front.load?.()).toBeNull();
    front.show?.(on, JD);
    expect(front.load?.()).not.toBeNull();
  });

  it('Given its key, Then it says what the colours count, and which year stays', () => {
    const { feature, key } = mounted();
    feature.show?.(inYear(1980), JD);
    expect(key?.textContent).toBe('02501,000+kg of fish a year from each km² of sea');
    feature.show?.(inYear(2026), JD);
    expect(key?.textContent).toMatch(/of sea, as in 2024$/);
  });
});
