/**
 * Caves and their dated speleothems (`public/data/caves.json`), by the pipeline's `caves` command
 * from SISALv3 (Kaushal et al. 2024): each cave's place, the stalagmites and flowstones from it in
 * the database, the years each grew over (years before 1950), and how many of its dates each
 * clock gave; with the cave's published references (#1493).
 */

import * as v from 'valibot';

import type { GeoPoint } from '../core/geo';
import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER } from './header';

const integer = v.pipe(v.number(), v.integer());
const count = v.pipe(integer, v.minValue(1));

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const CavesSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.literal('years before 1950'),
  caves: v.array(
    v.strictObject({
      /** SISAL's site id. */
      id: integer,
      name: v.pipe(v.string(), v.minLength(1)),
      latitude: v.pipe(v.number(), v.minValue(-90), v.maxValue(90)),
      longitude: v.pipe(v.number(), v.minValue(-180), v.maxValue(180)),
      /** Its speleothems in the database, the oldest first. */
      speleothems: v.pipe(
        v.array(
          v.strictObject({
            /** SISAL's entity id. */
            id: integer,
            name: v.pipe(v.string(), v.minLength(1)),
            /** As SISAL names it: stalagmite, flowstone, composite… */
            kind: v.pipe(v.string(), v.minLength(1)),
            /** The youngest age in its record, years before 1950 (below 0 after 1950). */
            youngest: integer,
            /** The oldest age in its record, years before 1950. */
            oldest: integer,
            /** How many of its dates each clock gave: `u-th` and `radiocarbon`. */
            dates: v.strictObject({
              'u-th': v.optional(count),
              radiocarbon: v.optional(count),
            }),
          }),
        ),
        v.minLength(1),
      ),
      /** The publications its records come from, to cite with them; `doi` where one is known. */
      references: v.array(
        v.strictObject({
          citation: v.pipe(v.string(), v.minLength(1)),
          doi: v.nullable(v.pipe(v.string(), v.minLength(1))),
        }),
      ),
    }),
  ),
});

export type Caves = v.InferOutput<typeof CavesSchema>;
export type Cave = Caves['caves'][number];
export type Speleothem = Cave['speleothems'][number];

export async function loadCaves(url: string, fetchJson: Fetch): Promise<Caves> {
  return getJson(fetchJson, url, CavesSchema);
}

/** A cave as the globe marks it: those of its speleothems growing at the moment shown. */
export interface CaveMark {
  readonly cave: Cave;
  readonly point: GeoPoint;
  readonly growing: readonly Speleothem[];
}

/** The caves with a speleothem growing `yearsAgo` years before 1950, each with those growing. */
export function cavesAt(data: Caves, yearsAgo: number): readonly CaveMark[] {
  return data.caves.flatMap((cave) => {
    const growing = cave.speleothems.filter(
      (each) => each.youngest <= yearsAgo && yearsAgo <= each.oldest,
    );
    return growing.length === 0
      ? []
      : [{ cave, point: { latitude: cave.latitude, longitude: cave.longitude }, growing }];
  });
}

/** An age before 1950, to a sensible precision: "64,100 years ago", "1,230 years ago", "2000 CE". */
export function ageText(yearsBefore1950: number): string {
  if (yearsBefore1950 < 0) return `${String(1950 - yearsBefore1950)} CE`;
  const step = yearsBefore1950 >= 10_000 ? 100 : 10;
  return `${(Math.round(yearsBefore1950 / step) * step).toLocaleString('en')} years ago`;
}

/** What a speleothem is and the years it grew over: "stalagmite, 64,100 to 20,000 years ago". */
export function speleothemText(speleothem: Speleothem): string {
  const youngest = ageText(speleothem.youngest);
  const span =
    speleothem.youngest < 0
      ? `${ageText(speleothem.oldest)} to ${youngest}`
      : `${ageText(speleothem.oldest).replace(/ years ago$/, '')} to ${youngest}`;
  return `${speleothem.kind}, ${span}`;
}

/** How many dates each clock gave a speleothem, in words: "12 uranium–thorium, 2 radiocarbon". */
export function datesText(speleothem: Speleothem): string {
  const parts = [
    ...(speleothem.dates['u-th'] === undefined
      ? []
      : [`${String(speleothem.dates['u-th'])} uranium–thorium`]),
    ...(speleothem.dates.radiocarbon === undefined
      ? []
      : [`${String(speleothem.dates.radiocarbon)} radiocarbon`]),
  ];
  return parts.length === 0 ? 'no dates the database names' : `${parts.join(', ')} dates`;
}

/** What the layer says at the moment shown. */
export function cavesText(marks: readonly CaveMark[], total: number): string {
  if (marks.length === 0)
    return `Caves: none of the ${String(total)} caves has a speleothem growing now.`;
  const growing = marks.reduce((sum, mark) => sum + mark.growing.length, 0);
  return `Caves: ${String(marks.length)} of ${String(total)} with a speleothem growing now (${String(growing)} in all), each dated in the rock it grew, mostly by uranium–thorium.`;
}
