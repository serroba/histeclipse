/**
 * The heliosphere's edges (#1329): where the two Voyagers crossed the termination shock and the
 * heliopause (`public/data/heliosphere.json`, written by the pipeline's `heliosphere` command
 * from JPL Horizons, the dates from the papers each crossing names), and the direction the
 * interstellar wind comes from, as IBEX measured it.
 *
 * Only those four points are measured. The edges' shape elsewhere is not known: blunted and
 * pushed off-centre by the interstellar magnetic field (Voyager 2 met the shock 10 AU nearer
 * than Voyager 1), and downwind a long tail, two lobes, or a near-round bubble, as studies
 * disagree. The site draws each edge as a round shell at the mean distance the Voyagers met it,
 * on the upwind side only, and says so.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { eclipticToEquatorial } from './moon';
import { HEADER_UNREAD } from './moonOrbits';

const BOUNDARIES = ['termination-shock', 'heliopause'] as const;
export type Boundary = (typeof BOUNDARIES)[number];

const CrossingSchema = v.strictObject({
  craft: v.picklist(['Voyager 1', 'Voyager 2']),
  boundary: v.picklist(BOUNDARIES),
  /** The day it was reported crossed, ISO. */
  date: v.pipe(v.string(), v.isoDate()),
  /** That day's noon, TT Julian Day. */
  jdTT: v.pipe(v.number(), v.minValue(0)),
  /** Where the craft was then from the Sun, ICRF axes, km. */
  km: v.tuple([
    v.pipe(v.number(), v.title('x, km')),
    v.pipe(v.number(), v.title('y, km')),
    v.pipe(v.number(), v.title('z, km')),
  ]),
  distanceAu: v.pipe(v.number(), v.gtValue(0)),
  /** The paper that reported it: a source's id in the registry. */
  source: v.pipe(v.string(), v.minLength(1)),
});

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const HeliosphereSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_UNREAD,
  source: v.pipe(v.string(), v.url()),
  /** Where the interstellar wind comes from: ecliptic longitude and latitude, J2000, degrees. */
  upwind: v.strictObject({
    longitude: v.pipe(v.number(), v.minValue(0), v.maxValue(360)),
    latitude: v.pipe(v.number(), v.minValue(-90), v.maxValue(90)),
    source: v.pipe(v.string(), v.minLength(1)),
  }),
  crossings: v.pipe(v.array(CrossingSchema), v.length(4)),
});

export type Heliosphere = v.InferOutput<typeof HeliosphereSchema>;
export type Crossing = Heliosphere['crossings'][number];

export async function loadHeliosphere(url: string, fetchJson: Fetch): Promise<Heliosphere> {
  return getJson(fetchJson, url, HeliosphereSchema);
}

/** The direction the interstellar wind comes from, a unit vector in ICRF axes. */
export function upwindDirection(
  heliosphere: Pick<Heliosphere, 'upwind'>,
): readonly [number, number, number] {
  const r = Math.PI / 180;
  const { longitude, latitude } = heliosphere.upwind;
  return eclipticToEquatorial(
    Math.cos(latitude * r) * Math.cos(longitude * r),
    Math.cos(latitude * r) * Math.sin(longitude * r),
    Math.sin(latitude * r),
  );
}

/** An edge as drawn: the mean distance, AU, the Voyagers met it at. */
export function edgeAu(heliosphere: Pick<Heliosphere, 'crossings'>, boundary: Boundary): number {
  const met = heliosphere.crossings.filter((c) => c.boundary === boundary).map((c) => c.distanceAu);
  return met.reduce((sum, au) => sum + au, 0) / met.length;
}

/** How far a crossing lies from the upwind direction, degrees. */
export function fromUpwind(
  heliosphere: Pick<Heliosphere, 'upwind'>,
  crossing: Pick<Crossing, 'km'>,
): number {
  const [ux, uy, uz] = upwindDirection(heliosphere);
  const [x, y, z] = crossing.km;
  return (Math.acos((ux * x + uy * y + uz * z) / Math.hypot(x, y, z)) * 180) / Math.PI;
}
