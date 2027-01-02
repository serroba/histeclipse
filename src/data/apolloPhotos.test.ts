import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import * as v from 'valibot';
import { ApolloPhotoSchema, loadApolloPhoto } from './apolloPhotos';
import providers from './scientificProviders.json' with { type: 'json' };

const fixture = (name: string) => readFileSync('e2e/fixtures/apollo/' + name, 'utf8');
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const pin = providers.apollo;
const published = pin.manifestSha256;
afterEach(() => {
  pin.manifestSha256 = published;
});

it('pins six orbital views and a surface photograph with their own frames and scales', () => {
  const manifest = fixture('manifest.json');
  expect(digest(manifest)).toBe(published);
  const index = JSON.parse(manifest) as {
    datasets: { id: string; file: string; sha256: string; bytes: number }[];
  };
  expect(index).toMatchObject({ release: pin.release, source: 'universe' });
  expect(index.datasets.map(({ id }) => id)).toEqual([
    'apollo-11',
    'apollo-12',
    'apollo-14',
    'apollo-15',
    'apollo-16',
    'apollo-17',
    'surveyor',
  ]);
  const objects = new Set<string>();
  for (const { id, file, bytes, sha256 } of index.datasets) {
    const text = fixture(file);
    expect(digest(text)).toBe(sha256);
    expect(Buffer.byteLength(text)).toBe(bytes);
    const data = v.parse(ApolloPhotoSchema, JSON.parse(text));
    expect(data.id).toBe(id);
    expect(pin.sources).toContain(data.sources[0]);
    expect(data.metresPerPixel).toBe(id === 'surveyor' ? null : 0.5);
    for (const file of [data.image, ...data.layers]) objects.add(file.sha256);
  }
  expect(objects.size).toBe(18);
});

/** Replace the media with a few bytes, keeping the real request and verification path. */
function release(id: string, changes: Record<string, unknown> = {}) {
  const original = v.parse(ApolloPhotoSchema, JSON.parse(fixture(id + '.json')));
  const files: Record<string, string> = {};
  const file = (body: string) => {
    const sha256 = digest(body);
    files[sha256 + '.webp'] = body;
    return { sha256, bytes: Buffer.byteLength(body) };
  };
  const data = JSON.stringify({
    ...original,
    image: file('base'),
    layers: original.layers.map(({ label }) => ({ label, ...file(label) })),
    ...changes,
  });
  files[id + '.json'] = data;
  const manifest = JSON.stringify({
    schemaVersion: 1,
    source: 'universe',
    release: pin.release,
    datasets: [{ id, file: id + '.json', bytes: Buffer.byteLength(data), sha256: digest(data) }],
  });
  files['manifest.json'] = manifest;
  pin.manifestSha256 = digest(manifest);
  const request = vi.fn((url: string) =>
    Promise.resolve(new Response(files[url.slice(url.lastIndexOf('/') + 1)])),
  );
  return { request, files };
}

it('loads the photograph alone and reads each overlay only on request', async () => {
  const { request } = release('apollo-12');
  const view = await loadApolloPhoto('apollo-12', request);
  const base = pin.root + 'releases/';
  expect(request.mock.calls.map(([url]) => url)).toEqual([
    base + pin.release + '/manifest.json',
    base + pin.release + '/apollo-12.json',
    base + 'objects/' + digest('base') + '.webp',
  ]);
  expect(view).toMatchObject({
    frame: 'M175428601R',
    date: '2011-11-08',
    width: 1000,
    height: 562,
    metresPerPixel: 0.5,
  });
  expect(view.image.type).toBe('image/webp');
  expect(view.layers.map(({ label }) => label)).toEqual(['Hardware', 'EVA 1', 'EVA 2']);
  for (const layer of view.layers) {
    expect(await (await layer.load()).text()).toBe(layer.label);
  }
  expect(request).toHaveBeenCalledTimes(6);
});

it('keeps the surface photograph free of orbital layers and scale', async () => {
  const view = await loadApolloPhoto('surveyor', release('surveyor').request);
  expect(view).toMatchObject({
    frame: 'AS12-48-7134',
    date: '1969-11-20',
    credit: 'NASA / Alan Bean',
    metresPerPixel: null,
    layers: [],
  });
});

it('rejects a misidentified frame, invalid metadata and corrupt image bytes', async () => {
  for (const changes of [
    { id: 'apollo-12' },
    { width: 0 },
    { metresPerPixel: null },
    { frame: 'unknown' },
    { layers: [] },
  ]) {
    await expect(
      loadApolloPhoto('apollo-11', release('apollo-11', changes).request),
    ).rejects.toThrow();
  }
  const { request, files } = release('apollo-11');
  files[digest('base') + '.webp'] = 'fake';
  await expect(loadApolloPhoto('apollo-11', request)).rejects.toThrow('Checksum mismatch');
});

it('keeps the base frame usable after an overlay failure and permits retry', async () => {
  const { request, files } = release('apollo-11');
  const view = await loadApolloPhoto('apollo-11', request);
  const path = digest('Hardware') + '.webp';
  files[path] = 'hardware';
  await expect(view.layers[0]?.load()).rejects.toThrow('Checksum mismatch');
  expect(await view.image.text()).toBe('base');
  files[path] = 'Hardware';
  expect(await (await view.layers[0]?.load())?.text()).toBe('Hardware');
});
