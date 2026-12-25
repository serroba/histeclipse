import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it, vi } from 'vitest';

import { isWellCell, loadWells } from './oilGasWells';
import providers from './scientificProviders.json' with { type: 'json' };

const folder = 'e2e/fixtures/wells/';
const served = (url: string): Uint8Array<ArrayBuffer> =>
  new Uint8Array(
    url.endsWith('/manifest.json')
      ? readFileSync(folder + 'manifest.json')
      : gunzipSync(readFileSync(folder + 'wells.json.gz')),
  );
const sum = (counts: readonly number[]): number => counts.reduce((all, each) => all + each, 0);

describe('the oil and gas wells on Histeclipse Earth (#2077)', () => {
  it('reads the pinned release, credits its sources, and its cells hold every country’s wells', async () => {
    const get = vi.fn((url: string) => Promise.resolve(new Response(served(url))));
    const wells = await loadWells(get);
    const root = `${providers.wells.root}releases/${providers.wells.release}/`;
    expect(get.mock.calls.map(([url]) => url)).toEqual([
      root + 'manifest.json',
      root + 'wells.json',
    ]);
    expect(wells.sources).toEqual(providers.wells.sources);
    expect(wells.cells).toHaveLength(16668);
    const undated = sum(wells.cells.map(([, , count]) => count));
    const dated = sum(wells.cells.map(([, , , , ...counts]) => sum(counts)));
    expect([dated, undated]).toEqual([2_832_949, 1_481_027]);
    expect(sum(wells.countries.map((country) => country.wells))).toBe(dated + undated);
    expect(sum(wells.countries.map((country) => country.undated))).toBe(undated);
    expect(wells.unlisted[0]?.name).toBe('Russia');
  });

  it('refuses a file that is not the one reviewed', async () => {
    const get = (url: string) => {
      const body = served(url);
      if (url.endsWith('/wells.json')) body[body.length - 3] = 0x20;
      return Promise.resolve(new Response(body));
    };
    await expect(loadWells(get)).rejects.toThrow('Checksum mismatch');
  });

  it('knows a cell of wells from what is not one', () => {
    expect(isWellCell([32, -101, 4])).toBe(true);
    expect(isWellCell([32, -101, 0, 17, 5])).toBe(true);
    expect(isWellCell('a cell')).toBe(false);
    expect(isWellCell([32, -101])).toBe(false);
    expect(isWellCell([32, -101, 0, 17])).toBe(false);
    expect(isWellCell([91, -101, 4])).toBe(false);
    expect(isWellCell([32, -181, 4])).toBe(false);
    expect(isWellCell([32, -101, 0, 17, 5, 5])).toBe(false);
    expect(isWellCell([32, -101, 0, 5, -1])).toBe(false);
    expect(isWellCell([32, -101, 0, 5, 'many'])).toBe(false);
  });
});
