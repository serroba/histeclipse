/**
 * Near-Earth asteroids no steady orbit holds (#1329): Apophis, Bennu and Ryugu, piece by piece
 * (`public/data/near-earth.json`, written by the pipeline's `near-earth` command).
 *
 * Each passes near Earth now and then, and each pass turns its orbit, so one mean orbit (as the
 * other asteroids have, `features/asteroids/orbits.ts`) strays 10° to 80° from JPL's place
 * within 1900 to 2100. Each is given instead a run of short osculating orbits from JPL
 * Horizons, each held for its piece of time and checked against Horizons across it (its worst
 * kept with it): the pieces are shortest about a close pass, such as Apophis's of 13 April 2029.
 * Outside 1900 to 2100 they are not drawn.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import {
  cometPosition,
  HELD_ORBIT_ENTRIES,
  heldAt,
  IN_ORDER,
  OFF_DEGREES,
  type HeldOrbit,
} from './comets';
import { HEADER_UNREAD } from './moonOrbits';

const BodySchema = v.strictObject({
  name: v.pipe(v.string(), v.minLength(1)),
  diameterKm: v.pipe(v.number(), v.gtValue(0)),
  /** Whose measure its diameter is: a source's id in the registry. */
  sized: v.pipe(v.string(), v.minLength(1)),
  segments: v.pipe(
    v.array(
      v.strictObject({
        ...HELD_ORBIT_ENTRIES,
        /** Its worst error at the moments checked, seen from the Sun, degrees. */
        offDegrees: OFF_DEGREES,
      }),
    ),
    v.minLength(1),
    v.check((all) => IN_ORDER(all), 'each piece’s years run forwards, in order, none overlapping'),
  ),
});

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const NearEarthSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_UNREAD,
  source: v.pipe(v.string(), v.url()),
  epochFrame: v.literal('J2000 ecliptic, heliocentric'),
  bodies: v.record(v.pipe(v.string(), v.regex(/^\d+$/)), BodySchema),
});

export type NearEarthBody = v.InferOutput<typeof BodySchema> & { readonly number: string };

export async function loadNearEarth(
  url: string,
  fetchJson: Fetch,
): Promise<readonly NearEarthBody[]> {
  const { bodies } = await getJson(fetchJson, url, NearEarthSchema);
  return Object.entries(bodies).map(([number, body]) => ({ ...body, number }));
}

/** The piece a body's orbit is held for at `jdTT`, or null outside them all. */
export function segmentAt(body: Pick<NearEarthBody, 'segments'>, jdTT: number): HeldOrbit | null {
  return heldAt(body.segments, jdTT);
}

/** Where a body is at `jdTT`: km from the Sun's centre, ICRF axes; null outside its pieces. */
export function nearEarthPosition(
  body: Pick<NearEarthBody, 'segments'>,
  jdTT: number,
): readonly [number, number, number] | null {
  const segment = segmentAt(body, jdTT);
  return segment === null ? null : cometPosition(segment, jdTT);
}
