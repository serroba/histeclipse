/**
 * What the gases and aerosols do to the climate, as the halo carries it (#2062): how much more
 * heat the Earth keeps than in 1750, by cause. The gases add, and stand outwards from the circle;
 * the aerosols take away, and run inwards; the line over them is what is left. To 2025 as the
 * Indicators of Global Climate Change assess it, then on each path as the IPCC's AR6 does
 * (`data/forcingParts.ts`). The Sun, volcanoes and the small causes are left out, and said to be.
 *
 * Pure.
 */

import type { InferOutput } from 'valibot';

import type { ForcingPartsSchema } from '../../data/forcingParts';
import { SCENARIO_LABELS, SCENARIOS, type ScenarioId } from '../../data/warmingTypes';
import type { HaloBand, HaloCurve, PathBands } from './curve';
import { asLight } from './haloShape';
import { heldYear, valueAt, type Tint } from './model';
import { NOT_A_FORECAST, pathFollowed, type PathAhead, type YearAhead } from './paths';

export type ForcingParts = InferOutput<typeof ForcingPartsSchema>;
type Causes = ForcingParts['forcing']['paths']['causes'][ScenarioId];
type Cause = 'co2' | 'ch4' | 'n2o' | 'halogenated' | 'ozone' | 'aerosols';

/** A band: its name, the causes summed in it, and its colour on the page. */
interface Part {
  readonly name: string;
  readonly of: readonly Cause[];
  readonly tint: Tint;
}

/** The gases, from the circle outwards. Colours told apart by colour-blind readers too. */
const GASES: readonly Part[] = [
  { name: 'CO₂', of: ['co2'], tint: [0.902, 0.463, 0.141] },
  { name: 'Methane', of: ['ch4'], tint: [0.596, 0.529, 0.937] },
  { name: 'Other gases', of: ['n2o', 'halogenated', 'ozone'], tint: [0.824, 0.557, 0.02] },
];
const AEROSOLS: Part = { name: 'Aerosols', of: ['aerosols'], tint: [0.2, 0.549, 0.929] };

/** The years round the circle: the same for every curve. */
const CLOSES = 2100;
/** How much of its colour a band keeps at its inner edge. */
const INNER_EDGE = 0.8;

/** What each colour means, for the list's key. */
export const FORCING_KEY = [...GASES, AEROSOLS].map(({ name, tint }) => ({
  name,
  colour: `rgb(${tint.map((part) => String(Math.round(part * 255))).join(' ')})`,
}));

/** A part's causes summed, each year. */
function summed(causes: Causes, { of }: Part): number[] {
  return causes.co2.best.map((_, i) =>
    of.reduce((sum, cause) => sum + valueAt(causes[cause].best, i), 0),
  );
}

/** A part as a band: how far it runs its way, and nothing where it ran the other. */
function band(causes: Causes, part: Part, way: 1 | -1): HaloBand {
  const [red, green, blue] = asLight(part.tint);
  return {
    // The key names them, on the list and over a phone's row: most are too thin to write in.
    name: null,
    values: summed(causes, part).map((value) => Math.max(0, value * way)),
    inner: [red * INNER_EDGE, green * INNER_EDGE, blue * INNER_EDGE],
    outer: () => [red, green, blue],
  };
}

/** The gases' sum, the aerosols', and what is left, each year. */
function sums(causes: Causes) {
  const gases = summed(causes, { ...AEROSOLS, of: GASES.flatMap(({ of }) => of) });
  const aerosols = summed(causes, AEROSOLS);
  return { gases, aerosols, net: gases.map((value, i) => value + valueAt(aerosols, i)) };
}

/** W/m², signed, to the two decimals the sources give. */
export function signed(value: number): string {
  const text = Math.abs(value).toFixed(2);
  return text === '0.00' ? text : `${value < 0 ? '−' : '+'}${text}`;
}

const short = (value: number) => `${signed(value)} W/m²`;

/** A year's figures: what is left, then what adds and what takes away. */
function figures({ gases, aerosols, net }: ReturnType<typeof sums>, i: number): string {
  return `${short(valueAt(net, i))} of extra heat\ngases ${signed(valueAt(gases, i))}, aerosols ${signed(valueAt(aerosols, i))}`;
}

/** The curve as the halo draws it. */
export function forcingCurve({ forcing }: ForcingParts): HaloCurve {
  const { assessed, paths } = forcing;
  const record = sums(assessed.causes);
  const ahead = SCENARIOS.map((id) => ({
    id,
    causes: paths.causes[id],
    ...sums(paths.causes[id]),
  }));
  const inward = band(assessed.causes, AEROSOLS, -1);
  const pathBands = new Map<ScenarioId, PathBands>(
    ahead.map(({ id, causes }) => [
      id,
      {
        first: paths.first,
        bands: GASES.map((part) => band(causes, part, 1)),
        inward: band(causes, AEROSOLS, -1),
      },
    ]),
  );
  const deepest = [inward, ...[...pathBands.values()].map((path) => path.inward)];
  const lines: readonly PathAhead[] = ahead.map(({ id, net }) => ({
    id,
    name: SCENARIO_LABELS[id],
    first: paths.first,
    values: net,
    belowZeroBy: null,
  }));
  return {
    id: 'forcing',
    first: assessed.first,
    last: assessed.last,
    opens: assessed.first,
    closes: CLOSES,
    bands: GASES.map((part) => band(assessed.causes, part, 1)),
    totals: record.gases,
    halfway: null,
    paths: lines,
    // Its figure past today stands within the circle, clear of the followed path's bands.
    close: true,
    split: {
      inward,
      net: record.net,
      depth: Math.max(...deepest.flatMap(({ values }) => values)),
      crest: {
        first: paths.first,
        values: record.gases
          .slice(0, paths.last - paths.first + 1)
          .map((_, i) => Math.max(...ahead.map(({ gases }) => valueAt(gases, i)))),
      },
      ahead: pathBands,
    },
    nowWords: (year) => {
      const held = heldYear(assessed, year);
      return `${String(held)}: ${figures(record, held - assessed.first)}`;
    },
    aheadWords: (path, year) => {
      const own = ahead.find(({ id }) => id === path.id);
      const said = own === undefined ? '' : figures(own, year - path.first);
      return `${String(year)} · ${path.name} path\n${said}\n${NOT_A_FORECAST}`;
    },
  };
}

/** What is left in the year shown, in short: the record's, or past today the picked path's. */
export function forcingShort(curve: HaloCurve, year: number, follows: YearAhead | null): string {
  const followed = pathFollowed(curve.paths, follows);
  return short(
    followed === null
      ? valueAt(curve.split?.net ?? [], heldYear(curve, year) - curve.first)
      : valueAt(followed.path.values, followed.year - followed.path.first),
  );
}

/** A range as its source gives it, the end nearest zero last. */
const range = (low = 0, high = 0) => `${signed(low)} to ${signed(high)}`;

/** What the sources' card says of how sure the figures are, and of how the two sources meet. */
export function forcingFacts({ forcing }: ForcingParts): readonly (readonly [string, string])[] {
  const { assessed, paths } = forcing;
  const { co2, aerosols, total } = assessed.causes;
  const last = String(assessed.last);
  const at = (values: readonly number[] | undefined) => values?.at(-1);
  const then = SCENARIOS.map((id) =>
    valueAt(paths.causes[id].aerosols.best, assessed.last - paths.first),
  );
  const net = valueAt(sums(assessed.causes).net, assessed.last - assessed.first);
  return [
    [
      'How sure',
      `The halo shows best estimates. For ${last} the aerosols’ is ${signed(at(aerosols.best) ?? 0)}, with a 5–95% range from ${range(at(aerosols.low), at(aerosols.high))}: the least certain part. CO₂’s is ${signed(at(co2.best) ?? 0)}, from ${range(at(co2.low), at(co2.high))}.`,
    ],
    [
      'How they compare',
      `In ${last} the record has the aerosols at ${signed(at(aerosols.best) ?? 0)} and the paths, drawn up earlier, from ${range(Math.min(...then), Math.max(...then))}. Neither was moved to meet the other, so the bands may step where the paths begin.`,
    ],
    [
      'Left out',
      `The Sun, volcanoes, and small causes such as changes in land use. With them ${last} comes to ${signed(at(total.best) ?? 0)}, not ${signed(net)}.`,
    ],
  ];
}
