/**
 * The black hole some teams find at the centre of the star cluster Omega Centauri, and others say
 * is not needed there. No star left it, and its mass is not settled, so it is not in the file of
 * those weighed (`data/blackHoles.ts`) nor in their count: it has a name in the Galaxy, a line in
 * the list, and a place to go in to (`cluster/`), with every figure we found, the newest first, and
 * none chosen.
 *
 * The cluster also holds oMEGACat BH-2, a black hole a star left, which is in the file: the ring
 * drawn there is that one's.
 *
 * Pure: no DOM.
 */

import { OMEGA_CENTAURI } from '../../astro/blackHoleNames';
import { ly } from './blackHoleWords';
import type { StellarBlackHole } from './galaxyBlackHoles';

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

/** A figure for its mass, as its paper gives it. */
export interface DisputedMass {
  /** What it says: at least, at most, about. */
  readonly label: string;
  /** The same, short. */
  readonly button: string;
  /** The figure or the two ends of it, in Suns: none where none is needed. */
  readonly suns: readonly number[];
  /** How it was come by, and who did, cited. */
  readonly text: string;
}

/** Each figure we found, the newest first. */
export const OMEGA_CENTAURI_MASSES: readonly DisputedMass[] = [
  {
    label: 'At least 16,600 Suns',
    button: '16,600 or more',
    suns: [16_600],
    text: '+4,000 or −1,600. From ten stars at the centre that move too fast for the cluster alone to hold, five of them found with the Webb telescope (not yet peer reviewed): [Goold et al. 2026](goold2026OmegaCen).',
  },
  {
    label: 'At most 80,000 Suns',
    button: 'up to 80,000',
    suns: [80_000],
    text: 'From the steady ticking of its pulsars alone. Too loose to settle it: [Colom i Bernadich et al. 2026](colomIBernadich2026OmegaCen).',
  },
  {
    label: 'At most 6,000 Suns',
    button: 'up to 6,000',
    suns: [6000],
    text: 'From the stars’ speeds and the pulsars together. They fit better with 200,000 to 300,000 Suns of dead stars spread about the centre: [Bañares-Hernández et al. 2025](banaresHernandez2025OmegaCen).',
  },
  {
    label: 'At least 8,200 Suns',
    button: '8,200 or more',
    suns: [8200],
    text: 'From seven fast stars that Hubble followed for 20 years. At least 21,100, at 99% confidence, once how little their paths bend is counted too. Of the models the team tried, 39,000 and 47,000 Suns fit best, though not closely: [Häberle et al. 2024](haberle2024OmegaCen).',
  },
  {
    label: 'None needed',
    button: 'none needed',
    suns: [],
    text: 'A crowd of black holes that stars left, 4.6% of the cluster’s mass, fits as well. One of 45,000 Suns would give about 20 fast stars, and none was known then: [Baumgardt et al. 2019](baumgardt2019OmegaCen).',
  },
  {
    label: 'About 40,000 Suns',
    button: 'about 40,000',
    suns: [40_000],
    text: 'From computer models of star clusters. Two years later the same author’s team found none needed: [Baumgardt 2017](baumgardt2017Clusters).',
  },
  {
    label: '47,000 ± 10,000 Suns',
    button: 'about 47,000',
    suns: [47_000],
    text: 'From how fast the stars move near the centre, with the Very Large Telescope; 40,000, +7,500 or −10,000, in the team’s first paper: [Noyola et al. 2010](noyola2010OmegaCen); [2008](noyola2008OmegaCen).',
  },
  {
    label: '13,000 to 23,000 Suns',
    button: '13,000 to 23,000',
    suns: [13_000, 23_000],
    text: 'From a model fitted to the cluster’s light and its stars’ speeds: [Miocchi 2010](miocchi2010OmegaCen).',
  },
  {
    label: 'At most 18,000 Suns',
    button: 'up to 18,000',
    suns: [18_000],
    text: 'That limit is close to certain. A tighter one, 12,000, has about two chances in three. From how stars near the centre move in Hubble’s pictures: [van der Marel & Anderson 2010](vanDerMarel2010OmegaCen).',
  },
];

/** What else is known of it, or asked: told on the way in to it and by search. */
export const OMEGA_CENTAURI_TOLD = {
  what: `The heaviest of the Milky Way’s globular clusters, balls of old stars. It is ${OMEGA_CENTAURI_ROW.distance} away, and is widely thought to be the heart of a small galaxy that ours pulled apart ([Häberle et al. 2024](haberle2024OmegaCen)). Some teams find a black hole of thousands of Suns at its centre. Others find that none is needed.`,
  matters:
    'In 2024 the team that found the fast stars counted two kinds: black holes that stars left, of 5 to 150 Suns, and those at the centres of galaxies, of over 100,000. In between were only a few, each of them debated ([Häberle et al. 2024](haberle2024OmegaCen)).',
  differ:
    'Dead stars crowded at the centre pull much as one black hole would. And a star is only “too fast” if the cluster’s own pull is as weak as thought: a halo of dark matter could hold the fast stars instead ([Bañares-Hernández et al. 2025](banaresHernandez2025OmegaCen)).',
  falling:
    'Nothing that we can see. About 170 hours with radio telescopes in Australia found no signal from the centre, so if it is there, it takes in next to nothing ([Mahida et al. 2025](mahida2025OmegaCen)).',
  wide: 'If it does not spin, its edge, the event horizon, would be about 48,000 km across for 8,200 Suns, and 280,000 km for 47,000. That is 4 to 22 Earths side by side. These widths are our own sum, not a measurement.',
} as const;

/** All of it in order, each part under its heading. */
export const OMEGA_CENTAURI_FACTS: readonly (readonly [string, string])[] = [
  ['What', OMEGA_CENTAURI_TOLD.what],
  ['Why it matters', OMEGA_CENTAURI_TOLD.matters],
  ['How heavy', 'Estimates differ. Each figure we found, the newest first:'],
  ...OMEGA_CENTAURI_MASSES.map(({ label, text }) => [label, text] as const),
  ['Why they differ', OMEGA_CENTAURI_TOLD.differ],
  ['Falling in', OMEGA_CENTAURI_TOLD.falling],
  ['How wide', OMEGA_CENTAURI_TOLD.wide],
];
