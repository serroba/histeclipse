/**
 * London's plan for a rising sea (#2060), as the Environment Agency sets it out in Thames
 * Estuary 2100: what is due by when, what happens if nothing is raised, and how the rise it
 * prepares for compares with the paths. The dates are the plan's own and do not follow the path
 * picked: how far another rise would move them is not published.
 */

import { SCENARIO_LABELS, type ScenarioId } from '../../data/warmingTypes';
import { seaLevelAt, type SeaLevels } from './seaLevel';

export interface Step {
  readonly year: number;
  readonly what: string;
  /**
   * The walls it is about (#2396): the plan's date for the areas they are in, 2040 downstream of
   * the barrier and 2050 upstream, and what happens to them, as the map says it there.
   */
  readonly walls?: { readonly by: 2040 | 2050; readonly here: string };
  /** Whether it is about the barrier itself: then the map lights it. */
  readonly barrier?: true;
}

export const STEPS: readonly Step[] = [
  { year: 2030, what: 'Every option for the barrier is weighed again.', barrier: true },
  {
    year: 2040,
    what: 'Some walls downstream of the barrier stand 30 to 60 cm higher. The barrier’s future is chosen.',
    walls: { by: 2040, here: 'Some walls here stand 30 to 60 cm higher' },
    barrier: true,
  },
  {
    year: 2050,
    what: 'Some walls upstream stand about 50 cm higher.',
    walls: { by: 2050, here: 'Some walls here stand about 50 cm higher' },
  },
  {
    year: 2070,
    what: 'The choice made by 2040 is built and working. Walls downstream go up another 100 to 150 cm.',
    walls: { by: 2040, here: 'Walls here go up another 100 to 150 cm' },
    barrier: true,
  },
  {
    year: 2090,
    what: 'Some walls upstream go up about 50 cm more.',
    walls: { by: 2050, here: 'Some walls here go up about 50 cm more' },
  },
  {
    year: 2120,
    what: 'A barrier with locks and a second set of gates, whatever was chosen in 2040.',
    barrier: true,
  },
];

/** What falls short, and from when, if the defences are kept in repair but never raised. */
const SHORT = [
  { year: 2040, what: 'walls downstream are too low for the storm tides they are meant to stop' },
  { year: 2050, what: 'some walls upstream are too low for regular high tides' },
  { year: 2070, what: 'the Thames Barrier itself falls short in a storm tide' },
] as const;

export type Standing = 'due' | 'next' | 'later';

/** Where each step stands in a year: due by then, the next one, or later. */
export function standings(year: number): readonly (Step & { readonly standing: Standing })[] {
  const next = STEPS.find((step) => step.year > year);
  return STEPS.map((step) => ({
    ...step,
    standing: step.year <= year ? 'due' : step === next ? 'next' : 'later',
  }));
}

/** The baseline: the same defences, never raised. */
export function unraised(year: number): string {
  const short = SHORT.filter((row) => row.year <= year).map((row) => row.what);
  const last = short.pop();
  if (last === undefined)
    return 'The defences of today are still expected to give the protection the plan asks for.';
  const all = short.length === 0 ? last : `${short.join(', ')}, and ${last}`;
  return `${all.charAt(0).toUpperCase()}${all.slice(1)}.`;
}

/** The mouth of the Thames, at the Sheerness tide gauge. */
export const MOUTH = { latitude: 51.44, longitude: 0.74 };
/** What the plan prepares for by 2100, cm. */
const PLANNED = 115;
/** Where the bars end, cm. */
export const LONGEST = 150;
/** The paths the regional sea-level maps cover. */
const PATHS = ['SSP1-2.6', 'SSP2-4.5', 'SSP5-8.5'] as const;

export interface Rise {
  readonly name: string;
  readonly cm: number;
  /** The likely range, 17th to 83rd percentile. */
  readonly range: readonly [low: number, high: number] | null;
  readonly shown: boolean;
}

const PLAN: Rise = { name: 'The plan', cm: PLANNED, range: null, shown: false };

/** A path's rise has a likely range, which the plan's own has not. */
type Ranged = Rise & { readonly range: readonly [number, number] };

/** A path's rise by 2100 near the river's mouth, if the sea's maps have it. */
function pathRise(sea: SeaLevels, path: ScenarioId, shown: boolean): Ranged | null {
  const { regional } = seaLevelAt(sea, path, 2100, MOUTH);
  if (regional === null) return null;
  const cm = (metres: number) => Math.round(metres * 100);
  return {
    name: SCENARIO_LABELS[path],
    cm: cm(regional.median),
    range: [cm(regional.low), cm(regional.high)],
    shown,
  };
}

/** The rise by 2100 the plan prepares for, over the IPCC's near the river's mouth. */
export function rises(sea: SeaLevels | null, picked: readonly ScenarioId[]): readonly Rise[] {
  if (sea === null) return [PLAN];
  const paths = PATHS.flatMap((path) => pathRise(sea, path, picked.includes(path)) ?? []);
  return [PLAN, ...paths];
}

/** A path picked, and its rise; none where the sea's maps leave the path out. */
export interface PathRise {
  /** As the years' bar names it: "Intermediate path". */
  readonly name: string;
  readonly rise: Ranged | null;
}

/**
 * What a step followed tells beside the plan's rise (#2398): each path picked's own. No figure is
 * borrowed from another path.
 */
export function risesPicked(
  sea: SeaLevels,
  picked: readonly ScenarioId[],
): { readonly plan: Rise; readonly paths: readonly PathRise[] } {
  return {
    plan: PLAN,
    paths: picked.map((path) => ({
      name: `${SCENARIO_LABELS[path]} path`,
      rise: pathRise(sea, path, false),
    })),
  };
}
