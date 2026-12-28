import { createHash } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import { loadGaiaStars } from './gaiaStars';
import providers from './scientificProviders.json' with { type: 'json' };

const pinned = providers.milkyWay.manifestSha256;
afterEach(() => {
  providers.milkyWay.manifestSha256 = pinned;
});

const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const text = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));

/** A star's eight bytes. */
function star(x: number, y: number, z: number, magnitude: number, colour: number): number[] {
  const view = new DataView(new ArrayBuffer(8));
  [x, y, z].forEach((value, axis) => {
    view.setInt16(axis * 2, value, true);
  });
  view.setUint8(6, magnitude);
  view.setUint8(7, colour);
  return [...new Uint8Array(view.buffer)];
}

/** A release of two parts and three stars, pinned, with `changed` in its list of stars. */
function release(changed: Record<string, unknown> = {}) {
  const parts = [
    new Uint8Array([...star(32_767, 0, -32_767, 0, 0), ...star(0, 16_384, 0, 255, 255)]),
    new Uint8Array(star(-1, 2, 3, 204, 80)),
  ];
  const stars = text({
    schemaVersion: 1,
    sources: ['gaiaDr4Catalogue'],
    credit: 'ESA/Gaia/DPAC',
    licence: 'CC BY-NC 3.0 IGO',
    accessed: '2026-12-27',
    changes: 'Three stars.',
    epoch: 2017.5,
    reachLy: 10_000,
    minParallaxOverError: 10,
    faintestAbsolute: 3,
    encoding: {
      steps: 32_767,
      magnitude: { low: -12, per: 17 },
      colour: { low: -1, per: 40 },
      noColour: 255,
    },
    count: 3,
    parts: parts.map((bytes, index) => ({
      file: `stars/${String(index)}.bin`,
      count: bytes.length / 8,
      bytes: bytes.length,
      sha256: digest(bytes),
    })),
    hipparcos: [2],
    ...changed,
  });
  const manifest = text({
    schemaVersion: 1,
    source: 'universe',
    release: providers.milkyWay.release,
    datasets: [{ id: 'stars', file: 'stars.json', bytes: stars.length, sha256: digest(stars) }],
  });
  providers.milkyWay.manifestSha256 = digest(manifest);
  const files: Record<string, Uint8Array<ArrayBuffer>> = {
    'manifest.json': manifest,
    'stars.json': stars,
    'stars/0.bin': parts[0] ?? new Uint8Array(),
    'stars/1.bin': parts[1] ?? new Uint8Array(),
  };
  const base = `${providers.milkyWay.root}releases/${providers.milkyWay.release}/`;
  const request = vi.fn((url: string) =>
    Promise.resolve(new Response(files[url.replace(base, '')] ?? null)),
  );
  return { files, request };
}

it('reads every part in order: places in light-years, magnitudes and colours', async () => {
  const { request } = release();
  const stars = await loadGaiaStars(request);
  expect(request).toHaveBeenCalledTimes(4);
  expect(stars.count).toBe(3);
  expect(stars.reach).toBe(10_000);
  expect([...stars.positions.slice(0, 3)]).toEqual([10_000, 0, -10_000]);
  expect(stars.positions[4]).toBeCloseTo(5000, 0);
  expect(stars.positions[6]).toBeCloseTo(-0.305, 3);
  expect([...stars.absolute]).toEqual([-12, 3, 0]);
  expect([...stars.colour]).toEqual([-1, Number.NaN, 1]);
  expect(stars.hipparcos).toEqual([2]);
});

it('refuses a part that is not the release’s, a count that is wrong, and another encoding', async () => {
  const broken = release();
  const part = broken.files['stars/1.bin'];
  if (part !== undefined) part[0] = 9;
  await expect(loadGaiaStars(broken.request)).rejects.toThrow('Checksum');
  await expect(loadGaiaStars(release({ count: 4 }).request)).rejects.toThrow('every star');
  await expect(loadGaiaStars(release({ hipparcos: [3] }).request)).rejects.toThrow('every star');
  await expect(loadGaiaStars(release({ faintestAbsolute: 5 }).request)).rejects.toThrow();
});
