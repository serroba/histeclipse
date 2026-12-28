/**
 * The 23 areas London's plan for a rising sea parts the land by the Thames into (#2060), from the
 * [Environment Agency](te2100Areas), and what it means for the risk of flooding in each
 * (`public/data/thames-areas.json`, written by the pipeline's `thames-areas` command). Its edges
 * are simplified to 60 m: they cannot place a street or a home. By when each area's defences are
 * to be raised is from [its own page of the plan](te2100Units) (#2396).
 */

import * as v from 'valibot';

import { column } from '../util/column';
import { finerCorners, within, type Place } from '../util/packedRings';
import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER, UNITS } from './header';

const text = v.pipe(v.string(), v.minLength(1));

/** What the plan means the risk of flooding to do there: go down, stay as it is, or grow. */
const RiskSchema = v.picklist(['lower', 'same', 'higher']);
export type Risk = v.InferOutput<typeof RiskSchema>;

/** A latitude and a longitude, then the steps to each next corner, in the file's parts of a degree. */
const RingSchema = v.pipe(
  v.array(v.pipe(v.number(), v.integer())),
  v.minLength(6),
  v.check((ring) => ring.length % 2 === 0, 'a latitude for every longitude'),
);

const AreaSchema = v.strictObject({
  name: text,
  /** The risk of a flood from the sea, and from the river's own water. */
  tide: RiskSchema,
  river: RiskSchema,
  /**
   * The years by which its own page of the plan asks the owners of its tidal defences to raise
   * them where required: 2040 downstream of the Thames Barrier, 2050 upstream of it, both in the
   * two areas the barrier stands between, and none where the defences are kept as they are.
   */
  raiseBy: v.pipe(v.array(v.picklist([2040, 2050])), v.maxLength(2)),
  /** A place inside it, for its name: latitude, then longitude. */
  middle: v.strictTuple([
    column('latitude', v.pipe(v.number(), v.minValue(-90), v.maxValue(90))),
    column('longitude', v.pipe(v.number(), v.minValue(-180), v.maxValue(180))),
  ]),
  /** Its pieces of land, each an edge and then any holes. */
  pieces: v.pipe(v.array(v.pipe(v.array(RingSchema), v.minLength(1))), v.minLength(1)),
});
export type ThamesArea = v.InferOutput<typeof AreaSchema>;

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const ThamesAreasSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: UNITS,
  perDegree: v.pipe(v.number(), v.integer(), v.minValue(1)),
  /** From west to east. */
  areas: v.pipe(v.array(AreaSchema), v.length(23)),
});
export type ThamesAreas = v.InferOutput<typeof ThamesAreasSchema>;

export const loadThamesAreas = (base: string, fetchJson: Fetch): Promise<ThamesAreas> =>
  getJson(fetchJson, `${base}data/thames-areas.json`, ThamesAreasSchema);

/** The area a place is in, if any. */
export function areaAt({ areas, perDegree }: ThamesAreas, place: Place): ThamesArea | null {
  return (
    areas.find(({ pieces }) =>
      within(
        pieces.flat().map((ring) => finerCorners(ring, perDegree)),
        place,
      ),
    ) ?? null
  );
}
