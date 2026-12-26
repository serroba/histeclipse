/**
 * The Moon-forming impact as this site simulated it, from Histeclipse Earth: 4.8 MB, so fetched
 * only when a reader opens the Moon's formation clock. `research/moon-impact/` has the simulator
 * and the exporter that writes the release; `features/formation/impactRun.ts` reads the run.
 */

import * as v from 'valibot';

import type { Fetch } from '../util/fetchJson';
import { HEADER } from './header';
import { openRelease } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

const text = v.pipe(v.string(), v.minLength(1));
const count = v.pipe(v.number(), v.integer(), v.minValue(1));

export const MoonImpactSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.strictObject({ times: text, places: text }),
  /** What the run leaves out, and what in it is not to be trusted. */
  note: text,
  /** How many particles were simulated, and how many of them are kept to draw. */
  particles: count,
  drawn: count,
  /** From when to when, seconds since the bodies touch. */
  first: v.number(),
  last: v.number(),
  /** The run itself, packed. */
  run: v.strictObject({
    path: text,
    bytes: v.pipe(count, v.maxValue(8_000_000)),
    sha256: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
  }),
});

/** The run, checked against its digest and unpacked, as `readImpactRun` takes it. */
export async function loadMoonImpact(
  fetchJson: Fetch,
  pin: typeof providers.moonImpact = providers.moonImpact,
): Promise<ArrayBuffer> {
  const read = await openRelease(fetchJson, 'moon-impact', pin);
  const { run } = await read('moon-impact', MoonImpactSchema);
  const packed = await read.bytes(run.path, run.sha256, run.bytes);
  const unpacked = new Blob([packed.slice()])
    .stream()
    .pipeThrough(new DecompressionStream('deflate'));
  return new Response(unpacked).arrayBuffer();
}
