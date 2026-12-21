/** A month of NOAA sea temperatures from Histeclipse Earth (#1996). */
import * as v from 'valibot';
import type { Fetch } from '../util/fetchJson';
import { loadImage } from '../util/loadImage';
import type { EnsoSst } from './ensoSst';
import { openRelease } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

const credits = { 'enso-sst': 'huang2021oisst', 'enso-ersst': 'huang2025ersst6' };
export type SeaSeries = keyof typeof credits;

const row = v.strictTuple([
  v.pipe(v.string(), v.regex(/^\d{4}-(0[1-9]|1[0-2])$/)),
  v.pipe(v.number(), v.integer(), v.minValue(24), v.maxValue(65536)),
  v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
]);

function decadeIndex(series: SeaSeries, prefix: string) {
  return v.strictObject({
    schemaVersion: v.literal(1),
    sources: v.strictTuple([v.literal(credits[series])]),
    months: v.pipe(
      v.array(row),
      v.minLength(1),
      v.maxLength(120),
      v.check((rows) =>
        rows.every(([month], i) => month.startsWith(prefix) && month > (rows[i - 1]?.[0] ?? '')),
      ),
    ),
  });
}

// The current month and its neighbours share in-flight requests. Keep only the
// small verified indexes. The globe's existing cache owns the decoded images.
export function earthMaps(fetchJson: Fetch, series: SeaSeries) {
  let release: ReturnType<typeof openRelease> | undefined;
  const decades = new Map<string, Promise<v.InferOutput<ReturnType<typeof decadeIndex>>>>();
  return async (maps: EnsoSst, file: string): Promise<HTMLImageElement> => {
    release ??= openRelease(fetchJson, 'earth', providers.earth).catch((error: unknown) => {
      release = undefined;
      throw error;
    });
    const read = await release;
    const prefix = file.slice(0, 3);
    let pending = decades.get(prefix);
    if (!pending) {
      pending = read(series + '-' + prefix + '0', decadeIndex(series, prefix)).catch(
        (error: unknown) => {
          decades.delete(prefix);
          throw error;
        },
      );
      decades.set(prefix, pending);
    }
    const entry = (await pending).months.find(([month]) => month + '.png' === file);
    if (!entry) throw new Error('Missing sea temperature map for ' + file);
    const bytes = await read.png(entry[2], entry[1]);
    // Blob URLs keep the canvas readable without allowing remote image hosts.
    const url = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
    try {
      const image = await loadImage(url);
      if (image.width !== maps.columns || image.height !== maps.rows)
        throw new Error('Sea temperature map has the wrong grid');
      return image;
    } finally {
      URL.revokeObjectURL(url);
    }
  };
}
