/**
 * The wild fish landed from each of FAO's sea areas, each year since 1950 (#2081), and the fish
 * the world farms (#2349), `public/data/fishing.json`: written by the pipeline's `fishing`
 * command from [FAO's catches and farms](fishstat) and [its fishing areas](faoFishingAreas), CC BY 4.0. The catches
 * projected for the climate's futures are another file, `fishCatch.ts`.
 */

import * as v from 'valibot';

import { column } from '../util/column';
import { getJson, type Fetch } from '../util/fetchJson';
import { arePackedRings, corners, type Rings } from '../util/packedRings';
import { HEADER } from './header';

const text = v.pipe(v.string(), v.minLength(1));
const year = v.pipe(v.number(), v.integer(), v.minValue(1900), v.maxValue(2100));
/** Thousand tonnes in each year. */
const catches = v.array(v.pipe(v.number(), v.integer(), v.minValue(0)));

/** The file's contract, published by `dataContracts.test.ts` (#1320). */
export const FishingSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: v.strictObject({ catch: text, sea: text, outline: text }),
    first: year,
    last: year,
    /** From the world's rivers and lakes. */
    inland: catches,
    /** Raised on the world's farms, inland and at sea. */
    farmed: catches,
    /** Each area's name, thousand square kilometres of sea, catch by the year, and outline. */
    areas: v.pipe(
      v.array(
        v.strictTuple([
          column('name', text),
          column('sea', v.pipe(v.number(), v.integer(), v.minValue(1))),
          column('catch', catches),
          column('outline', v.array(v.array(v.pipe(v.number(), v.integer())))),
        ]),
      ),
      v.minLength(1),
    ),
  }),
  v.check(
    ({ first, last, inland, farmed, areas }) =>
      [inland, farmed, ...areas.map(([, , landed]) => landed)].every(
        (each) => each.length === last - first + 1,
      ),
    'a catch for each year',
  ),
  v.check(({ areas }) => areas.every(([, , , rings]) => arePackedRings(rings)), 'outlines'),
);

export interface SeaArea {
  readonly name: string;
  /** Square kilometres of sea. */
  readonly sea: number;
  /** Tonnes landed, by the year from the record's first. */
  readonly landed: readonly number[];
  readonly rings: Rings;
}

export interface Fishing {
  readonly first: number;
  readonly last: number;
  readonly areas: readonly SeaArea[];
  /** Million tonnes from all the sea, and from rivers and lakes, by the year. */
  readonly sea: readonly number[];
  readonly inland: readonly number[];
  /** Million tonnes caught wild, sea and inland together, and raised on farms, by the year. */
  readonly wild: readonly number[];
  readonly farmed: readonly number[];
}

const millions = (thousands: number): number => Math.round(thousands / 100) / 10;

/** What is worked out of the file, for the globe and the strip under the years. */
function fishingOf(file: v.InferOutput<typeof FishingSchema>): Fishing {
  const { first, last, areas, inland, farmed } = file;
  const sea = inland.map((_, at) =>
    areas.reduce((sum, [, , landed]) => sum + (landed[at] ?? 0), 0),
  );
  return {
    first,
    last,
    areas: areas.map(([name, sea, landed, rings]) => ({
      name,
      sea: sea * 1000,
      landed: landed.map((thousands) => thousands * 1000),
      rings: rings.map(corners),
    })),
    sea: sea.map(millions),
    inland: inland.map(millions),
    wild: inland.map((thousands, at) => millions(thousands + (sea[at] ?? 0))),
    farmed: farmed.map(millions),
  };
}

export async function loadFishing(base: string, fetchJson: Fetch): Promise<Fishing> {
  return fishingOf(await getJson(fetchJson, `${base}data/fishing.json`, FishingSchema));
}

/** The kilograms landed in `year` from each square kilometre of the area's sea. */
export function landedPerKm({ first }: Fishing, { landed, sea }: SeaArea, year: number): number {
  return ((landed[year - first] ?? 0) * 1000) / sea;
}

/**
 * "79.6 million tonnes, 4.7 times 1950’s"; past the record's last year, that year's, and before
 * its first, the first's.
 */
export function landedText({ first, last, sea }: Fishing, year: number): string {
  const at = Math.max(first, Math.min(year, last));
  const [now, then] = [sea[at - first] ?? 0, sea[0] ?? 1];
  const more = at === first ? '' : `, ${(now / then).toFixed(1)} times ${String(first)}’s`;
  return `${now.toFixed(1)} million tonnes${more}`;
}
