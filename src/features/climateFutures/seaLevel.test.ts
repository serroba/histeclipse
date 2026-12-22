import { iceStress, iceStory } from './iceStory';
import { nearCoast } from './nearCoast';
// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { comparisonTable } from './compare';
import { seaHorizon } from './seaHorizon';
import { stormFlood } from './stormFlood';
import { seaOutlook } from './seaOutlook';
import json from '../../../public/data/sealevel-projections/index.json';
import { SCENARIOS } from '../../data/warmingTypes';
import { loadSeaLevels, seaLevelAt } from './seaLevel';

const sydney = { latitude: -33.8688, longitude: 151.2093 };
const load = (body: unknown = json) =>
  loadSeaLevels('/site/', () => Promise.resolve(new Response(JSON.stringify(body))));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Sample bytes of ssp245-medium-2100.png, with nearby padding kept transparent. */
function images() {
  const urls: string[] = [];
  class Image extends EventTarget {
    naturalWidth = json.columns;
    naturalHeight = json.rows;
    set src(url: string) {
      urls.push(url);
      if (url.endsWith('ssp126-medium-2100.png')) this.naturalWidth--;
      this.dispatchEvent(new Event(url.endsWith('ssp585-medium-2050.png') ? 'error' : 'load'));
    }
  }
  vi.stubGlobal('Image', Image);
  const data = new Uint8ClampedArray(json.columns * json.rows * 4);
  const node = (lat: number, lon: number, rgba: number[]) => {
    data.set(rgba, ((90 - lat) * json.columns + lon + 180) * 4);
  };
  node(-34, 151, [90, 86, 95, 255]);
  node(-34, 152, [90, 87, 96, 255]);
  node(-33, 151, [91, 87, 96, 255]);
  node(0, 180, [92, 87, 99, 255]);
  const context = { drawImage: vi.fn(), getImageData: vi.fn(() => ({ data })) };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
  return { urls, node, context };
}

it('keeps only six regional snapshots and reads global medians and likely ranges separately', async () => {
  const { urls } = images();
  const data = await load();
  expect(urls).toHaveLength(6);
  for (const url of urls) {
    expect(url).toMatch(
      /^\/site\/data\/sealevel-projections\/ssp(126|245|585)-medium-(2050|2100)\.png$/,
    );
  }
  expect(SCENARIOS.map((id) => seaLevelAt(data, id, 2100, sydney).global.median)).toEqual([
    0.384, 0.437, 0.556, 0.678, 0.766,
  ]);
  const sample = seaLevelAt(data, 'SSP2-4.5', 2100, sydney);
  expect(sample.global).toEqual({ median: 0.556, low: 0.435, high: 0.761 });
  expect(sample.estimated).toBe(false);
  expect(sample.regional?.cell).toEqual({ latitude: -34, longitude: 152 });
  expect(sample.regional?.distanceKm).toBeCloseTo(74.39);
  expect(sample.regional?.median).toBeCloseTo(0.5294, 4);
  expect(sample.regional?.low).toBeCloseTo(0.4118, 4);
  expect(sample.regional?.high).toBeCloseTo(0.7647, 4);
});

it('interpolates each global quantile without inventing a regional value', async () => {
  images();
  const data = await load();
  const sample = seaLevelAt(data, 'SSP2-4.5', 2055, sydney);
  expect(sample).toMatchObject({ estimated: true, regional: null, reason: 'year' });
  expect(sample.global.median).toBeCloseTo(0.234);
  expect(sample.global.low).toBeCloseTo(0.196);
  expect(sample.global.high).toBeCloseTo(0.303);
  expect(seaLevelAt(data, 'SSP3-7.0', 2100, sydney).reason).toBe('scenario');
  expect(() => seaLevelAt(data, 'SSP2-4.5', 2019, sydney)).toThrow(RangeError);
  expect(() => seaLevelAt(data, 'SSP2-4.5', 2151, sydney)).toThrow(RangeError);
});

it('wraps at the date line and ignores inland padding even when it carries colours', async () => {
  const { node } = images();
  node(40, -3, [90, 84, 97, 255]);
  node(-24, 134, [91, 85, 98, 0]);
  node(-24, 136, [91, 85, 98, 255]);
  const data = await load();
  const sample = (latitude: number, longitude: number) =>
    seaLevelAt(data, 'SSP2-4.5', 2100, { latitude, longitude });
  expect(sample(40, -4).reason).toBe('inland');
  expect(sample(40, -3).global.median).toBe(0.556);
  expect(sample(-24, 134).reason).toBe('inland');
  expect(sample(0, -179.8).regional?.distanceKm).toBeCloseTo(22.24);
  node(88, 10, [85, 80, 90, 255]);
  expect(sample(88, 0).regional?.cell.longitude).toBe(10);
  node(88, 10, [25, 0, 50, 255]);
  expect(sample(88, 0).reason).toBe('clipped');
  node(88, 10, [25, 60, 50, 255]);
  expect(sample(88, 0).reason).toBe('unavailable');
});

it('keeps the other maps and global results on a download or dimension failure', async () => {
  images();
  const data = await load();
  expect(seaLevelAt(data, 'SSP1-2.6', 2100, sydney).reason).toBe('unavailable');
  expect(seaLevelAt(data, 'SSP5-8.5', 2050, sydney).reason).toBe('unavailable');
  expect(seaLevelAt(data, 'SSP2-4.5', 2100, sydney).reason).toBeNull();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  expect(seaLevelAt(await load(), 'SSP2-4.5', 2100, sydney).reason).toBe('unavailable');
});

it('ignores missing snapshots, partial alpha masks and incomplete pixel buffers', async () => {
  const { context, node } = images();
  node(1, 1, [90, 80, 98, 127]);
  context.getImageData
    .mockReturnValueOnce({ data: new Uint8ClampedArray(4) })
    .mockReturnValueOnce({ data: new Uint8ClampedArray(json.columns * json.rows * 4) });
  const data = await load({ ...json, maps: json.maps.slice(1) });
  expect(data.maps.every((map) => map.pixels === null)).toBe(true);
});

it('checks the global assumptions and drops maps with incompatible encoding', async () => {
  await expect(load({ ...json, baseline: '1900' })).rejects.toThrow('baseline');
  await expect(load({ ...json, curves: json.curves.slice(1) })).rejects.toThrow('curve');
  const data = await load({ ...json, mapQuantiles: [0.17, 0.5, 0.83] });
  expect(seaLevelAt(data, 'SSP1-2.6', 2050, sydney).reason).toBe('unavailable');
});

it('keeps the annual global comparison distinct from dated coastal snapshots', async () => {
  images();
  const sea = await load();
  const jump = vi.fn();
  const outlook = seaOutlook(jump);
  const view = {
    point: sydney,
    scenario: 'SSP2-4.5' as const,
    year: 2045,
    fields: { sea, seaFailed: false },
  };
  outlook.update(view);
  const { root } = outlook;
  expect(root.textContent).toContain('≈ 17 cm');
  const button = root.querySelectorAll('button')[1];
  expect(button?.textContent).toContain('53 cm (41 to 76)');
  button?.click();
  expect(jump).toHaveBeenCalledWith(2100);
  outlook.update({ ...view, year: 2100 });
  expect(button?.classList.contains('is-latest')).toBe(true);
  expect(root.textContent).toContain('56 cm');
  outlook.update({ ...view, scenario: 'SSP1-1.9' });
  expect(root.querySelector<HTMLElement>('.sea-snapshots')?.hidden).toBe(true);
  expect(root.textContent).toContain('Regional maps cover');
  outlook.update({ ...view, fields: { sea: null, seaFailed: true } });
  expect(root.textContent).toContain('Unavailable');
});

it('compares coastal medians only at the selected snapshot and retains a global result for every path', async () => {
  images();
  const sea = await load();
  const view = {
    scenario: 'SSP2-4.5',
    variable: 'temperature',
    year: 2100,
    level: 2,
    point: sydney,
    picked: true,
    failed: false,
    fields: {
      sea,
      seaFailed: false,
      temperature: null,
      precipitation: null,
      heat: null,
      heatFailed: false,
      amoc: null,
      amocFailed: false,
    },
  } as const;
  const table = comparisonTable(vi.fn(), vi.fn(), vi.fn());
  table.update(view, { ...view, scenario: 'SSP1-1.9' });
  const text = () => table.root.querySelector('tbody')?.textContent;
  expect(text()).toContain('53 cm');
  expect(text()).toContain('74 km away');
  expect(text()).toContain('No map');
  expect(text()).toContain('56 cm');
  const earlier = { ...view, year: 2045 };
  table.update(earlier, { ...earlier, scenario: 'SSP5-8.5' });
  expect(text()).toContain('2050 or 2100');
  expect(text()).not.toContain('74 km away');
  expect(text()).toContain('≈ 17 cm');
  const failed = { ...view, fields: { ...view.fields, sea: null, seaFailed: true } };
  table.update(failed, { ...failed, scenario: 'SSP1-1.9' });
  expect(text()).toContain('Unavailable');
});

it('loads the three later maps on first use and keeps the global slider separate', async () => {
  const { urls } = images();
  const sea = await load();
  const view = {
    point: sydney,
    scenario: 'SSP2-4.5' as const,
    fields: {
      sea,
      seaFailed: false,
      amoc: null,
      amocFailed: false,
      heat: null,
      heatFailed: false,
      temperature: null,
      precipitation: null,
    },
  };
  const horizon = seaHorizon();
  const { root } = horizon;
  horizon.update(view, null);
  expect(urls).toHaveLength(6);
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
  const grid = () => root.querySelector('.horizon-grid')?.textContent;
  await vi.waitFor(() => {
    expect(grid()).toContain('74 km away');
  });
  expect(urls.filter((url) => url.endsWith('2150.png'))).toHaveLength(3);
  expect(grid()).toContain('93 cm (66 to 133)');
  horizon.update(view, { ...view, scenario: 'SSP1-1.9' });
  expect(grid()).toContain('No regional map');
  expect(grid()).toContain('58 cm');
  const slider = root.querySelector('input');
  if (!slider) throw new Error('Missing sea slider');
  slider.value = '2126';
  slider.dispatchEvent(new Event('input'));
  expect(grid()).toContain('≈ 75 cm');
  expect(grid()).toContain('2100 or 2150 only');
  expect(grid()).not.toContain('km away');
  slider.value = '2100';
  slider.dispatchEvent(new Event('input'));
  expect(grid()).toContain('56 cm');
  expect(grid()).toContain('74 km away');
  slider.value = '2150';
  slider.dispatchEvent(new Event('input'));
  horizon.update({ ...view, point: { latitude: -24, longitude: 134 } }, null);
  expect(grid()).toContain('No point within 125 km');
  expect(urls).toHaveLength(9);
  horizon.update({ ...view, fields: { ...view.fields, sea: null } }, null);
  expect(root.hidden).toBe(true);
});

it('keeps compound flooding separate from nearby sea-level changes and handles missing snapshots', async () => {
  const { node } = images();
  const sea = await load();
  const jump = vi.fn();
  const { root, update } = stormFlood(jump);
  const view = {
    point: sydney,
    year: 2100,
    scenario: 'SSP2-4.5' as const,
    fields: { sea, seaFailed: false },
  };
  update(view, 'SSP1-1.9');
  expect(root.textContent).toContain('53 cm (41 to 76)');
  expect(root.textContent).toContain('34°S 152°E · 74 km away');
  expect(root.textContent).toContain('No nearby map for this pathway');
  expect(root.textContent).toContain('flood depth at the pin are unavailable');
  root.querySelector('button')?.click();
  expect(jump).toHaveBeenCalledWith(2050);
  update({ ...view, year: 2050 }, 'SSP5-8.5');
  expect(root.textContent).toContain('Nearby map unavailable');
  update({ ...view, year: 2049 }, null);
  expect(root.textContent).toContain('Nearby maps cover 2050 and 2100');
  update({ ...view, point: { latitude: -24, longitude: 134 } }, null);
  expect(root.textContent).toContain('No sea-level grid point within 125 km');
  expect(root.textContent).not.toContain('53 cm');
  for (const seaFailed of [true, false]) {
    update({ ...view, fields: { sea: null, seaFailed } }, null);
    expect(root.textContent).toContain(
      seaFailed ? 'Sea-level data unavailable' : 'Loading sea level',
    );
  }
  node(-34, 152, [90, 0, 95, 255]);
  update({ ...view, fields: { sea: await load(), seaFailed: false } }, null);
  expect(root.textContent).toContain('Outside the map range');
});

it('keeps the low-confidence ice-sheet stress test separate from likely sea levels', async () => {
  images();
  const sea = await load();
  expect(iceStress(sea, 2100)).toBe(1.608);
  expect(iceStress(sea, 2150)).toBe(4.828);
  expect(iceStress(sea, 2145)).toBeNull();
  expect(seaLevelAt(sea, 'SSP5-8.5', 2150, sydney).global.high).toBe(1.893);
  const story = iceStory();
  story.update(sea);
  expect(story.root.textContent).toContain('4.83 m');
  story.update({ ...sea, index: { ...sea.index, curves: [] } });
  expect(story.root.textContent).toContain('Unavailable');
});

it('caches 2150 and high-impact fields without changing standard snapshot results', async () => {
  const { urls } = images();
  const sea = await load();
  const low = await sea.coastField?.('stress', 2150);
  expect(low?.(sydney).regional?.high).toBeCloseTo(0.765);
  expect(await sea.coastField?.('SSP1-1.9', 2150)).toBeNull();
  await sea.coastField?.('SSP2-4.5', 2150);
  await sea.load2150?.();
  await sea.coastField?.('stress', 2150);
  expect(urls).toHaveLength(10);
  expect(urls.filter((url) => url.endsWith('ssp585-low-2150.png'))).toHaveLength(1);
  expect(seaLevelAt(sea, 'SSP5-8.5', 2150, sydney).reason).toBe('unavailable');
});

it('ignores late coastal samples and keeps missing and clipped ocean points distinct', async () => {
  const { node } = images();
  const data = await load();
  const text = document.createElement('span');
  const render = vi.fn();
  const read = nearCoast(text, render);
  expect(read(data, 'SSP2-4.5', 2100, sydney)).toBeNull();
  read(data, 'stress', 2150, sydney);
  await vi.waitFor(() => {
    expect(render).toHaveBeenCalledOnce();
  });
  read(data, 'stress', 2150, sydney);
  expect(text.textContent).toContain('Regional stress test 76 cm');
  read(data, 'stress', 2150, { latitude: 40, longitude: -4 });
  expect(text.textContent).toContain('No sea-level grid point');
  node(-34, 152, [90, 0, 100, 255]);
  read(data, 'stress', 2150, sydney);
  expect(text.textContent).toContain('unavailable here');
  read(data, 'SSP2-4.5', 2100, sydney);
  await vi.waitFor(() => {
    expect(render).toHaveBeenCalledTimes(2);
  });
  node(-34, 152, [90, 87, 96, 255]);
  read(data, 'SSP2-4.5', 2100, sydney);
  expect(text.textContent).toContain('Regional median 53 cm');
});
