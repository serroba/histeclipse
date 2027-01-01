import { createHash } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import { loadClusterStars } from './clusterStars';
import providers from './scientificProviders.json' with { type: 'json' };

const pinned = providers.clusters.manifestSha256;
afterEach(() => {
  providers.clusters.manifestSha256 = pinned;
});

const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const text = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));

/** A star's ten bytes. */
function star(
  place: readonly [number, number, number],
  motion: readonly [number, number],
  magnitude: number,
  colour: number,
): number[] {
  const view = new DataView(new ArrayBuffer(10));
  place.forEach((value, axis) => {
    view.setInt16(axis * 2, value, true);
  });
  motion.forEach((value, axis) => {
    view.setInt8(6 + axis, value);
  });
  view.setUint8(8, magnitude);
  view.setUint8(9, colour);
  return [...new Uint8Array(view.buffer)];
}

/** A release of two stars, pinned, with `changed` in what it says of them. */
function release(changed: Record<string, unknown> = {}) {
  const stars = new Uint8Array([
    ...star([32_767, 0, -32_767], [100, -1], 140, 80),
    ...star([-1, 2, 3], [0, 0], 0, 255),
  ]);
  const index = text({
    schemaVersion: 1,
    sources: ['haberle2024Catalogue', 'gaiaDr3'],
    credit: 'The catalogue’s authors',
    licence: 'CC BY 4.0',
    accessed: '2027-01-01',
    changes: 'Two stars.',
    centre: { ra: 201.6966908, dec: -47.4795066 },
    reachArcsec: 265,
    coreArcsec: 20,
    model: { scaleArcsec: 180, slope: 1.4 },
    encoding: {
      steps: 32_767,
      motion: 0.03,
      magnitude: { low: 8, per: 14 },
      colour: { low: -1, per: 40 },
      noColour: 255,
    },
    count: 2,
    gaiaMotions: 0,
    file: 'omega-centauri/stars.bin',
    bytes: stars.length,
    sha256: digest(stars),
    ...changed,
  });
  const manifest = text({
    schemaVersion: 1,
    source: 'universe',
    release: providers.clusters.release,
    datasets: [
      {
        id: 'omega-centauri',
        file: 'omega-centauri.json',
        bytes: index.length,
        sha256: digest(index),
      },
    ],
  });
  providers.clusters.manifestSha256 = digest(manifest);
  const files: Record<string, Uint8Array<ArrayBuffer>> = {
    'manifest.json': manifest,
    'omega-centauri.json': index,
    'omega-centauri/stars.bin': stars,
  };
  const base = `${providers.clusters.root}releases/${providers.clusters.release}/`;
  const request = vi.fn((url: string) =>
    Promise.resolve(new Response(files[url.replace(base, '')] ?? null)),
  );
  return { files, request };
}

it('reads each star: its place and motion in the sky’s own axes, its light and colour', async () => {
  const { request } = release();
  const stars = await loadClusterStars(request);
  expect(request).toHaveBeenCalledTimes(3);
  expect(stars.count).toBe(2);
  expect(stars.reach).toBe(265);
  expect([...stars.positions.slice(0, 3)]).toEqual([265, 0, -265]);
  expect(stars.positions[3]).toBeCloseTo(-0.008, 3);
  expect(stars.motions[0]).toBeCloseTo(3, 5);
  expect(stars.motions[1]).toBeCloseTo(-0.03, 5);
  expect([...stars.magnitude]).toEqual([18, 8]);
  expect([...stars.colour]).toEqual([1, Number.NaN]);
});

it('refuses an encoding it would read wrongly, and bytes that are not its stars’', async () => {
  const wrong = release({
    encoding: {
      steps: 32_767,
      motion: 0.05,
      magnitude: { low: 8, per: 14 },
      colour: { low: -1, per: 40 },
      noColour: 255,
    },
  });
  await expect(loadClusterStars(wrong.request)).rejects.toThrow();
  await expect(loadClusterStars(release({ count: 3 }).request)).rejects.toThrow();
});

it('refuses stars that are not the ones pinned', async () => {
  const { files, request } = release();
  files['omega-centauri/stars.bin'] = new Uint8Array(20);
  await expect(loadClusterStars(request)).rejects.toThrow();
});
