/**
 * What the halo carries, from what has loaded (#2184): the curve picked, laid out once and kept;
 * the list's rows, note and small drawings; and the halo in words.
 */

import { loadPathways } from '../../data/emissions';
import type { HaloCurveId } from '../../data/haloCurves';
import { loadOnce, type LoadOnce, type LoadOnceOptions } from '../../state/loadOnce';
import { getJson, type Fetch } from '../../util/fetchJson';
import { fuelCurve, type HaloCurve } from './curve';
import { curveRows, listNote, sparkLines, type SparkLine } from './curveList';
import type { CurvePickerView } from './curvePicker';
import { greatCurve, greatSaid } from './greatCurve';
import { loadGreats, type Greats } from './greats';
import { co2Short, ExtractionSchema, heldYear, saidWords, type Extraction } from './model';
import {
  pathFollowed,
  pathNowSaid,
  pathsAhead,
  pathShort,
  pathsSaid,
  type PathAhead,
  type YearAhead,
} from './paths';

/** The feature's files, each fetched once when first wanted. */
interface ExtractionLoads {
  readonly data: LoadOnce<Extraction>;
  readonly ahead: LoadOnce<readonly PathAhead[]>;
  readonly curves: LoadOnce<Greats>;
}

export function extractionLoads(
  context: LoadOnceOptions<unknown>['context'] & {
    readonly base: string;
    readonly fetchJson: Fetch;
  },
): ExtractionLoads {
  const data = loadOnce<Extraction>({
    fetch: () =>
      getJson(
        context.fetchJson,
        `${context.base}data/extraction/fossil-co2.json`,
        ExtractionSchema,
      ),
    what: 'the fossil carbon record',
    context,
  });
  const ahead = loadOnce<readonly PathAhead[]>({
    fetch: () =>
      loadPathways(`${context.base}data/ssp-pathways/index.json`, context.fetchJson).then(
        pathsAhead,
      ),
    what: 'the paths to 2100',
    context,
  });
  const curves = loadOnce<Greats>({
    fetch: () => loadGreats(context.base, context.fetchJson),
    what: 'the curves round the Earth',
    context,
  });
  return { data, ahead, curves };
}

/** No paths, or no curves: not yet loaded, or failed. */
const NO_PATHS: readonly PathAhead[] = [];
const NO_GREATS: Greats = new Map();

/** What `make` gives, kept until one of what it is made from changes: the halo is laid out once. */
function kept<Of extends readonly unknown[], T>(make: (...of: Of) => T): (...of: Of) => T {
  let last: { readonly of: Of; readonly is: T } | null = null;
  return (...of) => {
    const same = last?.of.every((each, i) => each === of[i]) === true;
    if (last === null || !same) last = { of, is: make(...of) };
    return last.is;
  };
}

/** The curves' small drawings, those loaded. */
function sparksOf(co2: HaloCurve, greats: Greats, picked: YearAhead['picked'] | null) {
  const sparks = new Map<HaloCurveId, readonly SparkLine[]>([['co2', sparkLines(co2)]]);
  for (const [id, great] of greats) sparks.set(id, sparkLines(greatCurve(id, great, picked)));
  return sparks;
}

/** What the halo and its list show, for the curve carried, a year, and the path followed. */
interface CarriedCurves {
  /** Null until what it needs has loaded, or where that failed. */
  readonly curveOf: (
    carried: HaloCurveId,
    extraction: Extraction,
    follows: YearAhead | null,
  ) => HaloCurve | null;
  readonly pickerView: (
    carried: HaloCurveId,
    extraction: Extraction,
    curve: HaloCurve | null,
    shown: number,
    follows: YearAhead | null,
  ) => CurvePickerView;
  readonly words: (
    carried: HaloCurveId,
    extraction: Extraction,
    curve: HaloCurve | null,
    shown: number,
    follows: YearAhead | null,
  ) => string;
}

export function carriedCurves({ ahead, curves }: ExtractionLoads): CarriedCurves {
  const co2Curve = kept(fuelCurve);
  const pickedCurve = kept(greatCurve);
  const drawings = kept(sparksOf);

  /** What the halo carries: null until what it needs has loaded, or where that failed. */
  function curveOf(
    carried: HaloCurveId,
    extraction: Extraction,
    follows: YearAhead | null,
  ): HaloCurve | null {
    if (carried !== 'co2') {
      const great = curves.value()?.get(carried);
      return great === undefined ? null : pickedCurve(carried, great, follows?.picked ?? null);
    }
    // The halo waits for the paths, or for word that they failed: it is laid out once.
    const settled = ahead.status() === 'loaded' || ahead.status() === 'failed';
    return settled ? co2Curve(extraction, ahead.value() ?? NO_PATHS) : null;
  }

  function pickerView(
    carried: HaloCurveId,
    extraction: Extraction,
    curve: HaloCurve | null,
    shown: number,
    follows: YearAhead | null,
  ): CurvePickerView {
    const paths = ahead.value() ?? NO_PATHS;
    const greats = curves.value() ?? NO_GREATS;
    const followed = pathFollowed(paths, follows);
    const co2 =
      followed === null ? co2Short(extraction, shown) : pathShort(followed.path, followed.year);
    return {
      picked: carried,
      rows: curveRows(co2, greats, shown, follows),
      note: curve === null ? '' : listNote(curve, shown, follows),
      sparks: drawings(co2Curve(extraction, paths), greats, follows?.picked ?? null),
    };
  }

  /** The halo in words: fossil CO₂'s year and paths, or the picked curve's. */
  function words(
    carried: HaloCurveId,
    extraction: Extraction,
    curve: HaloCurve | null,
    shown: number,
    follows: YearAhead | null,
  ): string {
    if (carried !== 'co2') {
      if (curve !== null) return greatSaid(curve, shown, follows);
      return curves.status() === 'failed' ? 'Could not load the curve.' : 'Loading the curve…';
    }
    const paths = ahead.value() ?? NO_PATHS;
    const followed = pathFollowed(paths, follows);
    return [
      saidWords(extraction, heldYear(extraction, shown)),
      followed === null ? '' : pathNowSaid(followed.path, followed.year),
      pathsSaid(paths),
    ]
      .filter(Boolean)
      .join(' ');
  }

  return { curveOf, pickerView, words };
}
