/**
 * Omega Centauri's stars, from the Universe repository's pinned release, asked for only on the
 * way in to the cluster: 54,951 of those Hubble measured near its centre, each with its place,
 * its motion, its light and its colour. How far each lies before or behind the centre was not
 * measured: the release places it from a round model. How they were picked, and what that leaves
 * out, is in docs/omega-centauri.md.
 *
 * A star is ten little-endian bytes: how far east, north and away from us it is, signed steps of
 * the reach; its motion east and north, signed steps too; its magnitude and its colour.
 */

import * as v from 'valibot';
import type { Fetch } from '../util/fetchJson';
import { HEADER } from './header';
import { openRelease } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

const BYTES = 10;
const STEPS = 32_767;
const NO_COLOUR = 255;
/** Thousandths of an arcsecond a year in a step of motion. */
const MOTION = 0.03;
const MAGNITUDE = { low: 8, per: 14 } as const;
const COLOUR = { low: -1, per: 40 } as const;

const ClusterData = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    centre: v.strictObject({
      ra: v.pipe(v.number(), v.minValue(0), v.maxValue(360)),
      dec: v.pipe(v.number(), v.minValue(-90), v.maxValue(90)),
    }),
    reachArcsec: v.pipe(v.number(), v.minValue(1), v.maxValue(3600)),
    coreArcsec: v.pipe(v.number(), v.minValue(1), v.maxValue(3600)),
    model: v.strictObject({
      scaleArcsec: v.pipe(v.number(), v.minValue(1)),
      slope: v.pipe(v.number(), v.minValue(0)),
    }),
    // The client decodes with its own constants: any other encoding is refused.
    encoding: v.strictObject({
      steps: v.literal(STEPS),
      motion: v.literal(MOTION),
      magnitude: v.strictObject({ low: v.literal(MAGNITUDE.low), per: v.literal(MAGNITUDE.per) }),
      colour: v.strictObject({ low: v.literal(COLOUR.low), per: v.literal(COLOUR.per) }),
      noColour: v.literal(NO_COLOUR),
    }),
    count: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(100_000)),
    gaiaMotions: v.pipe(v.number(), v.integer(), v.minValue(0)),
    file: v.pipe(v.string(), v.regex(/^[a-z0-9-]+\/stars\.bin$/)),
    bytes: v.pipe(v.number(), v.integer(), v.minValue(BYTES), v.maxValue(1_048_576)),
    sha256: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
  }),
  v.check((data) => data.bytes === data.count * BYTES, 'The file’s bytes must be its stars’'),
);

/** The stars as measured, in an order that is random: the first few are a fair sample too. */
export interface ClusterStars {
  readonly count: number;
  /** How far from the centre they go, arcseconds. */
  readonly reach: number;
  /** East, north and away from us per star: arcseconds from the centre, at its distance. */
  readonly positions: Float32Array;
  /** Motion east and north per star, against the cluster's own: thousandths of an arcsecond a
   * year. */
  readonly motions: Float32Array;
  /** Magnitude per star in red light (F625W), as seen from here. */
  readonly magnitude: Float32Array;
  /** Blue less red magnitude per star (F435W − F625W): not a number where not measured. */
  readonly colour: Float32Array;
}

export async function loadClusterStars(request: Fetch): Promise<ClusterStars> {
  const read = await openRelease(request, 'universe', providers.clusters);
  const { count, reachArcsec, file, sha256, bytes } = await read('omega-centauri', ClusterData);
  const packed = await read.bytes(file, sha256, bytes);
  const view = new DataView(packed.buffer, packed.byteOffset, packed.byteLength);
  const positions = new Float32Array(count * 3);
  const motions = new Float32Array(count * 2);
  const magnitude = new Float32Array(count);
  const colour = new Float32Array(count);
  for (let star = 0; star < count; star += 1) {
    const at = star * BYTES;
    for (const axis of [0, 1, 2])
      positions[star * 3 + axis] = (view.getInt16(at + axis * 2, true) / STEPS) * reachArcsec;
    for (const axis of [0, 1]) motions[star * 2 + axis] = view.getInt8(at + 6 + axis) * MOTION;
    magnitude[star] = MAGNITUDE.low + view.getUint8(at + 8) / MAGNITUDE.per;
    const step = view.getUint8(at + 9);
    colour[star] = step === NO_COLOUR ? Number.NaN : COLOUR.low + step / COLOUR.per;
  }
  return { count, reach: reachArcsec, positions, motions, magnitude, colour };
}
