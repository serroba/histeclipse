import * as v from 'valibot';
import { CatalogError, type Fetch } from '../util/fetchJson';

interface Release {
  root: string;
  release: string;
  manifestSha256: string;
  sources: string[];
}
const slug = v.pipe(v.string(), v.regex(/^[a-z0-9-]+$/));
const Manifest = v.strictObject({
  schemaVersion: v.literal(1),
  source: slug,
  release: v.string(),
  datasets: v.pipe(
    v.array(
      v.strictObject({
        id: slug,
        file: v.pipe(v.string(), v.regex(/^[a-z0-9-]+\.json$/)),
        bytes: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(1024 * 1024)),
        sha256: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
      }),
    ),
    v.check((entries) => new Set(entries.map((entry) => entry.id)).size === entries.length),
  ),
});

/** Bound decoded bytes, even when the server compresses the response. */
async function verifiedBytes(
  fetchJson: Fetch,
  url: string,
  digest: string,
  bytes?: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const response = await fetchJson(url);
  if (!response.ok || response.redirected || !response.body)
    throw new CatalogError('Cannot read ' + url);
  const reader = response.body.getReader();
  const buffer = new Uint8Array(bytes ?? 65536);
  let length = 0;
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    if (length + chunk.value.length > buffer.length) {
      await reader.cancel();
      throw new CatalogError('Oversized file ' + url);
    }
    buffer.set(chunk.value, length);
    length += chunk.value.length;
  }
  if (bytes !== undefined && length !== bytes) throw new CatalogError('Truncated file ' + url);
  const body = buffer.subarray(0, length);
  const hash = await crypto.subtle.digest('SHA-256', body);
  const hex = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
  if (hex !== digest) throw new CatalogError('Checksum mismatch for ' + url);
  return body;
}

async function verifiedJson(
  fetchJson: Fetch,
  url: string,
  digest: string,
  bytes?: number,
): Promise<unknown> {
  const body = await verifiedBytes(fetchJson, url, digest, bytes);
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body)) as unknown;
}

type Dataset = v.GenericSchema<unknown, { sources: string[] }>;
type ReadDataset = (<S extends Dataset>(id: string, schema: S) => Promise<v.InferOutput<S>>) & {
  /** Whether the release lists a dataset: one with a file for each place has none for some. */
  has(id: string): boolean;
  /**
   * A binary file of the release that a verified dataset lists with its size and SHA-256, such
   * as a sky tile: the manifest pins the dataset, the dataset pins the file. A dataset may name an
   * earlier `release` of the same provider that holds the file, so it is not published twice.
   */
  bytes(path: string, sha256: string, length: number, release?: string): Promise<Uint8Array>;
  /** A shared image named by its digest, under this provider's release root. */
  image(format: 'png' | 'webp', sha256: string, length: number): Promise<Uint8Array<ArrayBuffer>>;
};
const BINARY = /^(?:[a-z0-9-]+\/)*[a-z0-9-]+\.bin$/;
const VERSION = /^\d{1,3}\.\d{1,3}\.\d{1,3}$/;

/** Verify a pinned manifest once for a view with several on-demand files. The
 * reader keeps only the index. No release can redirect to another provider. */
export async function openRelease(
  fetchJson: Fetch,
  source: string,
  pin: Release,
): Promise<ReadDataset> {
  const base = pin.root + 'releases/' + pin.release + '/';
  const index = v.parse(
    Manifest,
    await verifiedJson(fetchJson, base + 'manifest.json', pin.manifestSha256),
  );
  if (index.source !== source || index.release !== pin.release)
    throw new CatalogError('Unexpected release for ' + source);
  const read = async <S extends Dataset>(id: string, schema: S) => {
    const entry = index.datasets.find((item) => item.id === id);
    if (!entry) throw new CatalogError('Missing dataset ' + id);
    const data = v.parse(
      schema,
      await verifiedJson(fetchJson, base + entry.file, entry.sha256, entry.bytes),
    );
    if (data.sources.some((key) => !pin.sources.includes(key)))
      throw new CatalogError('Unknown source in ' + id);
    return data;
  };
  return Object.assign(read, {
    has: (id: string) => index.datasets.some((item) => item.id === id),
    async image(format: 'png' | 'webp', sha256: string, length: number) {
      if (
        !/^[0-9a-f]{64}$/.test(sha256) ||
        !Number.isInteger(length) ||
        length < 1 ||
        length > 1048576
      )
        throw new CatalogError('Unexpected image address or size');
      return verifiedBytes(
        fetchJson,
        pin.root + 'releases/objects/' + sha256 + (format === 'png' ? '.png' : '.webp'),
        sha256,
        length,
      );
    },
    async bytes(path: string, sha256: string, length: number, release?: string) {
      if (!BINARY.test(path)) throw new CatalogError('Unexpected file ' + path);
      if (release !== undefined && !VERSION.test(release))
        throw new CatalogError('Unexpected release ' + release);
      const home = release === undefined ? base : pin.root + 'releases/' + release + '/';
      return verifiedBytes(fetchJson, home + path, sha256, length);
    },
  });
}

export async function loadReleaseFile<S extends Dataset>(
  fetchJson: Fetch,
  source: string,
  pin: Release,
  id: string,
  schema: S,
): Promise<v.InferOutput<S>> {
  const read = await openRelease(fetchJson, source, pin);
  return read(id, schema);
}
