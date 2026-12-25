/**
 * What the halo carries (#2184), whichever curve is picked: its record, a value a year in one or
 * more bands, the paths that carry it on, and its words for a year. Fossil CO₂ comes in its fuels
 * (`fuelCurve`); the other six from the Great Acceleration's file (`greatCurve.ts`). Values are
 * what the halo draws, counted from its circle.
 *
 * Pure.
 */

import type { HaloCurveId } from '../../data/haloCurves';
import {
  FUEL_TINT,
  FUELS,
  halfwayYear,
  nowWords,
  worldByFuel,
  worldTotals,
  type Extraction,
  type Fuel,
  type Tint,
} from './model';
import { pathEnd, pathNowWords, type PathAhead } from './paths';

/** One band of the halo, its values stacked on those of the bands before it. */
interface HaloBand {
  /** Named in the band where it is thick enough; none for a curve that is one band. */
  readonly name: string | null;
  readonly values: readonly number[];
  /** Its colour at its inner edge, and at its outer one for a value. */
  readonly inner: Tint;
  readonly outer: (value: number) => Tint;
}

/** What the halo draws, whatever it is of: the metals' halo (#2075) is drawn from one too. */
export interface HaloDrawing {
  /** The record's first and last years. */
  readonly first: number;
  readonly last: number;
  /** The first and last years round the circle. */
  readonly opens: number;
  readonly closes: number;
  readonly bands: readonly HaloBand[];
  /** The bands' sum, each year. */
  readonly totals: readonly number[];
  /** The year by which half of it all had come, for a yearly amount that adds up. */
  readonly halfway: number | null;
  /** How the halfway year is said, where it is not half of it all. */
  readonly halfWords?: (year: number) => string;
  /** The paths ahead, lowest emissions first; none until loaded. */
  readonly paths: readonly PathAhead[];
  /** The paths end close together: they are named in a column clear of them all. */
  readonly close: boolean;
  /**
   * On a tall screen its figure stands over the Earth: with no paths the record's last year is at
   * the foot of the circle, where the years bar leaves no room under it.
   */
  readonly withinOnTall?: true;
  /** What the halo says of a year of the record, and of one past today on a path. */
  readonly nowWords: (year: number) => string;
  readonly aheadWords: (path: PathAhead, year: number) => string;
}

/** One of the curves Extraction's halo may carry. */
export interface HaloCurve extends HaloDrawing {
  readonly id: HaloCurveId;
}

const FUEL_NAMES: Readonly<Record<Fuel, string>> = {
  coal: 'Coal',
  oil: 'Oil',
  gas: 'Gas',
  rest: 'Cement, flaring',
};

/** How much of its colour a fuel's band keeps at its inner edge. */
const INNER_EDGE = 0.75;

/** Fossil CO₂, coal nearest the Earth, then oil, gas, and cement with flaring. */
export function fuelCurve(extraction: Extraction, paths: readonly PathAhead[]): HaloCurve {
  const byFuel = worldByFuel(extraction);
  return {
    id: 'co2',
    first: extraction.first,
    last: extraction.last,
    opens: extraction.first,
    closes: paths.reduce((end, path) => Math.max(end, pathEnd(path)), extraction.last),
    bands: FUELS.map((fuel) => {
      const [r, g, b] = FUEL_TINT[fuel];
      return {
        name: FUEL_NAMES[fuel],
        values: byFuel[fuel],
        inner: [r * INNER_EDGE, g * INNER_EDGE, b * INNER_EDGE],
        outer: () => FUEL_TINT[fuel],
      };
    }),
    totals: worldTotals(extraction),
    halfway: halfwayYear(extraction),
    paths,
    close: false,
    nowWords: (year) => nowWords(extraction, year),
    aheadWords: pathNowWords,
  };
}
