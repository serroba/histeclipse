// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { firePanel, fireSource } from './fireOutlook';

it('compares native cells, keeps regional confidence stable across years and drops stale estimates', async () => {
  const fetchJson = vi.fn((url: string) =>
    Promise.resolve(new Response(readFileSync('public' + url))),
  );
  const fire = fireSource('/', fetchJson);
  const { root, update } = firePanel(vi.fn());
  const view = {
    year: 2050,
    scenario: 'SSP2-4.5' as const,
    point: { latitude: -33.87, longitude: 151.21 },
    fire,
  };
  update(view, 'SSP5-8.5');
  expect(fetchJson).not.toHaveBeenCalled();
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
  await vi.waitFor(() => {
    expect(root.textContent).toContain('2.5° cell · 33.75°S 151.25°E');
  });
  const values = () => [...root.querySelectorAll('td strong')].map((el) => el.textContent);
  expect(values()).toEqual(['23.0', '28.4', '25.5', '4.6', '7.3', '8.5']);
  expect(root.textContent).toContain(
    'Eastern Australia · Fire weather · increase (high confidence)',
  );
  update({ ...view, year: 2090 }, 'SSP5-8.5');
  expect(values().at(-1)).toBe('12.8');
  expect(root.textContent).toContain('mid-century');
  expect(fetchJson).toHaveBeenCalledTimes(3);
  update({ ...view, point: { latitude: 0, longitude: 0 } }, null);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('No sample here');
  });
  expect(root.querySelector('table')).toBeNull();
});

it('matches native centroids and changes in both directions across five scenarios', async () => {
  const fire = fireSource('/', (url) =>
    Promise.resolve(new Response(readFileSync('public' + url))),
  );
  const place = await fire(23, 90);
  expect(place?.site).toBe('2.5° cell · 23.75°N 91.25°E');
  expect(place?.sample(null, 1995)[0]?.[0]).toBe(13.1);
  expect(place?.sample('SSP2-4.5', 2040)[0]?.[0]).toBe(10.1);
  expect(place?.sample('SSP5-8.5', 2080)[0]?.[0]).toBe(23);
  expect(place?.counts).toContain('SSP1-1.9 10');
  expect(place?.assessment).toContain('medium confidence');
});

it('keeps valid fire estimates when the independent regional assessment is offline', async () => {
  const fire = fireSource('/', (url) =>
    url.includes('climate-regions')
      ? Promise.reject(new Error('offline'))
      : Promise.resolve(new Response(readFileSync('public' + url))),
  );
  const hit = await fire(34, -118);
  expect(hit?.assessment).toContain('assessment unavailable');
  expect(hit?.sample(null, 1995)[0]?.[0]).toBe(19.1);
});
