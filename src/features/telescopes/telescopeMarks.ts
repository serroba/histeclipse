/**
 * The Telescopes layer's ground telescopes in a year (#848): each that was working, or being
 * built, then, at its site; those within a few kilometres of each other (Keck and Subaru on
 * Mauna Kea) gathered on one marker, named together, and what the layer says it shows.
 *
 * Pure: no DOM.
 */

import { stateIn, type Telescope, type Telescopes } from '../../data/telescopes';
import { astronomicalYear, formatYear } from '../../time/year';

type Ground = Extract<Telescope, { kind: 'ground' }>;

/** Telescopes within this many kilometres share a marker. */
const GATHER_KM = 5;
const EARTH_KM = 6371;

export interface TelescopeMark {
  /** What a tap picks: the telescopes' ids, joined. */
  readonly key: string;
  readonly point: { readonly latitude: number; readonly longitude: number };
  readonly telescopes: readonly Ground[];
  /** Whether every telescope on it is still being built. */
  readonly building: boolean;
  /** Its name: one telescope's, or the site's first word and how many. */
  readonly name: string;
}

function kmBetween(a: Ground['site'], b: Ground['site']): number {
  const toRadians = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * toRadians;
  const dLon = (b.longitude - a.longitude) * toRadians;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * toRadians) * Math.cos(b.latitude * toRadians) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** The ground telescopes working or being built in `year`, gathered by site, in the record's order. */
export function groundMarks(record: Telescopes, year: number): TelescopeMark[] {
  const groups: Ground[][] = [];
  for (const telescope of record.telescopes) {
    if (telescope.kind !== 'ground' || stateIn(telescope, year) === null) continue;
    const near = groups.find((group) => {
      const [first] = group;
      return first !== undefined && kmBetween(first.site, telescope.site) <= GATHER_KM;
    });
    if (near === undefined) groups.push([telescope]);
    else near.push(telescope);
  }
  return groups.flatMap((group) => {
    const [first] = group;
    if (first === undefined) return [];
    return [
      {
        key: group.map((telescope) => telescope.id).join('+'),
        point: { latitude: first.site.latitude, longitude: first.site.longitude },
        telescopes: group,
        building: group.every((telescope) => stateIn(telescope, year) === 'building'),
        name: group.map((telescope) => telescope.name).join(' · '),
      },
    ];
  });
}

/** What the layer says it shows in `year`. */
export function telescopesText(marks: readonly TelescopeMark[], year: number): string {
  const when = formatYear(astronomicalYear(year));
  const working = marks.flatMap((mark) =>
    mark.telescopes.filter((telescope) => stateIn(telescope, year) === 'working'),
  );
  const building = marks.flatMap((mark) =>
    mark.telescopes.filter((telescope) => stateIn(telescope, year) === 'building'),
  );
  if (working.length === 0 && building.length === 0) {
    return `None of the great telescopes on the ground had seen first light by ${when}: Herschel’s 40-foot was the first of them, in 1789.`;
  }
  const being = building.length === 0 ? '' : `, and ${String(building.length)} being built`;
  return `${String(working.length)} of the great telescopes on the ground working in ${when}${being}; tap one to fly to it.`;
}
