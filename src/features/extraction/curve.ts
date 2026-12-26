/**
 * What the halo carries (#2184), whichever curve is picked: its record, a value a year in one or
 * more bands, the paths that carry it on, and its words for a year. Fossil CO₂ comes in its fuels
 * (`fuelCurve`); the other six from the Great Acceleration's file (`greatCurve.ts`). Values are
 * what the halo draws, counted from its circle.
 *
 * Pure.
 */

import type { HaloCurveId } from '../../data/haloCurves';
import type { ScenarioId } from '../../data/warmingTypes';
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
export interface HaloBand {
  /** Named in the band where it is thick enough; none for a curve that is one band. */
  readonly name: string | null;
  readonly values: readonly number[];
  /** Its colour at its inner edge, and at its outer one for a value. */
  readonly inner: Tint;
  readonly outer: (value: number) => Tint;
}

/** A path's own bands past the record, from its first year. */
export interface PathBands {
  readonly first: number;
  readonly bands: readonly HaloBand[];
  readonly inward: HaloBand;
}

/**
 * A curve some of whose causes take away from the others (#2062): these run inwards from the
 * circle, towards the Earth, and a line over the bands is what is left. Its paths' values are
 * what is left too, and past today the path followed has bands of its own.
 */
interface HaloSplit {
  /** Its values are how much it takes away, never below zero. */
  readonly inward: HaloBand;
  /** What is left each year of the record. */
  readonly net: readonly number[];
  /** The most the inward band takes away in any year, of the record or a path. */
  readonly depth: number;
  /** The most any path's outward bands reach, each year from its first. */
  readonly crest: { readonly first: number; readonly values: readonly number[] };
  readonly ahead: ReadonlyMap<ScenarioId, PathBands>;
}

/**
 * A line over the bands (#2080), a value a year on their scale: what they are measured against,
 * or another study's figures.
 */
export interface HaloLine {
  /** Named beside it, in its colour; none where the key says what it is. */
  readonly name: string | null;
  readonly first: number;
  readonly values: readonly number[];
  /** Its colour on the page. */
  readonly tint: Tint;
}

/** A colour of the page as a style says it. */
export const cssOf = (tint: Tint): string =>
  `rgb(${tint.map((part) => String(Math.round(part * 255))).join(' ')})`;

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
  /** The first year its source projects, where the bands run on past what was counted (#2080). */
  readonly projectedFrom?: number;
  /** Lines over the bands (#2080). */
  readonly lines?: readonly HaloLine[];
  /**
   * The year marked across the bands once it has come: that by which half of it all had, for a
   * yearly amount that adds up.
   */
  readonly halfway: number | null;
  /** How that year is said, where it is not half of it all. */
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
  /** Bands that run inwards, and what is left; none where every band adds (#2062). */
  readonly split?: HaloSplit;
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
