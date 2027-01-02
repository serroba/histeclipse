// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { describe, expect, it, vi } from 'vitest';

import {
  boreholesIn,
  glacierYear,
  groundPeriod,
  groundPixels,
  icePlaces,
} from '../../data/icePlaces';
import { loadIceRecords } from '../../data/iceRecords';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { boreholeCard, glacierCard, trendOf } from './placeCards';
import { placeKey } from './placeKey';
import { icePlacesLayer } from './placesLayer';

const { places } = await loadIceRecords('/', (url) =>
  Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8'))),
);
const glacier = (id: string) => {
  const found = places.glaciers.find(({ region }) => region.id === id);
  if (found === undefined) throw new Error(id);
  return found;
};
const site = (name: string) => {
  const found = places.boreholes.find((each) => each.name === name);
  if (found === undefined) throw new Error(name);
  return found;
};

describe('where ice and frozen ground change (#529)', () => {
  it('Given the regions, Then each has a place, and together they lost what the world did', () => {
    expect(places.glaciers).toHaveLength(19);
    const lost = places.glaciers.reduce((sum, { mass }) => sum + (mass.at(-1) ?? 0), 0);
    expect(lost).toBeCloseTo(-6542.5, 0);
  });

  it('Given a year, Then each record shows from its start, and is held at its end', () => {
    expect([1999, 2000, 2023, 2026].map((year) => glacierYear(places, year))).toEqual([
      null,
      2000,
      2023,
      2023,
    ]);
    expect([2006, 2007, 2026].map((year) => boreholesIn(places, year))).toEqual([
      false,
      true,
      true,
    ]);
    expect([2002, 2003, 2007, 2013, 2014, 2026].map((year) => groundPeriod(places, year))).toEqual([
      null,
      0,
      0,
      0,
      1,
      1,
    ]);
  });

  it('Given the map, Then a cell is painted where it lies, stronger with more permafrost', () => {
    const { width, height, data } = groundPixels(places.ground, 1);
    expect([width, height]).toEqual([720, 360]);
    const alpha = (latitude: number, longitude: number): number =>
      data[(Math.floor((90 - latitude) * 2) * width + Math.floor((longitude + 180) * 2)) * 4 + 3] ??
      -1;
    // Yakutsk stands on it; Paris and the south do not.
    expect(alpha(62.1, 129.7)).toBeGreaterThan(130);
    expect(alpha(48.9, 2.3)).toBe(0);
    expect(alpha(-60, 0)).toBe(0);
  });

  it('Given a region with no place, or records with nothing in them, Then said, or not shown', () => {
    const { region } = glacier('alaska');
    const files = { glaciers: { regions: [{ ...region, rgi: 99, label: 'Nowhere' }] } };
    expect(() => icePlaces(files as unknown as Parameters<typeof icePlaces>[0])).toThrow('Nowhere');
    const none = { ...places, glaciers: [], boreholeYears: [] };
    expect(glacierYear(none, 2020)).toBeNull();
    expect(boreholesIn(none, 2020)).toBe(false);
    const unmapped = {
      ...places.ground,
      cells: [[0, 0, null, 50]] as [number, number, null, number][],
    };
    expect(groundPixels(unmapped, 0).data.every((value) => value === 0)).toBe(true);
    expect(groundPixels(unmapped, 1).data.some((value) => value > 0)).toBe(true);
  });

  it('Given a year, Then the key names only what is drawn, with its years', () => {
    expect(placeKey(places, 1990).map(({ mark }) => mark)).toEqual(['none']);
    expect(placeKey(places, 2001).map(({ mark }) => mark)).toEqual(['disc']);
    const words = placeKey(places, 2026).map((each) => each.words);
    expect(words).toHaveLength(4);
    expect(words[0]).toContain('from 2000 to 2023');
    expect(words[1]).toContain('2007–2016 (107)');
    expect(words[2]).toContain('(28)');
    expect(words[3]).toContain('2019–2023');
  });
});

describe('the cards of its marks', () => {
  it('Given a region, Then what it lost, that year, by each method, and its surface', () => {
    const { title, facts } = glacierCard(places, glacier('alaska'), 2019);
    expect(title).toBe('Glaciers: Alaska');
    expect(facts).toEqual([
      ['What', 'All the glaciers of the region, taken together.'],
      ['From 2000 to 2019', 'lost 1,228 Gt'],
      ['Spread over their ice', '−14.5 m of water'],
      ['In 2019', '−145 ± 31 Gt'],
      ['By surface height, 2019*', '−124 ± 37 Gt'],
      ['By gravity, 2019*', '−201 ± 23 Gt'],
      ['By maps and stakes, 2019*', '−166 ± 20 Gt'],
      ['Ice surface, 2015–2020†', '−6.2 ± 0.5 m'],
      ['Area of ice in 2000', '89,847 km²'],
    ]);
    expect(glacierCard(places, glacier('alaska'), 2000).facts[1]?.[1]).toBe('gained 46 Gt');
  });

  it('Given a borehole, Then its temperatures and trend, and a way to those that share its dot', () => {
    const open = vi.fn();
    const murtel = site('Murtèl-Corvatsch 02/87');
    const { facts, related } = boreholeCard(places, murtel, open);
    expect(facts).toContainEqual(['Trend', '+0.83 °C a decade']);
    expect(facts[0]?.[1]).toBe('A hole drilled to take the ground’s temperature, in Switzerland.');
    const american = { ...murtel, country: 'United States' };
    expect(boreholeCard(places, american, open).facts[0]?.[1]).toContain('in the United States.');
    expect(facts).toContainEqual(['Ground temperature in 2007', '−1.77 °C']);
    expect(facts).toContainEqual(['Ground temperature in 2016', '−1.04 °C']);
    related?.[0]?.run();
    expect(open).toHaveBeenCalledWith(site('Murtèl-Corvatsch 02/00'));
  });

  it('Given a region weighed one way, with no surface heights, Then only what there is', () => {
    const place = glacier('scandinavia');
    const bare = { ...place.region, hugonnet: { periods: [], dh: [], dhError: [] } };
    const labels = glacierCard(places, { ...place, region: bare }, 1990).facts.map(
      ([label]) => label,
    );
    expect(labels).toEqual([
      'What',
      'From 2000 to 2000',
      'Spread over their ice',
      'In 2000',
      'By maps and stakes, 2000*',
      'Area of ice in 2000',
    ]);
  });

  it('Given a borehole that cooled, measured once, Then one temperature and a true minus', () => {
    const once = { ...site('Murtèl-Corvatsch 02/87'), trend: -0.5, magt: [null, -2.5] };
    expect(trendOf(once)).toBe('cooling');
    const { facts } = boreholeCard(places, once, vi.fn());
    expect(facts).toContainEqual(['Trend', '−0.50 °C a decade']);
    expect(facts.filter(([label]) => label.startsWith('Ground'))).toEqual([
      ['Ground temperature in 2008', '−2.50 °C'],
    ]);
  });

  it('Given too few years, or a flat trend, Then neither warming nor cooling', () => {
    expect(trendOf({ ...site('Murtèl-Corvatsch 02/87'), trend: 0 })).toBe('steady');
    const short = { ...site('Murtèl-Corvatsch 02/87'), trend: null };
    expect(trendOf(short)).toBe('unknown');
    expect(boreholeCard(places, short, vi.fn()).facts[1]?.[1]).toBe('Too few years to tell');
  });
});

describe('the marks on the globe', () => {
  function drawn(width: number) {
    const container = document.createElement('div');
    Object.defineProperty(container, 'clientWidth', { value: width });
    const shows: (readonly SurfacePin[] | null)[] = [];
    const paint = vi.fn();
    const host = {
      container,
      pickable: vi.fn(),
      surfaceLabels: (_priority: number, layer: HTMLElement) => ({
        show(pins: readonly SurfacePin[] | null) {
          shows.push(pins);
          layer.replaceChildren(...(pins ?? []).map(({ element }) => element));
        },
        move: vi.fn(),
      }),
      historyPaint: () => ({ show: paint }),
    } as unknown as LayerHost;
    const layer = icePlacesLayer(host);
    const disc = (id: string) =>
      container.querySelector<HTMLElement>(`[data-pick="frozen:glacier-${id}"]`);
    return { container, layer, shows, paint, disc };
  }

  it('Given years passing, Then the marks are made once, on their places, and the discs resized', () => {
    const { container, layer, shows, disc } = drawn(1280);
    layer.update({ places, year: 2000 });
    expect(container.querySelectorAll('.glacier-mark')).toHaveLength(19);
    expect(container.querySelectorAll('.borehole-mark')).toHaveLength(0);
    expect(disc('alaska')?.classList.contains('is-gained')).toBe(true);
    layer.update({ places, year: 2023 });
    expect(container.querySelectorAll('.borehole-mark')).toHaveLength(154);
    expect(disc('alaska')?.classList.contains('is-gained')).toBe(false);
    expect(disc('alaska')?.style.getPropertyValue('--disc')).toBe('58.0px');
    expect(disc('alaska')?.getAttribute('aria-label')).toBe(
      'Glaciers of Alaska: lost 1,474 Gt from 2000 to 2023',
    );
    const made = shows.length;
    layer.update({ places, year: 2024 });
    expect(shows).toHaveLength(made);
    // Each has its own pin, so it is never moved off its place for room.
    expect(shows.flatMap((pins) => pins ?? []).every(({ anchor }) => anchor !== undefined)).toBe(
      true,
    );
  });

  it('Given a phone, Then smaller discs', () => {
    const { layer, disc } = drawn(375);
    layer.update({ places, year: 2023 });
    expect(disc('alaska')?.style.getPropertyValue('--disc')).toBe('32.0px');
  });

  it('Given the map’s periods, Then it is painted once each, and all goes with the layer', () => {
    const put = vi.fn();
    const image = { data: new Uint8ClampedArray(720 * 360 * 4) };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      createImageData: () => image,
      putImageData: put,
      drawImage: put,
    } as never);
    const { container, layer, paint } = drawn(1280);
    layer.update({ places, year: 2005 });
    layer.update({ places, year: 2006 });
    expect(paint).toHaveBeenCalledTimes(1);
    expect(container.dataset['frozenGround']).toBe('2003–2007');
    (paint.mock.calls[0]?.[0] as (canvas: HTMLCanvasElement) => void)(
      document.createElement('canvas'),
    );
    expect(put).toHaveBeenCalledTimes(2);
    layer.update(null);
    expect(paint).toHaveBeenLastCalledWith(null);
    expect(container.querySelectorAll('button')).toHaveLength(0);
    expect(container.dataset['frozenGround']).toBe('off');
    layer.update(null);
    vi.restoreAllMocks();
  });
});
