/**
 * What the halo carries, from what has loaded (#2184): the curve picked, laid out once and kept;
 * the list's rows, note and small drawings; and the halo in words.
 */

import { loadPathways } from '../../data/emissions';
import type { HaloCurveId } from '../../data/haloCurves';
import { loadOnce, type LoadOnce, type LoadOnceOptions } from '../../state/loadOnce';
import { getJson, type Fetch } from '../../util/fetchJson';
import { ForcingPartsSchema } from '../../data/forcingParts';
import { fuelCurve, type HaloCurve } from './curve';
import { curveRows, listNote, sparkLines, type SparkLine } from './curveList';
import type { CurvePickerView } from './curvePicker';
import { forcingCurve, forcingShort, type ForcingParts } from './forcingCurve';
import { greatCurve, greatSaid } from './greatCurve';
import { loadGreats, type Greats } from './greats';
import { kept } from './kept';
import { madeLoads, madeWhile, type MadeLoads } from './madeLoads';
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
interface ExtractionLoads extends MadeLoads {
  readonly data: LoadOnce<Extraction>;
  readonly ahead: LoadOnce<readonly PathAhead[]>;
  readonly curves: LoadOnce<Greats>;
  /** What the gases and aerosols do, by cause (#2062). */
  readonly forcing: LoadOnce<ForcingParts>;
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
  const forcing = loadOnce<ForcingParts>({
    fetch: () =>
      getJson(context.fetchJson, `${context.base}data/forcing-parts.json`, ForcingPartsSchema),
    what: 'what gases and aerosols do',
    context,
  });
  return { data, ahead, curves, forcing, ...madeLoads(context) };
}

/** No paths, or no curves: not yet loaded, or failed. */
const NO_PATHS: readonly PathAhead[] = [];
const NO_GREATS: Greats = new Map();

/** The curves' small drawings, those loaded. */
function sparksOf(
  co2: HaloCurve,
  made: HaloCurve | null,
  forcing: HaloCurve | null,
  greats: Greats,
  picked: YearAhead['picked'] | null,
) {
  const sparks = new Map<HaloCurveId, readonly SparkLine[]>([['co2', sparkLines(co2)]]);
  // Over the same years as the others', for their shapes to be told apart.
  if (made !== null)
    sparks.set('made', sparkLines({ ...made, opens: co2.opens, closes: co2.closes }));
  if (forcing !== null) sparks.set('forcing', sparkLines(forcing));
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

/** What the list says of the curve, once it has loaded. */
const noteOf = (curve: HaloCurve | null, ...when: [number, YearAhead | null]): string =>
  curve === null ? '' : listNote(curve, ...when);

/** What is said while a curve's file is on its way, or where it failed. */
const waiting = (load: LoadOnce<unknown>): string =>
  load.status() === 'failed' ? 'Could not load the curve.' : 'Loading the curve…';

export function carriedCurves(loads: ExtractionLoads): CarriedCurves {
  const { ahead, curves, forcing, mass } = loads;
  const co2Curve = kept(fuelCurve);
  const pickedCurve = kept(greatCurve);
  const drawings = kept(sparksOf);
  const forcingLaid = kept(forcingCurve);
  const made = madeWhile(loads);
  const byCause = (): HaloCurve | null => {
    const parts = forcing.value();
    return parts === null ? null : forcingLaid(parts);
  };

  /** What the halo carries: null until what it needs has loaded, or where that failed. */
  function curveOf(
    carried: HaloCurveId,
    extraction: Extraction,
    follows: YearAhead | null,
  ): HaloCurve | null {
    if (carried === 'forcing') return byCause();
    if (carried === 'made') return made.curve();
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
    const heat = byCause();
    const own = {
      co2,
      made: made.short(shown),
      forcing: heat === null ? '' : forcingShort(heat, shown, follows),
    };
    return {
      picked: carried,
      rows: curveRows(own, greats, shown, follows),
      note: carried === 'made' ? made.note(shown) : noteOf(curve, shown, follows),
      sparks: drawings(
        co2Curve(extraction, paths),
        made.curve(),
        heat,
        greats,
        follows?.picked ?? null,
      ),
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
      if (curve !== null)
        return carried === 'made' ? made.said(shown) : greatSaid(curve, shown, follows);
      return waiting(carried === 'made' ? mass : carried === 'forcing' ? forcing : curves);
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
