/**
 * Bursts and finds of recent years: the first fast radio burst seen to repeat, the brightest
 * gamma-ray burst on record, and one of the little red dots the Webb telescope turned up. Every
 * figure from the paper that measured it, as in `famousObjects`.
 */

import type { FamousObject } from './famousObjects';

export const BURSTS: readonly FamousObject[] = [
  {
    id: 'grb-221009a',
    name: 'GRB 221009A, “the BOAT”',
    kind: 'burst',
    ra: 288.2645,
    dec: 19.7735,
    redshift: 0.151,
    measured:
      'Position from [NED](nasaIpacNed), redshift from [Malesani et al. (2025)](malesani2025Grb).',
    question: 'What is the brightest explosion ever seen?',
    story:
      'On 9 October 2022 a flash of gamma rays outshone every other in half a century of records. Its nickname stands for “brightest of all time”, though it is probably only the brightest since civilization began ([Burns et al. 2023](burns2023Boat)). Months later the Webb telescope found the exploded star behind it, and that was an ordinary supernova, slightly fainter than expected ([Blanchard et al. 2024](blanchard2024Grb)).',
    estimates: [
      {
        quantity: 'How often one like it comes',
        values: [
          {
            value: 'once in 10,000 years',
            method: 'one as bright in our sky, from the counts of fainter bursts',
            source: '[Burns et al. 2023](burns2023Boat)',
          },
          {
            value: 'once in a few decades to once in 1,000 years',
            method: 'one as powerful and as near',
            source: '[Malesani et al. 2025](malesani2025Grb)',
          },
        ],
      },
    ],
    tryIt:
      'Zoom to it: the burst’s fading glow is the small red dot in the middle of the picture. The stars round it belong to the Milky Way.',
  },
  {
    id: 'frb-121102',
    name: 'FRB 121102',
    kind: 'burst',
    ra: 82.994583,
    dec: 33.147917,
    redshift: 0.19273,
    measured:
      'Position from [Chatterjee et al. (2017)](chatterjee2017Frb), redshift from [Tendulkar et al. (2017)](tendulkar2017Frb).',
    question: 'What sends radio flashes across the universe?',
    story:
      'Fast radio bursts last thousandths of a second, and at first none was seen twice. Then ten more came from the place of this one, so whatever sends them survives each burst ([Spitler et al. 2016](spitler2016Frb)). Repeats let radio telescopes pin it down ([Chatterjee et al. 2017](chatterjee2017Frb)) to a dwarf galaxy of only 40 to 70 million Suns in stars ([Tendulkar et al. 2017](tendulkar2017Frb)). The likeliest sender is a neutron star in a strongly magnetic place, perhaps near a massive black hole or inside the remains of a supernova ([Michilli et al. 2018](michilli2018Frb)).',
    tryIt:
      'Open its picture: the smudge in the red circle is the whole galaxy the bursts come from.',
  },
  {
    id: 'the-cliff',
    name: 'The Cliff, a little red dot',
    kind: 'galaxy',
    ra: 34.41075,
    dec: -5.12966,
    redshift: 3.548,
    measured: 'Position and redshift from [de Graaff et al. (2025)](deGraaff2025Cliff).',
    question: 'What are Webb’s little red dots?',
    story:
      'The Webb telescope keeps finding small, very red points of light in the early universe: one search alone lists 341 ([Kocevski et al. 2025](kocevski2025Dots)). The Cliff is named for the sudden step in its colours, twice as strong as in anything seen so far away before it. If stars made that light, they would be packed so tightly that they would keep colliding ([de Graaff et al. 2025](deGraaff2025Cliff)). What the dots are is still argued.',
    estimates: [
      {
        quantity: 'What shines in little red dots',
        values: [
          {
            value: 'growing black holes of 10 to 100 million Suns',
            method: 'from fast-moving gas in 20 of them',
            source: '[Matthee et al. 2024](matthee2024Dots)',
          },
          {
            value: 'stars, packed more tightly than in any other known galaxy',
            method: 'from the sizes of three of them, which would explain the fast gas too',
            source: '[Baggen et al. 2024](baggen2024Dots)',
          },
          {
            value: 'a powerful source, such as a black hole, wrapped in dense gas',
            method: 'from the colours of The Cliff, which stars cannot match',
            source: '[de Graaff et al. 2025](deGraaff2025Cliff)',
          },
        ],
      },
    ],
    tryIt: 'Open its picture: it shows six other little red dots, each with its name and redshift.',
  },
];
