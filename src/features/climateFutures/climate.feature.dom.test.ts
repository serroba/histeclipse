// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';

import type { WarmingVariable } from '../../data/warmingTypes';
import { featureHarness } from '../testHarness';
import { climateFuturesFeature } from '.';
import { maps } from './testMaps';

// Keep the actual indexes, scenario series and panel. Stand in only for decoding the PNGs.
vi.mock('./warmingImages', () => ({
  loadWarmingMaps: (_base: string, _index: unknown, variable: WarmingVariable) =>
    Promise.resolve(maps(variable)),
  readGrid: (_folder: string, columns: number, rows: number) => () =>
    Promise.resolve(new Uint8ClampedArray(columns * rows * 4)),
}));
vi.mock('../../util/loadImage', () => ({
  loadImage: () => Promise.reject(new Error('No coastal raster')),
}));

it('keeps a pin, the map and the link together from a warming year to a chosen level', async () => {
  const { container, mount, store, query, back } = featureHarness(
    'layers=futures&cam=-24,134,4&loc=-24.2,134.1&t=2050-06-01T12:00Z',
  );
  const setEvenLight = vi.fn();
  const shown = mount(climateFuturesFeature, {
    camera: { setCamera: vi.fn(), zoomTo: vi.fn(), onCameraChange: vi.fn() },
    evenLight: { setEvenLight },
    iceAgeEarth: {
      tileLimits: null,
      setEarthTiles: vi.fn(),
      setShelf: vi.fn(),
      setIce: vi.fn(),
      setSeaIce: vi.fn(),
    },
    overPage: {
      add: (node) => {
        container.append(node);
      },
    },
  });
  await vi.dynamicImportSettled();
  await vi.waitFor(() => {
    expect(shown.load?.()).toBeNull();
  });
  const projection = () => container.dataset['climateProjection'];
  const find = (selector: string) => {
    const node = container.querySelector<HTMLElement>(selector);
    if (!node) throw new Error('Missing ' + selector);
    return node;
  };
  const click = (selector: string, name: string) => {
    const button = [...find(selector).querySelectorAll('button')].find((choice) =>
      choice.textContent.startsWith(name),
    );
    if (!button) throw new Error('Missing button ' + name);
    button.click();
  };
  expect(projection()).toBe('temperature:1.5:agreement');
  expect(find('.plan-place').textContent).toContain('Pinned · 24.2°S 134.1°E');
  click('.topic-row', 'Heat');
  expect(query().get('climateTopic')).toBe('heat');
  const crossing = find('.climate-milestone');
  expect(crossing.textContent).toBe('');
  const chart = crossing.closest('details');
  if (!chart) throw new Error('Missing warming group');
  expect(chart.open).toBe(false);
  chart.open = true;
  chart.dispatchEvent(new Event('toggle'));
  expect(crossing.textContent).toContain('1.5°C');
  click('.climate-crossings', '2°C');
  expect(store.get().time.date.year).toBe(2053);
  expect(query().get('t')).toMatch(/^2053-/);
  expect(projection()).toBe('temperature:2:agreement');
  expect(crossing.textContent).toContain('2°C');

  find('.subject-lead[data-subject="map"]').click();
  expect(store.get().climate.page).toBe('map');
  expect(
    [...container.querySelectorAll('.climate-values span')].map((item) => item.textContent),
  ).toEqual(['+1.8°C', '+2.4°C', '+3.7°C', '+4.9°C']);
  click('[aria-label="Global warming level"]', '4°C');
  expect(projection()).toBe('temperature:4:agreement');
  click('[aria-label="Climate variable"]', 'Rainfall');
  expect(projection()).toBe('precipitation:4:agreement');
  expect(find('[data-testid="futures-key"]').dataset['map']).toBe('precipitation');
  expect(find('.climate-status').textContent).toContain('Models disagree');
  find('.climate-options input').click();
  expect(projection()).toBe('precipitation:4:plain');
  expect(query().get('climate')).toMatch(/^4:precipitation:plain/);
  expect(query().get('loc')).toBe('-24.2000,134.1000');
  click('.climate-place', 'Unpin');
  expect(query().has('loc')).toBe(false);
  // Closing in a separate turn should leave the comparison one step back.
  await Promise.resolve();
  find('.climate-close').click();
  expect(projection()).toBe('off');
  expect(setEvenLight).toHaveBeenLastCalledWith(false, 'futures');
  expect(store.get().layers.has('futures')).toBe(false);
  back();
  expect(projection()).toBe('precipitation:4:plain');
  expect(store.get().time.date.year).toBe(2053);
});
