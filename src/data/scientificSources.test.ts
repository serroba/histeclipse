import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { expect, it, vi } from 'vitest';
import { loadLandmarks } from './scientificSources';
import { loadReleaseFile } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

const pin = providers.universe;
const base = pin.root + 'releases/' + pin.release + '/';
const fixture = (file: string) => readFileSync('e2e/fixtures/universe/' + file, 'utf8');
const manifest = fixture('manifest.json');
const body = fixture('landmarks.json');
const sha = (value: string) => createHash('sha256').update(value).digest('hex');

it('matches the pinned release with a two-request read and preserves attribution', async () => {
  const request = vi.fn((url: string) =>
    Promise.resolve(new Response(url === base + 'manifest.json' ? manifest : body)),
  );
  const result = await loadLandmarks(request);
  expect(request.mock.calls).toEqual([[base + 'manifest.json'], [base + 'landmarks.json']]);
  expect([...result.sources, 'desiDR1', 'hecateV2', 'sixdfgsDR3']).toEqual(pin.sources);
  expect(result.records).toHaveLength(16);
  expect(result.records.find(({ id }) => id === 'jades-gs-z14-0')).toMatchObject({
    name: 'JADES-GS-z14-0',
    emissionGly: 2.223,
    comovingGly: 33.745,
  });
  expect(result.records.find(({ id }) => id === 'mom-z14')).toMatchObject({
    redshift: 14.44,
    ageGyr: 0.283,
  });
  expect(result.credit).toContain('Schouws');
});

it.each([
  ['unavailable', () => new Response(null, { status: 503 })],
  ['missing body', () => new Response(null)],
  ['oversize', () => new Response('x'.repeat(65537))],
  ['tampering', () => new Response(manifest + ' ')],
  ['redirect', () => Object.defineProperty(new Response(manifest), 'redirected', { value: true })],
] as const)('stops at an invalid manifest (%s)', async (_, make) => {
  const request = vi.fn(() => Promise.resolve(make()));
  await expect(loadLandmarks(request)).rejects.toThrow();
  expect(request).toHaveBeenCalledOnce();
});

it.each([body.slice(0, -1), body + ' ', body.replace('3C 273', '3C 274')])(
  'rejects wrong payload sizes and checksums',
  async (payload) => {
    const request = (url: string) =>
      Promise.resolve(new Response(url.endsWith('manifest.json') ? manifest : payload));
    await expect(loadLandmarks(request)).rejects.toThrow(/Truncated|Oversized|Checksum/);
  },
);

// Exercise a second, same-site scientific publisher without needing the network.
const schema = v.strictObject({ sources: v.array(v.string()), count: v.number() });
function survey(
  override: Record<string, unknown>,
  payload = { sources: ['observatory'], count: 3 },
) {
  const contents = JSON.stringify(payload);
  const file = { id: 'stars', file: 'stars.json', bytes: contents.length, sha256: sha(contents) };
  const index = JSON.stringify({
    schemaVersion: 1,
    source: 'survey',
    release: '2.0.0',
    datasets: [file],
    ...override,
  });
  const other = {
    root: './data/survey/',
    release: '2.0.0',
    manifestSha256: sha(index),
    sources: ['observatory'],
  };
  const request = vi.fn((url: string) =>
    Promise.resolve(new Response(url.endsWith('manifest.json') ? index : contents)),
  );
  return { request, read: () => loadReleaseFile(request, 'survey', other, 'stars', schema) };
}

it('resolves another provider relative to its own versioned root', async () => {
  const { request, read } = survey({});
  expect((await read()).count).toBe(3);
  expect(request.mock.calls.at(-1)).toEqual(['./data/survey/releases/2.0.0/stars.json']);
});
it.each([
  { source: 'universe' },
  { schemaVersion: 2 },
  { release: '1.0.0' },
  { datasets: [] },
  ...['../stars.json', 'https://other.test/file.json', 'stars.json?query', '%2fstars.json'].map(
    (file) => ({ datasets: [{ id: 'stars', file, bytes: 42, sha256: sha('') }] }),
  ),
])('refuses invalid release metadata before reading data', async (override) => {
  const { request, read } = survey(override);
  await expect(read()).rejects.toThrow();
  expect(request).toHaveBeenCalledOnce();
});
it('checks credits and the caller’s schema even when the digest is valid', async () => {
  await expect(survey({}, { sources: ['unknown'], count: 1 }).read()).rejects.toThrow(
    'Unknown source',
  );
  await expect(survey({}, { sources: ['observatory'], count: NaN }).read()).rejects.toThrow();
});
