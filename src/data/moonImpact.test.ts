import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import { loadMoonImpact, MoonImpactSchema } from './moonImpact';
import providers from './scientificProviders.json' with { type: 'json' };

const folder = 'e2e/fixtures/moon-impact/';
const published = v.parse(
  MoonImpactSchema,
  JSON.parse(readFileSync(folder + 'moon-impact.json', 'utf8')),
);
const sha256 = (data: string | Uint8Array): string =>
  createHash('sha256').update(data).digest('hex');

/** A release like the published one, whose run is `raw`. */
function release(raw: Uint8Array) {
  const run = deflateSync(raw);
  const about = JSON.stringify({
    ...published,
    run: { path: 'canonical.bin', bytes: run.length, sha256: sha256(run) },
  });
  const manifest = JSON.stringify({
    schemaVersion: 1,
    source: 'moon-impact',
    release: providers.moonImpact.release,
    datasets: [
      {
        id: 'moon-impact',
        file: 'moon-impact.json',
        bytes: Buffer.byteLength(about),
        sha256: sha256(about),
      },
    ],
  });
  const files: Record<string, string | Uint8Array<ArrayBuffer>> = {
    'manifest.json': manifest,
    'moon-impact.json': about,
    'canonical.bin': new Uint8Array(run),
  };
  return { files, pin: { ...providers.moonImpact, manifestSha256: sha256(manifest) } };
}

const serving = (files: ReturnType<typeof release>['files']) =>
  vi.fn((url: string) => Promise.resolve(new Response(files[url.split('/').at(-1) ?? ''])));

describe('the simulated impact on Histeclipse Earth', () => {
  it('pins the release reviewed, which says whose work it rests on and what it leaves out', () => {
    const manifest = readFileSync(folder + 'manifest.json');
    expect(sha256(manifest)).toBe(providers.moonImpact.manifestSha256);
    expect(manifest.toString()).toContain(sha256(readFileSync(folder + 'moon-impact.json')));
    expect(published.sources).toEqual(providers.moonImpact.sources);
    expect(published.note).toContain('not to be trusted');
  });

  it('unpacks the run, once its digest is checked', async () => {
    const { files, pin } = release(new Uint8Array([1, 2, 3]));
    const get = serving(files);
    expect(new Uint8Array(await loadMoonImpact(get, pin))).toEqual(new Uint8Array([1, 2, 3]));
    const root = `${pin.root}releases/${pin.release}/`;
    expect(get.mock.calls.map(([url]) => url)).toEqual([
      root + 'manifest.json',
      root + 'moon-impact.json',
      root + 'canonical.bin',
    ]);
  });

  it('refuses a run that is not the one reviewed', async () => {
    const { files, pin } = release(new Uint8Array([1, 2, 3]));
    const other = release(new Uint8Array([1, 2, 4])).files['canonical.bin'];
    const get = serving({ ...files, 'canonical.bin': other ?? '' });
    await expect(loadMoonImpact(get, pin)).rejects.toThrow('Checksum mismatch');
  });
});
