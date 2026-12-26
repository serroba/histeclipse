/**
 * London's plan for a rising sea (#2060), as the Environment Agency sets it out in Thames
 * Estuary 2100: what is due by when, what happens if nothing is raised, and how the rise it
 * prepares for compares with the paths. The dates are the plan's own and do not follow the path
 * picked: how far another rise would move them is not published.
 */

import { SCENARIO_LABELS, type ScenarioId } from '../../data/warmingTypes';
import { seaLevelAt, type SeaLevels } from './seaLevel';

interface Step {
  readonly year: number;
  readonly what: string;
}

export const STEPS: readonly Step[] = [
  { year: 2030, what: 'Every option for the barrier is weighed again.' },
  {
    year: 2040,
    what: 'Some walls downstream of the barrier stand 30 to 60 cm higher. The barrier’s future is chosen.',
  },
  { year: 2050, what: 'Some walls upstream stand about 50 cm higher.' },
  {
    year: 2070,
    what: 'The choice made by 2040 is built and working. Walls downstream go up another 100 to 150 cm.',
  },
  { year: 2090, what: 'Some walls upstream go up about 50 cm more.' },
  {
    year: 2120,
    what: 'A barrier with locks and a second set of gates, whatever was chosen in 2040.',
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

/** The rise by 2100 the plan prepares for, over the IPCC's near the river's mouth. */
export function rises(sea: SeaLevels | null, picked: readonly ScenarioId[]): readonly Rise[] {
  const plan: Rise = { name: 'The plan', cm: PLANNED, range: null, shown: false };
  if (sea === null) return [plan];
  const paths = PATHS.flatMap((path): Rise[] => {
    const { regional } = seaLevelAt(sea, path, 2100, MOUTH);
    if (regional === null) return [];
    const cm = (metres: number) => Math.round(metres * 100);
    return [
      {
        name: SCENARIO_LABELS[path],
        cm: cm(regional.median),
        range: [cm(regional.low), cm(regional.high)],
        shown: picked.includes(path),
      },
    ];
  });
  return [plan, ...paths];
}
