import { expect, it, vi } from 'vitest';
import index from '../../../public/data/climate-regions/index.json';
import series from '../../../public/data/climate-regions/series/EAU.json';
import { regionalSource } from './regionalSource';

async function australia(file: unknown) {
  const fetchJson = vi.fn((url: string) =>
    Promise.resolve(Response.json(url.endsWith('index.json') ? index : file)),
  );
  const areas = await regionalSource('/base/', fetchJson)();
  expect(fetchJson).toHaveBeenCalledExactlyOnceWith('/base/data/climate-regions/index.json');
  const area = areas.find((a) => a.name === 'Eastern Australia');
  if (!area) throw new Error('Missing region');
  const data = await area.read();
  expect(fetchJson).toHaveBeenLastCalledWith('/base/data/climate-regions/series/EAU.json');
  return data;
}

it('requests one file per selected region and accepts missing individual metrics', async () => {
  const rows = series.rows.map((row) => ({ ...row, precipitation: null }));
  expect(await australia({ ...series, rows })).toEqual(rows);
});

it('rejects repeated region identifiers', async () => {
  const regions = index.regions.map(() => index.regions[0]);
  const read = regionalSource('/', () => Promise.resolve(Response.json({ ...index, regions })));
  await expect(read()).rejects.toThrow('Duplicate Atlas region');
});

it('rejects stale regional data and inconsistent ensemble summaries', async () => {
  await expect(australia({ ...series, region: 'NEU' })).rejects.toThrow('region or release');
  await expect(australia({ ...series, source: 'https://example.org/' })).rejects.toThrow(
    'region or release',
  );
  await expect(
    australia({ ...series, rows: series.rows.map(() => series.rows[0]) }),
  ).rejects.toThrow('Duplicate Atlas projection');
  for (const temperature of [
    [0, 1, 2, 2, 0, 2],
    [3, 1, 2, 2, 0, 2],
    [1, 0, 2, 2, 1, 2],
  ]) {
    const rows = series.rows.map((row) => ({ ...row, temperature }));
    await expect(australia({ ...series, rows })).rejects.toThrow('Inconsistent Atlas');
  }
});
