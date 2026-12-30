import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import { WOOD } from './energyDownloads';
import { loadWood, parseWood } from './woodFuel';

const csv = readFileSync('public/' + WOOD.csv, 'utf8');
it('keeps all 65 dated estimates in their original units with FAO credit', async () => {
  expect(createHash('sha256').update(csv).digest('hex')).toBe(
    '0df7756adc67e55d704e2e3371377b28b942fa58836a6b6577025e68a352e061',
  );
  const data = await loadWood(
    (url) => Promise.resolve(new Response(readFileSync('public' + url, 'utf8'))),
    '/',
  );
  expect(data.removals).toHaveLength(65);
  expect(data.charcoal).toHaveLength(65);
  expect(data.removals[0]).toBe(1498610466);
  expect(data.charcoal[0]).toBe(16450614);
  expect(data.removals.at(-1)).toBe(1956626986);
  expect(data.charcoal.at(-1)).toBe(58596995);
  const terms = readFileSync('public/' + WOOD.notes, 'utf8');
  expect(terms).toContain('CC-BY-4.0');
  expect(terms).toContain('already part of this series');
});
it('rejects revised years, missing cells, altered units or flags instead of filling gaps', () => {
  for (const bad of [
    csv.replace('1962', '1961'),
    csv.replace('wood_fuel_removals_m3', 'wood_tonnes'),
    csv.replace('1498610466.000000', ''),
    csv.replace('16450614', '0'),
    csv.replace(',E,', ',A,'),
    csv.split('\n').slice(0, -2).join('\n'),
  ])
    expect(() => parseWood(bad)).toThrow();
});
it('reports a failed download', async () => {
  await expect(
    loadWood(() => Promise.resolve(new Response('', { status: 404 })), '/'),
  ).rejects.toThrow('download failed');
});
