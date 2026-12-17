import { astronomicalYear } from '../../time/year';
import { calendarDateOf, julianDay } from '../../time/julianDay';
import type { TabletSky } from '../../tablets/tabletSky';
import { candidateYear, checkAll, type Candidate, type Observation, type Verdict } from './check';
import { VAT_4956 } from './vat4956';

// Watchtower, 1 Nov 2011, note 17 gives sunset/morning pairs. The checker stores
// the morning. Do not extrapolate the two anchors into an undocumented full year.
function morning(month: number, day: number): number {
  return julianDay(calendarDateOf(astronomicalYear(-587), month, day, 'julian')) - 1_721_424.5;
}
const published: Candidate = {
  previousLeap: 'Addaru II',
  months: [
    { name: 'Nisannu', start: morning(5, 3) },
    { name: 'Simanu', start: morning(7, 1) },
  ],
};

function evidence(observation: Observation): string {
  if (observation.kind !== 'position') return observation.kind;
  return observation.body === 'moon' ? 'moon' : 'planet';
}

export interface Investigation {
  readonly candidate: Candidate;
  check(sky: TabletSky): readonly Verdict[];
}

export function investigation(
  bce: number,
  shift: number,
  options: {
    anchors: boolean;
    eighth: boolean;
    filter: string;
  },
): Investigation {
  const { anchors, eighth, filter } = options;
  const candidate = anchors ? published : candidateYear(bce, shift);
  if (candidate === null)
    throw new Error(`No Babylonian months are computed for ${String(bce)} BCE.`);
  const observations = VAT_4956.filter(
    (o) =>
      (filter === 'all' || evidence(o) === filter) &&
      (!anchors || (o.kind !== 'leap' && candidate.months.some((m) => m.name === o.month))),
  ).map((o): Observation =>
    eighth && o.id === 'I-9-moon'
      ? {
          ...o,
          days: [8, 8],
          text: 'Proposed correction to night 8: the Moon stood 1 cubit in front of β Virginis.',
        }
      : o,
  );
  return {
    candidate,
    check: (sky: TabletSky) => checkAll(sky, observations, candidate),
  };
}
