import * as v from 'valibot';
import { HEADER } from './header';
import providers from './scientificProviders.json' with { type: 'json' };
import { openRelease } from './releaseFile';
import type { Fetch } from '../util/fetchJson';

const positive = v.pipe(v.number(), v.finite(), v.gtValue(0));
const text = v.pipe(v.string(), v.minLength(1));
const Landmark = v.strictObject({
  id: v.pipe(v.string(), v.regex(/^[a-z0-9-]+$/)),
  name: text,
  redshift: positive,
  ageGyr: positive,
  lookbackGyr: positive,
  comovingGly: positive,
  emissionGly: positive,
  reference: v.pipe(v.string(), v.url(), v.startsWith('https://')),
});
const Landmarks = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: text,
  model: text,
  records: v.pipe(
    v.array(Landmark),
    v.minLength(1),
    v.check((rows) => new Set(rows.map((row) => row.id)).size === rows.length),
  ),
});

// Both layers may start in the same frame. Share verification of the immutable
// index, but let a failed context file and a failed strip retry independently.
const indices = new WeakMap<Fetch, ReturnType<typeof openRelease>>();
// A fast zoom can cross several loading thresholds after the same index
// request failed. Keep that failure until the reader retries or leaves.
const failed = new WeakSet<Fetch>();
export function retryUniverse(fetchJson: Fetch): void {
  if (failed.delete(fetchJson)) indices.delete(fetchJson);
}

export function openUniverse(fetchJson: Fetch): ReturnType<typeof openRelease> {
  let reader = indices.get(fetchJson);
  if (!reader) {
    reader = openRelease(fetchJson, 'universe', providers.universe).catch((error: unknown) => {
      failed.add(fetchJson);
      throw error;
    });
    indices.set(fetchJson, reader);
  }
  return reader;
}

/** Only this reviewed provider pin can choose the origin. The catalogue is optional. */
export async function loadLandmarks(
  fetchJson: Fetch,
  mode: 'automatic' | 'explicit' = 'explicit',
): Promise<v.InferOutput<typeof Landmarks>> {
  if (mode === 'explicit') retryUniverse(fetchJson);
  const read = await openUniverse(fetchJson);
  return read('landmarks', Landmarks);
}
