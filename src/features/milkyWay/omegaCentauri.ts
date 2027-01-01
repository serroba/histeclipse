/**
 * The black hole some teams find at the centre of the star cluster Omega Centauri, and others say
 * is not needed there. No star left it, and its mass is not settled, so it is not in the file of
 * those weighed (`data/blackHoles.ts`) nor in their count: it has a name in the Galaxy, a line in
 * the list, and this card, with every figure we found, the newest first, and none chosen.
 *
 * The cluster also holds oMEGACat BH-2, a black hole a star left, which is in the file: the ring
 * drawn there is that one's.
 *
 * Pure: no DOM.
 */

import { OMEGA_CENTAURI } from '../../astro/blackHoleNames';
import { SOURCES } from '../../sources/registry';
import type { MarkerCardContent } from '../../ui/markerCard';
import { ly } from './blackHoleWords';
import { type BlackHoleGoes, elsewhere, type StellarBlackHole } from './galaxyBlackHoles';

/** Where Häberle and others (2024) find the lightest black hole that would hold the fast stars,
 * at Baumgardt and Vasiliev's distance (2021). */
export const OMEGA_CENTAURI_AT: Pick<StellarBlackHole, 'key' | 'name' | 'ra' | 'dec' | 'kpc'> = {
  ...OMEGA_CENTAURI,
  ra: 201.6966908,
  dec: -47.4795066,
  kpc: 5.43,
};

/** What a list says of it, in place of a mass no one agrees on. */
export const OMEGA_CENTAURI_ROW = {
  note: 'A middleweight, if it is there',
  mass: 'Disputed',
  distance: `${ly(OMEGA_CENTAURI_AT.kpc)} light-years`,
  /** Only to put it in order by mass: the least of those who find one. Any of their figures
   * puts it in the same place, under Sagittarius A* and over all a star left. */
  suns: 8200,
} as const;

export const OMEGA_CENTAURI_FACTS: MarkerCardContent['facts'] = [
  [
    'What',
    `The heaviest of the Milky Way’s globular clusters, balls of old stars. It is ${OMEGA_CENTAURI_ROW.distance} away, and is widely thought to be the heart of a small galaxy that ours pulled apart ([Häberle et al. 2024](haberle2024OmegaCen)). Some teams find a black hole of thousands of Suns at its centre. Others find that none is needed.`,
  ],
  [
    'Why it matters',
    'In 2024 the team that found the fast stars counted two kinds: black holes that stars left, of 5 to 150 Suns, and those at the centres of galaxies, of over 100,000. In between were only a few, each of them debated ([Häberle et al. 2024](haberle2024OmegaCen)).',
  ],
  ['How heavy', 'Estimates differ. Each figure we found, the newest first:'],
  [
    'At least 16,600 Suns',
    '+4,000 or −1,600. From ten stars at the centre that move too fast for the cluster alone to hold, five of them found with the Webb telescope (not yet peer reviewed): [Goold et al. 2026](goold2026OmegaCen).',
  ],
  [
    'At most 80,000 Suns',
    'From the steady ticking of its pulsars alone. Too loose to settle it: [Colom i Bernadich et al. 2026](colomIBernadich2026OmegaCen).',
  ],
  [
    'At most 6,000 Suns',
    'From the stars’ speeds and the pulsars together. They fit better with 200,000 to 300,000 Suns of dead stars spread about the centre: [Bañares-Hernández et al. 2025](banaresHernandez2025OmegaCen).',
  ],
  [
    'At least 8,200 Suns',
    'From seven fast stars that Hubble followed for 20 years. Of the models the team tried, 39,000 and 47,000 Suns fit best, though not closely: [Häberle et al. 2024](haberle2024OmegaCen).',
  ],
  [
    'None needed',
    'A crowd of black holes that stars left, 4.6% of the cluster’s mass, fits as well. One of 45,000 Suns would give about 20 fast stars, and none was known then: [Baumgardt et al. 2019](baumgardt2019OmegaCen).',
  ],
  [
    'About 40,000 Suns',
    'From computer models of star clusters. Two years later the same author’s team found none needed: [Baumgardt 2017](baumgardt2017Clusters).',
  ],
  [
    '47,000 ± 10,000 Suns',
    'From how fast the stars move near the centre, with the Very Large Telescope; 40,000, +7,500 or −10,000, in the team’s first paper: [Noyola et al. 2010](noyola2010OmegaCen); [2008](noyola2008OmegaCen).',
  ],
  [
    '13,000 to 23,000 Suns',
    'From a model fitted to the cluster’s light and its stars’ speeds: [Miocchi 2010](miocchi2010OmegaCen).',
  ],
  [
    'At most 18,000 Suns',
    'That limit is close to certain. A tighter one, 12,000, has about two chances in three. From how stars near the centre move in Hubble’s pictures: [van der Marel & Anderson 2010](vanDerMarel2010OmegaCen).',
  ],
  [
    'Why they differ',
    'Dead stars crowded at the centre pull much as one black hole would. And a star is only “too fast” if the cluster’s own pull is as weak as thought: a halo of dark matter could hold the fast stars instead ([Bañares-Hernández et al. 2025](banaresHernandez2025OmegaCen)).',
  ],
  [
    'Falling in',
    'Nothing that we can see. About 170 hours with radio telescopes in Australia found no signal from the centre, so if it is there, it takes in next to nothing ([Mahida et al. 2025](mahida2025OmegaCen)).',
  ],
  [
    'How wide',
    'If it does not spin, its edge, the event horizon, would be about 48,000 km across for 8,200 Suns, and 280,000 km for 47,000. That is 4 to 22 Earths side by side. These widths are our own sum, not a measurement.',
  ],
];

/** The card its name opens. */
export function omegaCentauriCard(go: BlackHoleGoes): MarkerCardContent {
  return {
    title: 'Omega Centauri: a middleweight black hole?',
    facts: OMEGA_CENTAURI_FACTS,
    links: [
      SOURCES.goold2026OmegaCen,
      SOURCES.banaresHernandez2025OmegaCen,
      SOURCES.haberle2024OmegaCen,
    ].map(({ name, url }) => ({ label: name, href: url })),
    note: 'It has no mark of its own. The small ring here is oMEGACat BH-2, a black hole of about 4.5 Suns that a star left in the same cluster ([Whitaker et al. 2026](whitaker2026)). The name stands where the fast stars point, at the distance of [Baumgardt & Vasiliev 2021](baumgardtVasiliev2021).',
    related: [
      {
        label: 'Go in to oMEGACat BH-2',
        explain: 'The small black hole in the same cluster, with a star going round it',
        run: () => {
          go.visitHole('omega-centauri-bh2');
        },
      },
      ...elsewhere(go),
    ],
  };
}
