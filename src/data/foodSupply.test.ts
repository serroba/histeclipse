import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { FOOD } from './energyDownloads';
import { loadFood, parseFood } from './foodSupply';

const csv = readFileSync('public/' + FOOD.csv, 'utf8');
const hash = (path: string) =>
  createHash('sha256')
    .update(readFileSync('public/' + path))
    .digest('hex');

it('retains two independently dated World editions and every overlap', async () => {
  const parsed = await loadFood(
    (url) => Promise.resolve(new Response(readFileSync('public' + url, 'utf8'))),
    '/',
  );
  expect(parsed.legacy).toHaveLength(53);
  expect(parsed.current).toHaveLength(15);
  expect(parsed.legacy[0]).toBe(2196.09);
  expect(parsed.current.at(-1)).toBe(3024.16);
  expect(parsed.legacy.slice(-4)).toEqual([2849.82, 2869.19, 2874.3, 2883.95]);
  expect(parsed.current.slice(0, 4)).toEqual([2829.01, 2851.65, 2855.22, 2863.33]);
  expect(parseFood(csv.replaceAll('\n', '\r\n'))).toEqual(parsed);
});

it('rejects changed units, years, coverage, flags, values or edition differences', async () => {
  for (const bad of [
    csv.replace('kcal', 'J'),
    csv.replace('1961', '1962'),
    csv.replace('2196.09', ''),
    csv.replace('2196.09', '9999.99'),
    csv.replace('2196.09,E,,,', '2196.09,E,2196.09,E,0.00'),
    csv.replace('2829.01,E', '2829.01,A'),
    csv.replace('-20.81', '20.81'),
    csv.replace(',E,,,', ',E,,'),
    csv.split('\n').slice(0, -2).join('\n'),
  ])
    expect(() => parseFood(bad)).toThrow();
  await expect(
    loadFood(() => Promise.resolve(new Response('', { status: 404 })), '/'),
  ).rejects.toThrow('download failed');
});

it('ships only the reviewed five tables, notes, source receipts and verified archive', () => {
  const root = 'downloads/food/';
  const files = readFileSync('public/' + root + 'SHA256SUMS', 'utf8')
    .trim()
    .split('\n');
  expect(files).toHaveLength(7);
  const paths = [FOOD.csv, ...FOOD.tables.map((t) => t.href), FOOD.notes, root + 'sources.csv'];
  for (const path of paths) expect(files).toContain(hash(path) + '  ' + path.slice(root.length));
  const published = [...paths, root + 'SHA256SUMS', FOOD.bundle];
  expect(readdirSync('public/' + root).sort()).toEqual(
    published.map((path) => path.slice(root.length)).sort(),
  );
  expect(hash(FOOD.bundle)).toBe(
    '9328892ecaa16c91f31e697724a08355ee4fcffca72b4118c47eccaded17f7af',
  );
  const notes = readFileSync('public/' + FOOD.notes, 'utf8');
  for (const code of ['FBSH', 'FBS', 'QCL'])
    expect(notes).toContain('#data/' + code + ' Licence: CC-BY-4.0');
});
