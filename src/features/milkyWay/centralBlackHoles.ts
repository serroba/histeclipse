/**
 * The black hole at a nearby galaxy's centre: what was seen of it, and its mass by every paper we
 * found that weighs it, none chosen. Told on the way in to it (`heart/story.ts`) and by search
 * (`passages.ts`). M87's is the only one told so far.
 *
 * Pure: no DOM.
 */

import type { Estimate, Estimates } from './estimates';

/** A mass, with what its paper's shadow would measure. */
export interface WeighedMass extends Estimate {
  /** Billions of Suns. */
  readonly billion: number;
  /** How far away the paper takes the galaxy to be, millions of parsecs: the mass goes with it. */
  readonly mpc: number;
}

export interface CentralBlackHole {
  /** The question it answers, for a newcomer. */
  readonly question: string;
  /** What it is, in everyday words, cited. */
  readonly story: string;
  readonly mass: Omit<Estimates, 'values'> & { readonly values: readonly WeighedMass[] };
  /** How to read the figures, and why they differ. */
  readonly reading: string;
  /** How wide its edge would be for those masses: this site's sum (2GM/c² either side). */
  readonly size: string;
}

/** Kilometres from the centre of a black hole of one Sun's mass to GM/c². */
export const GRAVITATIONAL_RADIUS_KM = 1.476_625;
const KM_PER_AU = 149_597_870.7;

/**
 * How wide the dark shadow of a black hole of that mass would look from here, millionths of an
 * arcsecond: 2√27 GM/c² across for one that does not spin, and within 4% of it for one that does
 * ([EHT 2019, Paper I](ehtM87PaperI)).
 */
export function shadowMicroarcsec({ billion, mpc }: Pick<WeighedMass, 'billion' | 'mpc'>): number {
  const across = 2 * Math.sqrt(27) * ((GRAVITATIONAL_RADIUS_KM * billion * 1e9) / KM_PER_AU);
  // AU over parsecs are arcseconds; over millions of them, millionths.
  return across / mpc;
}

/** By the galaxy's id in `neighbours.ts`. */
export const CENTRAL_BLACK_HOLES: Readonly<Record<string, CentralBlackHole>> = {
  m87: {
    question: 'How heavy is the first black hole ever pictured?',
    story:
      'Radio telescopes across Earth, working together as the Event Horizon Telescope, pictured it in 2019: a ring of light round a dark centre ([EHT 2019](ehtM872019); [Lai et al. 2026](lai2026M87)). It holds billions of Suns. How many depends on how it is weighed.',
    mass: {
      quantity: 'Mass of the black hole',
      values: [
        {
          value: '8.7 ± 1.2 ± 1.3 billion Suns',
          billion: 8.7,
          mpc: 16.8,
          method:
            'from how fast its stars move, with the team’s own measure of how they crowd at the centre; 5.5, +0.5 or −0.3, with the measure used before',
          source: '[Simon et al. 2024](simon2024M87)',
        },
        {
          value: '7.13 ± 0.39 billion Suns',
          billion: 7.13,
          mpc: 16.8,
          method:
            'from the first picture’s data again, with a thin, sharp ring picked out. A later paper warns that this can find a ring where there is none',
          source:
            '[Broderick et al. 2022](broderick2022M87); the warning, in [Liepold et al. 2023](liepold2023M87)',
        },
        {
          value: '6.6 ± 0.4 billion Suns',
          billion: 6.6,
          mpc: 17.9,
          method:
            'from how fast its stars move, taking the galaxy to be even all round its axis; 6.4 ± 0.5 in the team’s earlier paper',
          source:
            '[Gebhardt et al. 2011](gebhardt2011M87); [Gebhardt & Thomas 2009](gebhardt2009M87)',
        },
        {
          value: '6.5 ± 0.2 ± 0.7 billion Suns',
          billion: 6.5,
          mpc: 16.8,
          method: 'from how wide the ring is in the first picture',
          source: '[EHT 2019](ehtM872019)',
        },
        {
          value: '6.5 ± 0.5 billion Suns',
          billion: 6.5,
          mpc: 16.8,
          method:
            'from the same telescopes’ data of 2017, 2018 and 2021, by a separate team with another way to make the picture',
          source: '[Lai et al. 2026](lai2026M87)',
        },
        {
          value: 'nearer 6.0 than 3.5 billion Suns',
          billion: 6.0,
          mpc: 16.8,
          method:
            'from the gas round it, with the Very Large Telescope. The gas moves too unevenly to weigh it closely',
          source: '[Osorno et al. 2023](osorno2023M87)',
        },
        {
          value: '5.38 ± 0.13 ± 0.22 billion Suns',
          billion: 5.38,
          mpc: 16.8,
          method:
            'from how fast its stars move, with the Webb and Keck telescopes, letting the galaxy be a different width each way (not yet peer reviewed); 5.37 with Keck alone',
          source: '[Liepold et al. 2026](liepold2026M87); [2023](liepold2023M87)',
        },
        {
          value: '3.5 billion Suns, +0.9 or −0.7',
          billion: 3.5,
          mpc: 17.9,
          method: 'from how fast the gas goes round it, with the Hubble telescope',
          source: '[Walsh et al. 2013](walsh2013M87)',
        },
      ],
    },
    reading:
      'Where a figure has two ±, the first is the scatter of the measuring and the second what the method or the distance could add. The farther away M87 is, the heavier each answer: the 6.6, 6.4 and 3.5 take it to be 58 million light-years away, the others 55 million.',
    size: 'How wide is it? If it does not spin, its edge, the event horizon, is 138 times the distance from Earth to the Sun for the lightest of these masses, and 343 times for the heaviest. Neptune’s orbit is 60 times that distance across. These widths are our own sum, not a measurement.',
  },
};
