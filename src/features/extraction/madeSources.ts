/**
 * Where the weight of everything people have made comes from (#2080), as it is told: what it counts,
 * how the study behind the bands got it, and how far the other study is from it.
 */

import { HALO_NAMES } from '../../data/haloCurves';
import { citedParagraph } from '../../ui/citedText';
import type { MarkerCardContent } from '../../ui/markerCard';
import { eachPerson, type Stocks } from './built';
import { madeFacts, studiesApart, type HumanMadeMass } from './madeCurve';
import { links } from './sourcesCard';

export function madeSources(mass: HumanMadeMass, stocks: Stocks | null): MarkerCardContent {
  return {
    title: `${HALO_NAMES.made}: sources`,
    guide: [
      citedParagraph(
        'The weight of everything people have made and still use: buildings, roads, machines and all our things. The halo stands it against the weight of everything alive.',
      ),
    ],
    facts: [
      ...madeFacts(mass),
      ...(stocks === null
        ? []
        : [
            ['The two studies', studiesApart(mass, stocks.world)] as const,
            ['The lights', `${stocks.byCountry.note} ${eachPerson(stocks)}`.trim()] as const,
          ]),
    ],
    links: links(['anthropogenicMass', 'matStocks', 'naturalEarth']),
    note: 'Both studies are estimates: they add up what was built and take away what is thought to have worn out.',
  };
}
