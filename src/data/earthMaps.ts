/** A month of sea temperatures or currents from Histeclipse Earth (#1996). */
import * as v from 'valibot';
import type { Fetch } from '../util/fetchJson';
import { loadImage } from '../util/loadImage';
import { openRelease } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

const credits = { 'enso-sst': 'huang2021oisst', 'enso-ersst': 'huang2025ersst6' };
export type SeaSeries = keyof typeof credits;

const row = v.strictTuple([
  v.pipe(v.string(), v.regex(/^\d{4}-(0[1-9]|1[0-2])$/)),
  v.pipe(v.number(), v.integer(), v.minValue(24), v.maxValue(65536)),
  v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
]);

type Series = SeaSeries | 'ocean-currents';

function decadeIndex(series: Series, prefix: string) {
  return v.strictObject({
    schemaVersion: v.literal(1),
    sources: v.strictTuple([
      v.literal(series === 'ocean-currents' ? 'iapCurrents' : credits[series]),
    ]),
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
export function earthMaps(fetchJson: Fetch, series: Series) {
  const provider = series === 'ocean-currents' ? 'currents' : 'earth';
  let release: ReturnType<typeof openRelease> | undefined;
  const decades = new Map<string, Promise<v.InferOutput<ReturnType<typeof decadeIndex>>>>();
  return async (
    maps: { columns: number; rows: number },
    file: string,
  ): Promise<HTMLImageElement> => {
    const match = /^(?:(surface|1500m)\/)?(\d{4}-\d{2}\.png)$/.exec(file);
    const depth = match?.[1];
    const month = match?.[2];
    if (month === undefined || (depth !== undefined) !== (series === 'ocean-currents'))
      throw new Error('Unexpected ocean map file');
    release ??= openRelease(fetchJson, provider, providers[provider]).catch((error: unknown) => {
      release = undefined;
      throw error;
    });
    const read = await release;
    const prefix = month.slice(0, 3);
    const key = [series, depth, prefix + '0'].filter(Boolean).join('-');
    let pending = decades.get(key);
    if (!pending) {
      pending = read(key, decadeIndex(series, prefix)).catch((error: unknown) => {
        decades.delete(key);
        throw error;
      });
      decades.set(key, pending);
    }
    const entry = (await pending).months.find(([date]) => date + '.png' === month);
    if (!entry) throw new Error('Missing ocean map for ' + file);
    const bytes = await read.image('png', entry[2], entry[1]);
    // Blob URLs keep the canvas readable without allowing remote image hosts.
    const url = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
    try {
      const image = await loadImage(url);
      if (image.width !== maps.columns || image.height !== maps.rows)
        throw new Error('Ocean map has the wrong grid');
      return image;
    } finally {
      URL.revokeObjectURL(url);
    }
  };
}
