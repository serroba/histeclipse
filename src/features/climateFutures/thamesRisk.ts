/**
 * What London's plan means for each of its areas (#2060), in a colour and in words, and
 * where the camera goes to see them.
 *
 * Pure.
 */

import { areaAt, type Risk, type ThamesArea, type ThamesAreas } from '../../data/thamesAreas';
import type { GeoPoint } from '../../core/geo';
import type { GlobeCamera } from '../../state/viewState';
import { byThames, MIDDLE } from './overThames';

export interface RiskWords {
  readonly colour: string;
  readonly title: string;
  readonly what: string;
}

/** Told apart by readers who see few colours too. */
export const RISKS: Readonly<Record<Risk, RiskWords>> = {
  lower: {
    colour: '#3aa7e0',
    title: 'Less risk than today',
    what: 'Protection goes further than keeping up with the sea.',
  },
  same: {
    colour: '#e6c34a',
    title: 'The same risk as today',
    what: 'Protection keeps up with the rising sea.',
  },
  higher: {
    colour: '#e0503c',
    title: 'More risk than today',
    what: 'Defences are kept as they are, and the plan accepts that the risk grows.',
  },
};
export const RISK_ORDER = ['lower', 'same', 'higher'] as const satisfies readonly Risk[];

/** The areas the tide's risk is this in, down the river. */
export const areasOf = ({ areas }: ThamesAreas, risk: Risk): readonly ThamesArea[] =>
  areas.filter(({ tide }) => tide === risk);

/** What the plan means for the area the pin is in; that it is in none, close by; else nothing. */
export function pinWords(plan: ThamesAreas, pin: GeoPoint): string | null {
  const area = areaAt(plan, pin);
  if (area === null)
    return byThames(pin)
      ? 'Your pin is outside the plan’s areas, or right at the edge of one.'
      : null;
  const risk = RISKS[area.tide].title.toLowerCase();
  return area.river === area.tide
    ? `Your pin is in ${area.name}: ${risk}.`
    : `Your pin is in ${area.name}: ${risk} from the tide, but ${RISKS[area.river].title.toLowerCase()} from the river’s own floods.`;
}

/** All the areas in view: from further up where the view is taller than it is wide. */
export const wholeThames = (wide: boolean): GlobeCamera => ({
  target: MIDDLE,
  distance: wide ? 1.025 : 1.045,
});

/** One area in view, with some of its neighbours. */
export const closeOver = ({ middle: [latitude, longitude] }: ThamesArea): GlobeCamera => ({
  target: { latitude, longitude },
  distance: 1.012,
});
