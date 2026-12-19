import * as v from 'valibot';
import { HEADER } from './header';
import providers from './scientificProviders.json' with { type: 'json' };
import { loadReleaseFile } from './releaseFile';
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

/** Only this reviewed provider pin can choose the origin. The catalogue is optional. */
export function loadLandmarks(fetchJson: Fetch): Promise<v.InferOutput<typeof Landmarks>> {
  return loadReleaseFile(fetchJson, 'universe', providers.universe, 'landmarks', Landmarks);
}
