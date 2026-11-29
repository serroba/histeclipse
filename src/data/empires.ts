/**
 * Borders of past states and empires (`public/data/empires/`), from Cliopatria (Seshat Global
 * History Databank, CC BY 4.0), simplified by the pipeline's `empires` command: one file per
 * century, each polity's territory as rings over a range of astronomical years.
 */

import * as v from 'valibot';

import { elementAt } from '../util/arrays';
import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER_ADDED } from './header';

const year = v.pipe(v.number(), v.integer());

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const IndexSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_ADDED,
  credit: v.pipe(v.string(), v.minLength(1)),
  source: v.pipe(v.string(), v.minLength(1)),
  /** First years (astronomical) of the centuries that have a file. */
  centuries: v.array(year),
});

/** The contract of each of its files, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const CenturySchema = v.strictObject({
  schemaVersion: v.literal(1),
  century: year,
  /** Coordinates are stored as integers: degrees × scale. */
  scale: v.pipe(v.number(), v.gtValue(0)),
  polities: v.array(
    v.strictObject({
      name: v.pipe(v.string(), v.minLength(1)),
      wikipedia: v.string(),
      from: year,
      to: year,
      /** Outer rings as flat [lon, lat, lon, lat, …] × scale. */
      rings: v.array(
        v.pipe(
          v.array(v.pipe(v.number(), v.integer())),
          v.check((ring) => ring.length >= 6 && ring.length % 2 === 0, 'rings are lon/lat pairs'),
        ),
      ),
    }),
  ),
});

export type EmpireIndex = v.InferOutput<typeof IndexSchema>;
export type EmpireCentury = v.InferOutput<typeof CenturySchema>;

/** A polity's territory in degrees: rings of [lon, lat] points. */
export interface Territory {
  readonly name: string;
  readonly wikipedia: string;
  readonly rings: readonly (readonly (readonly [number, number])[])[];
}

export async function loadEmpireIndex(url: string, fetchJson: Fetch): Promise<EmpireIndex> {
  return getJson(fetchJson, url, IndexSchema);
}

export async function loadEmpireCentury(url: string, fetchJson: Fetch): Promise<EmpireCentury> {
  return getJson(fetchJson, url, CenturySchema);
}

/** The century file holding `year`, if there is one. */
export function centuryFor(index: EmpireIndex, year: number): number | null {
  const start = Math.floor(year / 100) * 100;
  return index.centuries.includes(start) ? start : null;
}

/** The territories held in `year`, in degrees. */
export function territoriesIn(century: EmpireCentury, year: number): Territory[] {
  return century.polities
    .filter((polity) => polity.from <= year && year <= polity.to)
    .map(({ name, wikipedia, rings }) => ({
      name,
      wikipedia,
      rings: rings.map((ring) => {
        const points: [number, number][] = [];
        for (let index = 0; index + 1 < ring.length; index += 2) {
          points.push([
            elementAt(ring, index) / century.scale,
            elementAt(ring, index + 1) / century.scale,
          ]);
        }
        return points;
      }),
    }));
}

/**
 * A ring with its longitudes made continuous: a ring crossing the 180° meridian would
 * otherwise jump from +179° to −179° and smear across the whole map. Its points may then run
 * past ±180°; drawing it again shifted by 360° covers the part on the other side.
 */
export function unwrapRing(ring: readonly (readonly [number, number])[]): [number, number][] {
  const out: [number, number][] = [];
  let shift = 0;
  let previous: number | null = null;
  for (const [lon, lat] of ring) {
    if (previous !== null) {
      if (lon - previous > 180) shift -= 360;
      else if (previous - lon > 180) shift += 360;
    }
    previous = lon;
    out.push([lon + shift, lat]);
  }
  return out;
}

/** Rings already unwrapped, by the ring: the maps repaint them often, and they do not change. */
const unwrapped = new WeakMap<
  readonly (readonly [number, number])[],
  readonly [number, number][]
>();

/** `unwrapRing`, remembered for each ring (#1045): repainting a map does not redo it. */
export function unwrappedRing(
  ring: readonly (readonly [number, number])[],
): readonly [number, number][] {
  const known = unwrapped.get(ring);
  if (known !== undefined) return known;
  const points = unwrapRing(ring);
  unwrapped.set(ring, points);
  return points;
}

/**
 * The shifts, of −360°, 0° and 360°, at which an unwrapped ring shows on a map running from
 * −180° to 180° (#1045): one for most, two for a ring across the date line. Drawing only these,
 * not all three, saves the map two copies no one sees.
 */
export function copiesOf(points: readonly (readonly [number, number])[]): readonly number[] {
  let west = Infinity;
  let east = -Infinity;
  for (const [lon] of points) {
    if (lon < west) west = lon;
    if (lon > east) east = lon;
  }
  return [-360, 0, 360].filter((shift) => west + shift < 180 && east + shift > -180);
}

/** Shoelace area of a ring, square degrees (planar; for ranking only). */
export function ringArea(ring: readonly (readonly [number, number])[]): number {
  let total = 0;
  ring.forEach(([x1, y1], index) => {
    const [x2, y2] = elementAt(ring, (index + 1) % ring.length);
    total += x1 * y2 - x2 * y1;
  });
  return Math.abs(total) / 2;
}

/** Where to put a territory's name: the centroid of its largest ring, and that ring's area. */
export function labelPoint(territory: Territory): {
  latitude: number;
  longitude: number;
  area: number;
} {
  let best: readonly (readonly [number, number])[] = [];
  let area = -1;
  for (const ring of territory.rings) {
    const size = ringArea(unwrapRing(ring));
    if (size > area) {
      best = ring;
      area = size;
    }
  }
  // The ring's centroid (its centre of area), so densely drawn coasts don't pull the name.
  const points = unwrapRing(best);
  let lon = 0;
  let lat = 0;
  let twiceArea = 0;
  points.forEach(([x1, y1], index) => {
    const [x2, y2] = elementAt(points, (index + 1) % points.length);
    const cross = x1 * y2 - x2 * y1;
    twiceArea += cross;
    lon += (x1 + x2) * cross;
    lat += (y1 + y2) * cross;
  });
  if (twiceArea === 0) {
    lon = 0;
    lat = 0;
  } else {
    lon /= 3 * twiceArea;
    lat /= 3 * twiceArea;
  }
  const longitude = ((((lon + 180) % 360) + 360) % 360) - 180;
  return { latitude: lat, longitude, area: Math.max(area, 0) };
}

/** A stable colour for a polity: the same name always gets the same hue. */
export function territoryHue(name: string): number {
  let hash = 2166136261;
  for (const char of name) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash % 360;
}

/** A state's name and where it is written on the map. */
export interface NamedPoint {
  readonly name: string;
  readonly latitude: number;
  readonly longitude: number;
  /** How large the state is drawn, where known: the larger ones' changes are named first. */
  readonly area?: number;
}

/**
 * The states named in `after` and not `before` (new, where they are now) and those named only
 * in `before` (gone, where they were), each sorted; a name written twice counts once.
 */
export function stateChangesOnMap(
  before: readonly NamedPoint[],
  after: readonly NamedPoint[],
): readonly {
  readonly name: string;
  readonly kind: 'new' | 'gone';
  readonly point: { readonly latitude: number; readonly longitude: number };
  readonly area: number;
}[] {
  const first = (points: readonly NamedPoint[]) => {
    const byName = new Map<string, NamedPoint>();
    for (const point of points) if (!byName.has(point.name)) byName.set(point.name, point);
    return byName;
  };
  const had = first(before);
  const has = first(after);
  const { appeared, gone } = stateChanges([...had.keys()], [...has.keys()]);
  const at = (point: NamedPoint) => ({ latitude: point.latitude, longitude: point.longitude });
  return [
    ...appeared.flatMap((name) => {
      const point = has.get(name);
      return point === undefined
        ? []
        : [{ name, kind: 'new' as const, point: at(point), area: point.area ?? 0 }];
    }),
    ...gone.flatMap((name) => {
      const point = had.get(name);
      return point === undefined
        ? []
        : [{ name, kind: 'gone' as const, point: at(point), area: point.area ?? 0 }];
    }),
  ];
}

/** The states that `after` has and `before` lacks, and those gone from it, each sorted. */
export function stateChanges(
  before: readonly string[],
  after: readonly string[],
): { readonly appeared: readonly string[]; readonly gone: readonly string[] } {
  const had = new Set(before);
  const has = new Set(after);
  const sorted = (names: Iterable<string>) => [...names].sort((a, b) => a.localeCompare(b));
  return {
    appeared: sorted([...has].filter((name) => !had.has(name))),
    gone: sorted([...had].filter((name) => !has.has(name))),
  };
}

/** How a name is compared across sources: case, accents and a leading "the" aside. */
function nameKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/^the\s+/, '')
    .trim();
}

/** The angle between two places on the globe, degrees. */
function degreesApart(a: NamedPoint, b: NamedPoint): number {
  const radians = Math.PI / 180;
  const cos =
    Math.sin(a.latitude * radians) * Math.sin(b.latitude * radians) +
    Math.cos(a.latitude * radians) *
      Math.cos(b.latitude * radians) *
      Math.cos((a.longitude - b.longitude) * radians);
  return Math.acos(Math.min(1, Math.max(-1, cos))) / radians;
}

/**
 * Where a second source names a state the first names too, within `maxDegrees` of it: the
 * second's names to leave out, by index, and the first's names to mark as given by both.
 * With borders from both sources, the same state named twice side by side was clutter (#163).
 */
export function namedByBoth(
  first: readonly NamedPoint[],
  second: readonly NamedPoint[],
  maxDegrees = 10,
): { readonly repeated: ReadonlySet<number>; readonly shared: ReadonlySet<string> } {
  const byKey = new Map<string, NamedPoint[]>();
  for (const point of first) {
    const key = nameKey(point.name);
    byKey.set(key, [...(byKey.get(key) ?? []), point]);
  }
  const repeated = new Set<number>();
  const shared = new Set<string>();
  second.forEach((point, index) => {
    const match = byKey
      .get(nameKey(point.name))
      ?.find((candidate) => degreesApart(candidate, point) <= maxDegrees);
    if (match === undefined) return;
    repeated.add(index);
    shared.add(match.name);
  });
  return { repeated, shared };
}
