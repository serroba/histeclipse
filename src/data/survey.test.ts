import { createHash } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { loadGalaxyContext, loadDeepContext, loadSurvey } from './survey';
import { retryUniverse } from './scientificSources';
import providers from './scientificProviders.json' with { type: 'json' };

// Tiny synthetic release. Only the pin is substituted. Exercise the real
// digest checks and schemas without duplicating the survey in this repository.
vi.mock('./scientificProviders.json', () => ({
  default: {
    universe: {
      root: '/test/',
      release: 'fixture',
      manifestSha256: '',
      sources: ['desiDR1', 'hecateV2'],
    },
  },
}));
const base = '/test/releases/fixture/';
const sha = (value: string) => createHash('sha256').update(value).digest('hex');
const header = { schemaVersion: 1, sources: ['desiDR1'] };
const first = ['39627854840859337', 130, -5, 0.1];
const seam = ['39627854840859338', 150, 4.999, 0.3];
const last = ['39627854840859339', 229.999, 0, 0.39999999999999997];
const tiles = Array.from({ length: 15 }, (_, i) => {
  const sky = Math.floor(i / 3);
  const depth = i % 3;
  return { id: 'sky-' + String(sky) + '-' + String(depth), sky, depth, count: 1 };
});

function fixture(
  overview: Record<string, unknown> = {},
  detail: Record<string, unknown> = {},
  field: Record<string, unknown> = {},
  deep: Record<string, unknown> = {},
) {
  const entries = {
    deep: {
      ...header,
      total: 10,
      rows: [[1, 40, 0.44]],
      quasars: { total: 4, rows: [[289, -7, 2.9]] },
      ...deep,
    },
    context: {
      ...header,
      sources: ['desiDR1', 'hecateV2'],
      local: { total: 3, rows: [[7, 35, 2.38]] },
      total: 120,
      rows: [
        [0, -60, 0.01],
        [310, 15, 0.27],
      ],
      ...field,
    },
    survey: { ...header, rows: [first, seam, last], total: 15, tiles, ...overview },
    'sky-0-0': { ...header, id: 'sky-0-0', rows: [first], ...detail },
    'sky-1-2': { ...header, id: 'sky-1-2', rows: [seam] },
    'sky-4-2': { ...header, id: 'sky-4-2', rows: [last] },
  };
  const files = new Map<string, string>();
  const datasets = Object.entries(entries).map(([id, data]) => {
    const file = id + '.json';
    const json = JSON.stringify(data);
    files.set(base + file, json);
    return { id, file, bytes: json.length, sha256: sha(json) };
  });
  const manifest = JSON.stringify({
    schemaVersion: 1,
    source: 'universe',
    release: 'fixture',
    datasets,
  });
  files.set(base + 'manifest.json', manifest);
  providers.universe.manifestSha256 = sha(manifest);
  const request = vi.fn((url: string) => Promise.resolve(new Response(files.get(url))));
  return { request, files };
}

it('keeps adjacent large IDs distinct, preserves coordinates and requests only the selected tiles', async () => {
  const { request } = fixture();
  const survey = await loadSurvey(request);
  expect(survey.rows).toEqual([first, seam, last]);
  expect(survey.total).toBe(15);
  expect(survey.tiles).toEqual(tiles);
  expect(request.mock.calls).toEqual([[base + 'manifest.json'], [base + 'survey.json']]);
  await expect(survey.load('sky-0-0')).resolves.toEqual([first]);
  await expect(survey.load('sky-1-2')).resolves.toEqual([seam]);
  await expect(survey.load('sky-4-2')).resolves.toEqual([last]);
  expect(request.mock.calls.slice(2)).toEqual([
    [base + 'sky-0-0.json'],
    [base + 'sky-1-2.json'],
    [base + 'sky-4-2.json'],
  ]);
});

it('refuses unknown tiles before fetching and retains a usable overview after a failed tile', async () => {
  const { request, files } = fixture();
  const survey = await loadSurvey(request);
  await expect(survey.load('../survey')).rejects.toThrow('Unknown survey tile');
  await expect(survey.load('sky-0-1')).rejects.toThrow('Missing dataset');
  expect(request).toHaveBeenCalledTimes(2);
  request.mockResolvedValueOnce(new Response(null, { status: 404 }));
  await expect(survey.load('sky-0-0')).rejects.toThrow('Cannot read');
  expect(survey.rows).toEqual([first, seam, last]);
  await expect(survey.load('sky-0-0')).resolves.toEqual([first]);
  const path = base + 'sky-0-0.json';
  files.set(
    path,
    JSON.stringify({ ...header, id: 'sky-0-0', rows: [['39627854840859336', 130, -5, 0.1]] }),
  );
  await expect(survey.load('sky-0-0')).rejects.toThrow('Checksum mismatch');
});

it.each([
  { total: 12 },
  { sources: [] },
  { rows: [first, first] },
  { rows: [[Number(first[0]), 130, -5, 0.1]] },
  { rows: [[first[0], 230, -5, 0.1]] },
  { rows: [[first[0], 130, 5, 0.1]] },
  { rows: [[first[0], 130, -5, 0.4]] },
  { tiles: tiles.slice(1) },
  { tiles: [tiles[0], ...tiles.slice(0, -1)] },
  { tiles: [{ id: 'sky-0-0', sky: 1, depth: 0, count: 1 }, ...tiles.slice(1)] },
  { tiles: [{ id: 'sky-0-0', sky: 0, depth: 0, count: 6001 }, ...tiles.slice(1)], total: 6015 },
])('rejects malformed or out-of-bounds overview %#', async (override) => {
  await expect(loadSurvey(fixture(override).request)).rejects.toThrow();
});

it.each([
  { id: 'sky-0-1' },
  { rows: [first, first] },
  { rows: [first, ['39627854840859338', 130, -5, 0.1]] },
  { rows: [[first[0], 150, -5, 0.1]] },
  { rows: [[first[0], 130, -5, 0.2]] },
  { sources: ['other'] },
])('rejects detail in the wrong cell or with the wrong count or credits %#', async (override) => {
  const survey = await loadSurvey(fixture({}, override).request);
  await expect(survey.load('sky-0-0')).rejects.toThrow();
});

it('shares a verified index while fetching the wider sample and interactive strip independently', async () => {
  const { request, files } = fixture();
  const [field, survey] = await Promise.all([loadGalaxyContext(request), loadSurvey(request)]);
  expect(field.rows).toEqual([
    [0, -60, 0.01],
    [310, 15, 0.27],
  ]);
  expect(request.mock.calls).toEqual([
    [base + 'manifest.json'],
    [base + 'context.json'],
    [base + 'survey.json'],
  ]);
  files.set(base + 'context.json', 'bad');
  await expect(loadGalaxyContext(request)).rejects.toThrow('Truncated');
  await expect(survey.load('sky-0-0')).resolves.toEqual([first]);
});

it('allows a fresh index after an outage', async () => {
  const { request } = fixture();
  request.mockResolvedValueOnce(new Response(null, { status: 503 }));
  await expect(loadGalaxyContext(request)).rejects.toThrow('Cannot read');
  await expect(loadSurvey(request)).rejects.toThrow('Cannot read');
  expect(request).toHaveBeenCalledOnce();
  retryUniverse(request);
  await expect(loadSurvey(request)).resolves.toMatchObject({ total: 15 });
});

it.each([
  { rows: [[0, 0, 0.009]] },
  { rows: [[0, 0, 0.401]] },
  { rows: [[361, 0, 0.3]] },
  { rows: [[0, 91, 0.3]] },
  { rows: [] },
  { total: 1 },
  { local: { total: 1, rows: [[0, 20, 70]] } },
  {
    local: {
      total: 1,
      rows: [
        [0, 55, 2],
        [40, 55, 3],
      ],
    },
  },
  { sources: ['other'] },
  { rows: [[1, 2, 3, 4]] },
])('rejects a malformed galaxy context %#', async (override) => {
  await expect(loadGalaxyContext(fixture({}, {}, override).request)).rejects.toThrow();
});

it('distinguishes the distant galaxy and quasar intervals', async () => {
  const { request } = fixture();
  await expect(loadDeepContext(request)).resolves.toMatchObject({ quasars: { total: 4 } });
  expect(request.mock.calls).toEqual([[base + 'manifest.json'], [base + 'deep.json']]);
  for (const deep of [
    { rows: [[90, 2, 1]] },
    { quasars: { total: 1, rows: [[1, 0, 0.3]] } },
    { quasars: { total: 1, rows: [[2, 0, 4.9]] } },
    {
      quasars: {
        total: 1,
        rows: [
          [10, 0, 2],
          [20, 0, 3],
        ],
      },
    },
  ]) {
    await expect(loadDeepContext(fixture({}, {}, {}, deep).request)).rejects.toThrow();
  }
});
