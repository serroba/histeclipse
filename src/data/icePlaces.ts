/**
 * Where the ice and the frozen ground change (#529): the glaciers' 19 regions (GlaMBIE, with
 * Hugonnet et al.'s surface heights beside it), the boreholes that measure the permafrost's
 * temperature (GTN-P), and the share of the ground with permafrost on a 0.5° map (ESA CCI).
 *
 * Pure.
 */

import type { GeoPoint } from '../core/geo';
import type { IceFiles } from './iceRecords';

export type GlacierRegion = IceFiles['glaciers']['regions'][number];
export type Borehole = IceFiles['permafrost']['boreholes']['sites'][number];
export type FrozenGround = IceFiles['permafrost']['extent']['map'];

export interface GlacierPlace {
  readonly region: GlacierRegion;
  readonly point: GeoPoint;
  /** Its mass at the end of each year against the end of 1999, Gt. */
  readonly mass: readonly number[];
}

export interface IcePlaces {
  readonly glaciers: readonly GlacierPlace[];
  readonly boreholes: readonly Borehole[];
  /** The years of each borehole's temperatures. */
  readonly boreholeYears: readonly number[];
  readonly ground: FrozenGround;
}

/**
 * Where each region's mark stands, by its number in the Randolph Glacier Inventory. The record
 * gives a region no point, so each was chosen by hand, on or near the region's largest ice: a
 * place for the mark, not a measurement.
 */
const MARK_AT: Readonly<Record<number, readonly [latitude: number, longitude: number]>> = {
  1: [60.5, -142],
  2: [51.5, -122],
  3: [80, -78],
  4: [68, -68],
  5: [70.5, -28],
  6: [64.6, -17.5],
  7: [78.8, 17],
  8: [65, 14],
  9: [76, 62],
  10: [50, 87.5],
  11: [46.3, 9],
  12: [42.8, 43.5],
  13: [40, 78],
  14: [36, 75],
  15: [28.5, 88],
  16: [-9.5, -77.5],
  17: [-49, -73.5],
  18: [-43.6, 170.2],
  19: [-71, -70],
};

export function icePlaces({
  glaciers,
  permafrost,
}: Pick<IceFiles, 'glaciers' | 'permafrost'>): IcePlaces {
  return {
    glaciers: glaciers.regions.map((region) => {
      const at = MARK_AT[region.rgi];
      if (at === undefined) throw new Error(`No place for the glaciers of ${region.label}`);
      let sum = 0;
      return {
        region,
        point: { latitude: at[0], longitude: at[1] },
        mass: region.calendar.gt.map((gt) => (sum += gt)),
      };
    }),
    boreholes: permafrost.boreholes.sites,
    boreholeYears: permafrost.boreholes.years,
    ground: permafrost.extent.map,
  };
}

/** The year whose glaciers are shown: held at the record's last; null before it starts. */
export function glacierYear({ glaciers }: IcePlaces, year: number): number | null {
  const years = glaciers[0]?.region.calendar.years ?? [];
  const [first] = years;
  const last = years.at(-1);
  if (first === undefined || last === undefined || year < first) return null;
  return Math.min(year, last);
}

/** Whether the boreholes show: from the first year they were compared. */
export const boreholesIn = ({ boreholeYears }: IcePlaces, year: number): boolean =>
  year >= (boreholeYears[0] ?? Infinity);

/** A period such as "2003–2007", as its two years. */
function yearsOf(period: string): readonly [number, number] {
  const [from = NaN, to = NaN] = period.split('–').map(Number);
  return [from, to];
}

/** Which of the map's two periods is nearer the year; null before the first starts. */
export function groundPeriod({ ground }: IcePlaces, year: number): 0 | 1 | null {
  const [first, second] = ground.periods.map(yearsOf);
  if (first === undefined || second === undefined || year < first[0]) return null;
  return year - first[1] <= second[0] - year ? 0 : 1;
}

/** Violet: clear of the sea’s blue and the ice’s white. */
const GROUND_COLOUR = [150, 120, 255] as const;
/** How strongly ground that all has permafrost is coloured, of 255. */
const STRONGEST = 150;

/** The map in a period as an image: the whole Earth, 90°N first, a pixel a cell. */
export function groundPixels(
  ground: FrozenGround,
  period: 0 | 1,
): { width: number; height: number; data: Uint8ClampedArray } {
  const { cellDegrees, south, west, cells } = ground;
  const width = Math.round(360 / cellDegrees);
  const height = Math.round(180 / cellDegrees);
  const data = new Uint8ClampedArray(width * height * 4);
  const bottom = Math.round((south + 90) / cellDegrees);
  const left = Math.round((west + 180) / cellDegrees);
  for (const [row, column, ...shares] of cells) {
    const share = shares[period];
    if (share === null) continue;
    const at = ((height - 1 - bottom - row) * width + left + column) * 4;
    data.set([...GROUND_COLOUR, Math.round((STRONGEST * share) / 100)], at);
  }
  return { width, height, data };
}
