// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { describe, expect, it, vi } from 'vitest';

import { loadIceRecords } from '../../data/iceRecords';
import type { LayerHost } from '../../globe/layerHost';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Thing } from '../../ui/told/things';
import type { FeatureContext } from '../feature';
import { mountFrozen } from './body';
import { iceView, landIceText, valueIn } from './chartModel';
import type { FrozenNeeds } from './here';
import { frozenPanel } from './panel';
import { placeKey } from './placeKey';
import { frozenFeature } from '.';

const fetchJson = (url: string): Promise<Response> =>
  Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8')));
const records = await loadIceRecords('/', fetchJson);

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'frozen', true) };
const inYear = (year: number): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
});
const JD = 2451545;

describe('the charts of ice and snow (#529)', () => {
  it('Given a year, Then every line has its value in it, or names the year it has one for', () => {
    const { charts, cursorX, first, last } = iceView(records, 2023);
    expect([first, last]).toEqual([1966, 2026]);
    expect(cursorX).toBeCloseTo((57 / 60) * 1000);
    const values = charts.flatMap(({ key }) => key.map(({ id, value }) => [id, value]));
    expect(values).toContainEqual(['greenland', '−5,342']);
    expect(values).toContainEqual(['permafrost', '12.5']);
    const line = {
      id: 'a',
      name: 'A',
      rows: [
        [2000, 1.5],
        [2001, null],
      ],
    } as const;
    expect(valueIn(line, 2001)).toBe('1.5 (2000)');
    expect(valueIn(line, 1999)).toBe('–');
    expect(valueIn({ ...line, rows: [[2000, -0.04]] }, 2000)).toBe('0.0');
  });

  it('Given the axes, Then each holds zero, and a gap lifts the pen', () => {
    const { charts } = iceView(records, 1500);
    expect(iceView(records, 1500).cursorX).toBeNull();
    for (const { zeroY } of charts) {
      expect(zeroY).toBeGreaterThanOrEqual(0);
      expect(zeroY).toBeLessThanOrEqual(200);
    }
    const ground = charts.find(({ id }) => id === 'ground')?.lines[0]?.d ?? '';
    expect(ground.match(/M/g)).toHaveLength(2);
  });

  it('Given a year, Then the text says what each lost or gained with its error; past the records, the last', () => {
    expect(landIceText(records, 2023)).toMatch(
      /^In 2023: Greenland lost 175 ± 74 Gt; Antarctica .+; the glaciers lost 548 ± 120 Gt\.$/,
    );
    expect(landIceText(records, 2026)).toMatch(/^In 2023: /);
    expect(landIceText(records, 1971)).toBe('In 1971: Greenland gained 66 ± 69 Gt.');
    expect(landIceText(records, 1900)).toContain('start in 1971');
  });

  it('Given a view, Then the panel draws the four charts, and goes with the layer', () => {
    const container = document.createElement('div');
    const panel = frozenPanel({ container } as unknown as LayerHost);
    panel.update({ ...iceView(records, 2023), places: placeKey(records.places, 2023) });
    const root = container.querySelector<HTMLElement>('.frozen-panel');
    expect(root?.hidden).toBe(false);
    expect(root?.querySelectorAll('.frozen-line')).toHaveLength(12);
    const details = root?.querySelector('details');
    expect(details?.querySelectorAll('.frozen-band')).toHaveLength(2);
    expect(details?.textContent).toContain('−6,196 ± 467 (2023)');
    expect(details?.textContent).toContain('−4,780 ± 513 (2023)');
    expect(details?.textContent).toContain('one standard deviation');
    if (details) details.open = true;
    expect(root?.querySelectorAll('.frozen-cursor')).toHaveLength(5);
    expect(root?.querySelectorAll('.ice-key li')).toHaveLength(4);
    panel.update({ ...iceView(records, 1900), places: placeKey(records.places, 1900) });
    expect(root?.querySelectorAll('.frozen-cursor')).toHaveLength(0);
    expect(details?.open).toBe(true);
    expect(details?.textContent).not.toContain('−6,196');
    panel.update(null);
    expect(root?.hidden).toBe(true);
  });
});

describe('ice and snow as a feature', () => {
  function mounted(fetching: (url: string) => Promise<Response>) {
    const panels: unknown[] = [];
    const cards = vi.fn();
    const gone = vi.fn();
    const setCamera = vi.fn();
    const refresh = vi.fn();
    const context = {
      base: '/',
      fetchJson: fetching,
      globe: {
        addLayer: (layer: unknown) => ({
          update: (input: unknown) => {
            if (layer === frozenPanel) panels.push(input);
          },
        }),
      },
      cards: {
        tell: (_by: string, thing: Thing | null) => {
          if (thing === null) gone();
          else if ('card' in thing) cards(thing.card);
        },
      },
      camera: { setCamera },
      change: (next: (state: ViewState) => ViewState) => {
        next(on);
      },
      timeline: { travelling: () => false },
      notify: vi.fn(),
      refresh,
    } as unknown as FeatureContext<FrozenNeeds>;
    return { shown: mountFrozen(context), panels, refresh, cards, gone, setCamera };
  }

  it('Given it on, Then it loads once and shows each year, the same year costing nothing', async () => {
    const { shown, panels, refresh } = mounted(fetchJson);
    shown.show?.(off, JD);
    expect(panels).toEqual([null]);
    expect(shown.said?.()).toBeNull();
    shown.show?.(inYear(2020), JD);
    expect(shown.said?.()).toBe('Loading the records of ice and snow…');
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(inYear(2020), JD);
    expect(shown.said?.()).toMatch(/^In 2020: Greenland/);
    const count = panels.length;
    shown.show?.(inYear(2020), JD);
    expect(panels).toHaveLength(count);
    shown.show?.({ ...on, ma: 1 }, JD);
    expect(panels.at(-1)).toBeNull();
  });

  it('Given a mark tapped, Then the view flies to it and tells of it, year by year; a borehole’s story leads to those at its place', async () => {
    const { shown, refresh, cards, setCamera } = mounted(fetchJson);
    shown.pick?.('glacier-alaska');
    expect(cards).not.toHaveBeenCalled();
    shown.show?.(inYear(2020), JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(inYear(2020), JD);
    shown.pick?.('glacier-alaska');
    expect(cards.mock.lastCall?.[0]).toMatchObject({ title: 'Glaciers: Alaska' });
    // The whole region in view, and its figures those of the year shown.
    const camera = setCamera.mock.lastCall?.[0] as ViewState['camera'];
    expect(camera.distance).toBe(1.5);
    shown.show?.({ ...inYear(2019), camera }, JD);
    expect((cards.mock.lastCall?.[0] as MarkerCardContent).facts[1]).toEqual([
      'From 2000 to 2019',
      'lost 1,228 Gt',
    ]);
    shown.pick?.('borehole-GTN-P_TSP_0871');
    const card = cards.mock.lastCall?.[0] as MarkerCardContent;
    expect(card.title).toBe('Borehole: Murtèl-Corvatsch 02/87');
    card.related?.[0]?.run();
    expect(cards.mock.lastCall?.[0]).toMatchObject({ title: 'Borehole: Murtèl-Corvatsch 02/00' });
    expect(setCamera.mock.lastCall?.[0]).toMatchObject({ distance: 1.1 });
    shown.pick?.('nothing');
    expect(cards).toHaveBeenCalledTimes(4);
  });

  it('Given a year before any of them was measured, Then the story goes, and none can be gone to', async () => {
    const { shown, refresh, cards, gone } = mounted(fetchJson);
    shown.show?.(inYear(2020), JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(inYear(2020), JD);
    shown.pick?.('glacier-alaska');
    expect(gone).not.toHaveBeenCalled();
    shown.show?.(inYear(1900), JD);
    expect(gone).toHaveBeenCalledOnce();
    cards.mockClear();
    shown.pick?.('glacier-alaska');
    shown.pick?.('borehole-GTN-P_TSP_0871');
    expect(cards).not.toHaveBeenCalled();
  });

  it('Given the files do not load, Then its chip says so', async () => {
    const { shown, refresh } = mounted(() => Promise.reject(new Error('offline')));
    shown.show?.(inYear(2020), JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(inYear(2020), JD);
    expect(shown.said?.()).toBe('Could not load the records of ice and snow.');
    expect(shown.load?.()).toMatchObject({ state: 'failed' });
  });

  it('Given the front, Then its body loads only with the layer on, on Earth over the years', async () => {
    const update = vi.fn();
    const refresh = vi.fn();
    const context = {
      base: '/',
      fetchJson,
      globe: { addLayer: () => ({ update }) },
      cards: { tell: vi.fn() },
      camera: { setCamera: vi.fn() },
      timeline: { travelling: () => false },
      change: vi.fn(),
      notify: vi.fn(),
      refresh,
    } as unknown as FeatureContext;
    expect(frozenFeature.watches(on)[0]).toBe(on.layers);
    // Where the view is matters only while there are marks to come near to.
    expect(frozenFeature.watches(on).at(-1)).not.toBeNull();
    expect(frozenFeature.watches(off).at(-1)).toBeNull();
    const front = frozenFeature.mount(context, context as never);
    front.show?.(off, JD);
    expect(front.load?.()).toBeNull();
    front.show?.(on, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    front.show?.(on, JD);
    expect(front.said?.()).toContain('Loading');
  });
});
