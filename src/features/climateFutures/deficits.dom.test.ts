// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import atlas from '../../../public/data/climate-regions/index.json';
import index from '../../../public/data/rain-deficits/index.json';
import { deficitSource, droughtPanel } from './deficits';

function source(data: unknown = index) {
  const fetchJson = vi.fn((url: string) =>
    Promise.resolve(Response.json(url.includes('climate-regions') ? atlas : data)),
  );
  return { fetchJson, deficits: deficitSource('/', fetchJson) };
}

it('resolves the pin without rounding and shares both files across regions, years and scenarios', async () => {
  const { deficits, fetchJson } = source();
  const { root, update } = droughtPanel(vi.fn());
  const view = {
    year: 2050,
    scenario: 'SSP2-4.5' as const,
    point: { latitude: -33.87, longitude: 151.21 },
    deficits,
  };
  update(view, 'SSP5-8.5');
  expect(fetchJson).not.toHaveBeenCalled();
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Eastern Australia · 2040–2059');
  });
  const values = () => [...root.querySelectorAll('td strong')].map((el) => el.textContent);
  expect(values()).toEqual(['4.5', '6.5', '6.5', '2.3', '2.5', '2.6', '25.5', '32.8', '30.0']);
  update({ ...view, year: 2099 }, 'SSP1-1.9');
  expect(root.querySelectorAll('[aria-label="Unavailable"]')).toHaveLength(3);
  expect(root.textContent).toContain('SSP1-1.9 unavailable');
  update(
    { ...view, point: { latitude: 23, longitude: 90 }, year: 2099, scenario: 'SSP5-8.5' },
    null,
  );
  await vi.waitFor(() => {
    expect(values()).toEqual(['4.5', '3.5', '2.4', '2.4', '21.4', '10.1']);
  });
  expect(fetchJson).toHaveBeenCalledTimes(2);
});

it('handles missing regions, stale shapes and unsupported windows without picking another row', async () => {
  expect(await source().deficits(95, 0)).toBeNull();
  expect(await source({ ...index, regions: {} }).deficits(23, 90)).toBeNull();
  await expect(
    source({ ...index, source: 'https://example.org' }).deficits(23, 90),
  ).rejects.toThrow('Mismatched');
  const hit = await source().deficits(23, 90);
  expect(hit?.sample('SSP3-7.0', 2100)).toEqual([]);
});
