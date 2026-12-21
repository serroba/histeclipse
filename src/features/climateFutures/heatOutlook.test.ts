// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import json from '../../../public/data/hottest-day/index.json';
import { heatOutlook } from './heatOutlook';
import { hottestCell, hottestDayAt, loadHottestDays } from './hottestDays';

const load = (body: unknown = json) =>
  loadHottestDays('/site/', () => Promise.resolve(new Response(JSON.stringify(body))));
const point = { latitude: -24, longitude: 134 };

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function setup() {
  const urls: string[] = [];
  class Image extends EventTarget {
    naturalWidth = json.columns;
    naturalHeight = json.rows;
    url = '';
    set src(url: string) {
      urls.push(url);
      this.url = url;
      this.dispatchEvent(new Event('load'));
    }
  }
  vi.stubGlobal('Image', Image);
  let current = '';
  const context = {
    clearRect: vi.fn(),
    drawImage(image: Image) {
      current = image.url;
    },
    getImageData() {
      const data = new Uint8ClampedArray(4 * 144 * 72);
      const agreement = current.endsWith('-agreement.png');
      const value = current.endsWith('1.5.png') ? 50 : current.endsWith('2.png') ? 67 : 125;
      data[4 * (45 * 144 + 125)] = agreement ? 255 : value;
      data[0] = agreement ? 0 : 26;
      data[4 * 71 * 144] = agreement ? 255 : 51;
      return { data };
    },
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
  return urls;
}

it('reads the native cell at the seam and poles and separates weak agreement from no data', async () => {
  const urls = setup();
  const data = await load();
  expect(urls).toHaveLength(6);
  expect(urls).toContain('/site/data/hottest-day/txx-1.5-agreement.png');
  for (const longitude of [-180, 180]) {
    expect(hottestDayAt(data, 2, { latitude: 90, longitude })).toEqual({
      change: '+1.0°C',
      agreement: '30 models · <80% agree on direction',
    });
    expect(hottestDayAt(data, 4, { latitude: -90, longitude })?.change).toBe('+2.0°C');
  }
  expect(hottestDayAt(data, 3, point)).toBeNull();
  expect(hottestDayAt(data, 2, { latitude: 0, longitude: 0 })).toBeNull();
});

it('rejects a mismatched agreement mask', async () => {
  setup();
  const bad = structuredClone(json);
  bad.levels.reverse();
  await expect(load(bad)).resolves.toHaveProperty('step', 0.04);
  for (const entry of bad.levels) entry.agreement = 'txx-4-agreement.png';
  await expect(load(bad)).rejects.toThrow('mask');
});

it('never interpolates a 3°C projection or retains heat from another pin or level', async () => {
  setup();
  const heat = await load();
  const card = heatOutlook();
  const view = { point, fields: { heat, heatFailed: false } };
  card.update({ ...view, level: 1.5 });
  expect(card.root.textContent).toContain('+2.0°C');
  expect(card.root.textContent).toContain('31 models · ≥80%');
  card.update({ ...view, level: 3 });
  expect(card.root.textContent).toContain('No 3°C map');
  expect(card.root.textContent).toContain('At 2°C global +2.6°C · At 4°C global +5.0°C');
  card.update({ ...view, level: 3, point: { latitude: 0, longitude: 0 } });
  expect(card.root.textContent).toContain('At 2°C global —');
  card.update({ ...view, level: 2, point: { latitude: 0, longitude: 0 } });
  expect(card.root.textContent).toContain('No data here');
  card.update({ ...view, level: null });
  expect(card.root.textContent).toContain('Before first level');
  for (const heatFailed of [false, true]) {
    card.update({ point, level: 4, fields: { heat: null, heatFailed } });
    expect(card.root.textContent).toContain(heatFailed ? 'Unavailable' : 'Loading…');
  }
});

it.each([
  ['Finnish Lapland', 68, 25, 68.75, 26.25],
  ['Singapore', 1.35, 103.82, 1.25, 103.75],
  ['Sahara', 24, 12, 23.75, 11.25],
  ['South Pole', -90, 180, -88.75, -178.75],
] as const)('identifies the actual hottest-day cell for %s', (_, latitude, longitude, lat, lon) => {
  expect(hottestCell({ latitude, longitude })).toMatchObject({ lat, lon });
});
