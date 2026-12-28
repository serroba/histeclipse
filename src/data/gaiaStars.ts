/**
 * Bright stars measured by Gaia (#2340), a fair sample of those within 10,000 light-years: from
 * the Universe repository's pinned release, asked for only on the way out to the Galaxy. How they
 * were picked, and what that leaves out, is in docs/scientific-providers.md.
 *
 * A star is eight little-endian bytes: x, y and z, signed steps of the reach from the Sun, then
 * its absolute magnitude and its BP−RP colour as bytes.
 */

import * as v from 'valibot';
import type { Fetch } from '../util/fetchJson';
import { HEADER } from './header';
import { openRelease } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

const BYTES = 8;
const STEPS = 32_767;
const NO_COLOUR = 255;
const MAGNITUDE = { low: -12, per: 17 } as const;
const COLOUR = { low: -1, per: 40 } as const;

const count = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1_000_000));
const Part = v.pipe(
  v.strictObject({
    file: v.pipe(v.string(), v.regex(/^stars\/\d\.bin$/)),
    count,
    bytes: v.pipe(v.number(), v.integer(), v.minValue(BYTES), v.maxValue(1_048_576)),
    sha256: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
  }),
  v.check((part) => part.bytes === part.count * BYTES, 'A part’s bytes must be its stars’'),
);

const StarsData = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    epoch: v.literal(2017.5),
    reachLy: v.pipe(v.number(), v.minValue(1), v.maxValue(100_000)),
    minParallaxOverError: v.literal(10),
    faintestAbsolute: v.literal(3),
    // The client decodes with its own constants: any other encoding is refused.
    encoding: v.strictObject({
      steps: v.literal(STEPS),
      magnitude: v.strictObject({ low: v.literal(MAGNITUDE.low), per: v.literal(MAGNITUDE.per) }),
      colour: v.strictObject({ low: v.literal(COLOUR.low), per: v.literal(COLOUR.per) }),
      noColour: v.literal(NO_COLOUR),
    }),
    count,
    parts: v.pipe(v.array(Part), v.minLength(1), v.maxLength(10)),
    /** The places in the sample of the stars drawn from Hipparcos too. */
    hipparcos: v.array(count),
  }),
  v.check(
    (data) =>
      data.count === data.parts.reduce((sum, part) => sum + part.count, 0) &&
      data.hipparcos.every((place) => place < data.count),
    'The parts must hold every star',
  ),
);

/** The stars as measured, in an order that is random: the first few are a fair sample too. */
export interface GaiaStars {
  readonly count: number;
  /** Light-years from the Sun within which they were picked. */
  readonly reach: number;
  /** x, y, z per star: light-years from the Sun, J2000 equatorial. */
  readonly positions: Float32Array;
  /** Absolute G magnitude per star, dust not allowed for. */
  readonly absolute: Float32Array;
  /** BP−RP colour per star: not a number where it was not measured. */
  readonly colour: Float32Array;
  /** The places of those the Hipparcos stars (`nearbyStars.ts`) have too. */
  readonly hipparcos: readonly number[];
}

export async function loadGaiaStars(request: Fetch): Promise<GaiaStars> {
  const read = await openRelease(request, 'universe', providers.milkyWay);
  const { count: all, reachLy, parts, hipparcos } = await read('stars', StarsData);
  const files = await Promise.all(
    parts.map(({ file, sha256, bytes }) => read.bytes(file, sha256, bytes)),
  );
  const positions = new Float32Array(all * 3);
  const absolute = new Float32Array(all);
  const colour = new Float32Array(all);
  let star = 0;
  for (const file of files) {
    const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
    for (let at = 0; at < file.byteLength; at += BYTES, star += 1) {
      for (const axis of [0, 1, 2])
        positions[star * 3 + axis] = (view.getInt16(at + axis * 2, true) / STEPS) * reachLy;
      absolute[star] = MAGNITUDE.low + view.getUint8(at + 6) / MAGNITUDE.per;
      const step = view.getUint8(at + 7);
      colour[star] = step === NO_COLOUR ? Number.NaN : COLOUR.low + step / COLOUR.per;
    }
  }
  return { count: all, reach: reachLy, positions, absolute, colour, hipparcos };
}
