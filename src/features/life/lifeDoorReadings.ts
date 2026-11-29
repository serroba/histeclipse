/**
 * The doors between continents as the literature dates them
 * (`public/data/life-stories/door-readings.json`), by the pipeline's `life_door_readings`: for
 * each named door (Bering, Panama, Drake…), the land pair it lies between and what each study
 * says of when it joined or opened, kept by hand and cited. The doors' own file is the elevation
 * maps' reading (`lifeDoors`); this is told beside it, each study apart, and where the two differ
 * the difference is said, not settled.
 */

import * as v from 'valibot';

import { HEADER } from '../../data/header';
import { column } from '../../util/column';
import { getJson, type Fetch } from '../../util/fetchJson';
import { APART, doorAt, LAND, SHELF, type DoorState, type LifeDoors } from './lifeDoors';
import type { DoorRow } from './doors';

const Text = v.pipe(v.string(), v.minLength(1));
const Ma = v.pipe(v.number(), v.minValue(0));

const ReadingSchema = v.pipe(
  v.strictObject({
    /** The study's key in the registry of sources. */
    source: Text,
    /** Whose it is, in a few words: "O'Dea et al. 2016". */
    name: Text,
    /** What it dates: land joining the two, or a seaway opening between them. */
    event: v.picklist(['joined', 'opened']),
    /** The age it gives, or the span: the older end first. */
    from: Ma,
    to: Ma,
    /** What it says, in a sentence of our own. */
    text: Text,
  }),
  v.check((reading) => reading.from >= reading.to, 'a span runs from older to younger'),
);

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const DoorReadingsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  doors: v.pipe(
    v.array(
      v.strictObject({
        id: v.pipe(v.string(), v.regex(/^[a-z]+$/)),
        /** Its name: "The Isthmus of Panama". */
        name: Text,
        /** The two lands it lies between, by the names the doors' file gives them. */
        lands: v.tuple([column('land', Text), column('other land', Text)]),
        readings: v.pipe(v.array(ReadingSchema), v.minLength(1)),
      }),
    ),
    v.minLength(1),
  ),
});

export type LifeDoorReadings = v.InferOutput<typeof DoorReadingsSchema>;
export type NamedDoor = LifeDoorReadings['doors'][number];
export type DoorReading = NamedDoor['readings'][number];

export async function loadLifeDoorReadings(
  url: string,
  fetchJson: Fetch,
): Promise<LifeDoorReadings> {
  return getJson(fetchJson, url, DoorReadingsSchema);
}

/** The named doors on a chart's door rows, each with its row. */
export function namedOn(
  readings: LifeDoorReadings,
  doors: LifeDoors,
  rows: readonly DoorRow[],
): { readonly door: NamedDoor; readonly row: DoorRow }[] {
  return readings.doors.flatMap((door) => {
    const [a, b] = door.lands.map((land) => doors.lands.indexOf(land));
    const row = rows.find(
      (each) =>
        (each.door.a === a && each.door.b === b) || (each.door.a === b && each.door.b === a),
    );
    return row === undefined ? [] : [{ door, row }];
  });
}

/** The readings whose date or span falls in a step `stepMa` wide centred on `ma`. */
export function readingsAt(door: NamedDoor, ma: number, stepMa: number): readonly DoorReading[] {
  const [older, younger] = [ma + stepMa / 2, ma - stepMa / 2];
  return door.readings.filter((reading) => reading.to < older && reading.from >= younger);
}

const STATE_SAID: Readonly<Record<DoorState, string>> = {
  [APART]: 'sea between',
  [SHELF]: 'a shallow sea between',
  [LAND]: 'joined by land',
};

export function stateSaid(state: DoorState): string {
  return STATE_SAID[state];
}

/**
 * What the elevation maps read of a door, in a sentence: how it stands today and since when,
 * and how it stood before that.
 */
export function mapsSay(doors: LifeDoors, row: DoorRow): string {
  const { door } = row;
  const now = doorAt(doors, door, 0);
  const changed = doors.steps.findIndex((ma) => doorAt(doors, door, ma) !== now);
  if (changed < 0) {
    return `The elevation maps read ${stateSaid(now)} at every step back to ${String(doors.steps.at(-1) ?? 0)} million years ago.`;
  }
  const since = doors.steps[changed - 1] ?? 0;
  const before = doorAt(doors, door, doors.steps[changed] ?? 0);
  return since === 0
    ? `The elevation maps read ${stateSaid(now)} today, and ${stateSaid(before)} 5 million years ago.`
    : `The elevation maps read ${stateSaid(now)} since ${String(since)} million years ago, and ${stateSaid(before)} at ${String(doors.steps[changed] ?? 0)}.`;
}

/** When the maps show a change between two steps: the younger and the older step, Ma. */
export interface MapsChange {
  readonly younger: number;
  readonly older: number;
}

/** How near a reading a change on the maps must fall to be set beside it, million years. */
export const NEAR_MA = 10;

/**
 * The change of the reading's kind on the maps nearest its date: a join where the younger step
 * reads land and the older does not, an opening the other way. Null where the maps show none
 * within `NEAR_MA` of its date or span.
 */
export function mapsChange(
  doors: LifeDoors,
  row: DoorRow,
  reading: DoorReading,
): MapsChange | null {
  const middle = (reading.from + reading.to) / 2;
  let nearest: MapsChange | null = null;
  doors.steps.forEach((younger, at) => {
    const older = doors.steps[at + 1];
    if (older === undefined) return;
    const [then, before] = [doorAt(doors, row.door, younger), doorAt(doors, row.door, older)];
    const joined = then === LAND && before !== LAND;
    const opened = then !== LAND && before === LAND;
    if (!(reading.event === 'joined' ? joined : opened)) return;
    if (younger > reading.from + NEAR_MA || older < reading.to - NEAR_MA) return;
    const off = (change: MapsChange): number =>
      Math.abs((change.younger + change.older) / 2 - middle);
    const change = { younger, older };
    if (nearest === null || off(change) < off(nearest)) nearest = change;
  });
  return nearest;
}

/** Whether a reading's date or span meets the maps' change: within its two steps. */
export function agrees(reading: DoorReading, change: MapsChange): boolean {
  return reading.to <= change.older && reading.from >= change.younger;
}
