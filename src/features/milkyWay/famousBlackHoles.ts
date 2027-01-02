/**
 * The heaviest black holes claimed beyond the Galaxy, with TON 618 and Phoenix A in
 * `famousObjects` and the Cosmic Horseshoe in `famousLenses`. No ranking is given: most of these
 * weights rest on one method, and several differ many times over between papers, so each card
 * lists every estimate with how it was found. Every figure from the paper that measured it, as
 * in `famousObjects`.
 *
 * Pure: no DOM.
 */

import type { FamousObject } from './famousObjects';

export const HEAVY_BLACK_HOLES: readonly FamousObject[] = [
  {
    id: 'ngc-1600',
    name: 'NGC 1600',
    kind: 'black-hole',
    ra: 67.9161151,
    dec: -5.0862744,
    redshift: 0.0157,
    measured:
      'Position and redshift from [NED](nasaIpacNed). [Thomas et al. (2016)](thomas2016Ngc1600) put it 64 megaparsecs away, about 209 million light-years.',
    question: 'Do the biggest black holes live only in the biggest crowds of galaxies?',
    story:
      'Black holes this heavy had been found near us only in rich clusters. NGC 1600 is a fairly lonely galaxy, in a small group, yet the stars round its centre move as if held by 17 ± 1.5 billion Suns ([Thomas et al. 2016](thomas2016Ngc1600)). Its middle is oddly short of stars, over the same width as the black hole’s pull holds sway: the authors read that as the black hole’s mark.',
    tryIt:
      'Zoom to it, then pick Holmberg 15A from the list: another black hole weighed by its stars, in the middle of a crowded cluster.',
  },
  {
    id: 'holmberg-15a',
    name: 'Holmberg 15A',
    kind: 'black-hole',
    ra: 10.460291,
    dec: -9.303132,
    redshift: 0.0555,
    measured:
      'Position from [NED](nasaIpacNed). Redshift 0.0555 from [Liepold et al. (2025)](liepold2025Holm15A).',
    question: 'How do you weigh a black hole that gives off no light?',
    story:
      'Holmberg 15A is the brightest galaxy of the cluster Abell 85, with a very wide, faint middle. Its black hole was weighed by the stars that go round it: the heavier it is, the faster they move. Two teams did so with different telescopes and different models of the galaxy’s shape, and the later weight is about half the earlier ([Mehrgan et al. 2019](mehrgan2019Holm15A); [Liepold et al. 2025](liepold2025Holm15A)).',
    estimates: [
      {
        quantity: 'Mass of the black hole',
        values: [
          {
            value: '40 ± 8 billion Suns',
            method:
              'from the motions of its stars, seen with the VLT, in models of a galaxy round about one axis',
            source: '[Mehrgan et al. 2019](mehrgan2019Holm15A)',
          },
          {
            value: 'about 21.6 billion Suns',
            method:
              'from the motions of its stars, seen with Keck, in models free to have three unequal axes',
            source: '[Liepold et al. 2025](liepold2025Holm15A)',
          },
        ],
      },
    ],
    tryIt:
      'Zoom to it, then keep zooming, past the stars it was weighed by, in to a model of the black hole. Or pick NGC 1600 from the list: another weighed by the motions of its stars.',
  },
  {
    id: 'ic-1101',
    name: 'IC 1101',
    kind: 'black-hole',
    ra: 227.7337467,
    dec: 5.7447857,
    redshift: 0.0781,
    measured:
      'Position and redshift from [NED](nasaIpacNed); [Dullo et al. (2017)](dullo2017Ic1101) use 0.0799.',
    question: 'Can a galaxy’s missing stars give away its black hole?',
    story:
      'IC 1101 is the giant galaxy in the middle of the cluster Abell 2029. When it was measured, its centre had the widest gap in its stars of any galaxy known, about 4.2 kiloparsecs, or 14,000 light-years, in radius ([Dullo et al. 2017](dullo2017Ic1101)). Such gaps are thought to be cleared by pairs of black holes, which fling stars out as they merge. No one has weighed its black hole directly: both figures below come from how such galaxies usually are.',
    estimates: [
      {
        quantity: 'Mass of the black hole',
        values: [
          {
            value: 'about 40 to 100 billion Suns',
            method: 'guessed from how wide the gap in its stars is',
            source: '[Dullo et al. 2017](dullo2017Ic1101)',
          },
          {
            value: 'about 4 to 13 billion Suns',
            method: 'guessed from how fast its stars move, how bright it is and how heavy',
            source: '[Dullo et al. 2017](dullo2017Ic1101)',
          },
        ],
      },
    ],
    tryIt: 'Pick Phoenix A from the list: another giant that has never been weighed directly.',
  },
  {
    id: 'abell-1201',
    name: 'Abell 1201',
    kind: 'black-hole',
    ra: 168.2270871,
    dec: 13.4359123,
    redshift: 0.169,
    measured:
      'Position of the cluster’s central galaxy, 2MASX J11125450+1326093, from [NED](nasaIpacNed). Redshift 0.169 from [Nightingale et al. (2023)](nightingale2023Abell1201).',
    question: 'Can bent light weigh a black hole?',
    story:
      'The central galaxy of the cluster Abell 1201 bends the light of a galaxy behind it, at redshift 0.451. One faint image of that galaxy falls only about 1 kiloparsec, some 3,000 light-years, from the centre, so near that the black hole’s own pull shapes it ([Nightingale et al. 2023](nightingale2023Abell1201)). This works even for a black hole that takes in no gas and does not shine.',
    estimates: [
      {
        quantity: 'Mass of the black hole',
        values: [
          {
            value: '32.7 ± 21.2 billion Suns',
            method:
              'from how it bends light; the range is wide because it is meant to hold 99.7% of the time',
            source: '[Nightingale et al. 2023](nightingale2023Abell1201)',
          },
          {
            value: 'at most 53 billion Suns, and perhaps none',
            method:
              'one model fits the light about as well without a black hole; the authors argue it is not physical',
            source: '[Nightingale et al. 2023](nightingale2023Abell1201)',
          },
          {
            value: 'about 25 billion Suns in the middle',
            method:
              'from the motions of its stars; it could be a black hole, or stars that are heavier for their light near the centre',
            source: '[Smith et al. 2017](smith2017Abell1201)',
          },
        ],
      },
    ],
    tryIt:
      'Pick the Cosmic Horseshoe from the list: a lens whose black hole was weighed by bent light and moving stars together.',
  },
  {
    id: 'oj-287',
    name: 'OJ 287',
    kind: 'quasar',
    ra: 133.7036455,
    dec: 20.1085114,
    redshift: 0.3056,
    measured: 'Position and redshift from [NED](nasaIpacNed).',
    question: 'Are two giant black holes circling each other here?',
    story:
      'OJ 287 flares again and again. One model explains the flares by a smaller black hole that plunges through the disc of gas round a giant one, and the timing then gives the giant’s weight ([Dey et al. 2018](dey2018Oj287)). For October 2022 one team watched for a flare they took the model to predict, saw none, and found a black hole over a hundred times lighter ([Komossa et al. 2023](komossa2023Oj287)). The model’s supporters say a different flare that month fits it ([Valtonen et al. 2026](valtonen2026Oj287), a preprint). The question is open.',
    estimates: [
      {
        quantity: 'Mass of the main black hole',
        values: [
          {
            value: 'about 18 billion Suns',
            method: 'from the timing of its flares, if two black holes make them',
            source: '[Dey et al. 2018](dey2018Oj287)',
          },
          {
            value: 'about 0.13 billion Suns',
            method: 'from the speed of gas round it (the width of its Hα line) and its brightness',
            source: '[Komossa et al. 2023](komossa2023Oj287)',
          },
        ],
      },
    ],
    tryIt:
      'Zoom to it, then pick 3C 48 from the list: two active galaxies whose light set out within a billion years of each other.',
  },
  {
    id: 's5-0014-81',
    name: 'S5 0014+81',
    kind: 'quasar',
    ra: 4.2853121,
    dec: 81.5855935,
    redshift: 3.366,
    measured:
      'Position from [NED](nasaIpacNed). Redshift 3.366 as given by [Ghisellini et al. (2009)](ghisellini2009S50014).',
    question: 'Can a black hole look heavier than it is?',
    story:
      'S5 0014+81 is a blazar: a quasar with a jet of matter pointed almost straight at us. The glow of the gas falling in fits a black hole of about 40 billion Suns, if that gas forms a thin, flat disc ([Ghisellini et al. 2009](ghisellini2009S50014)). The paper’s own title asks whether it is “a real or apparent monster”: a thicker disc could shine as brightly round a lighter black hole. The authors think that fits the light less well, but do not rule it out.',
    tryIt:
      'Pick SMSS J2157−3602 from the list: another weight read from light alone, and later lowered.',
  },
  {
    id: 'smss-j0529-4351',
    name: 'SMSS J0529−4351',
    kind: 'quasar',
    ra: 82.315846,
    dec: -43.8644499,
    redshift: 3.962,
    measured:
      'Position from [NED](nasaIpacNed). Redshift 3.962 from [Wolf et al. (2024)](wolf2024J0529).',
    question: 'What is the brightest thing we know of?',
    story:
      'When it was described in 2024, this was the most luminous quasar known: its black hole seemed to swallow about a Sun’s worth of gas a day ([Wolf et al. 2024](wolf2024J0529)). Then telescopes working together as one, GRAVITY+, saw how the gas round it moves, and gave a weight some twenty times lower: most of that gas is streaming out, not circling ([Pozo Nuñez et al. 2026](pozoNunez2026Disks)).',
    estimates: [
      {
        quantity: 'Mass of the black hole',
        values: [
          {
            value: 'about 17 billion Suns',
            method: 'from the width of its lines and the colour of its glow, averaged',
            source: '[Wolf et al. 2024](wolf2024J0529)',
          },
          {
            value: 'about 0.8 billion Suns',
            method: 'from the gas’s motions, resolved by GRAVITY+, as a later paper quotes it',
            source: '[Pozo Nuñez et al. 2026](pozoNunez2026Disks), Table 1',
          },
        ],
      },
    ],
    tryIt:
      'Pick TON 618 from the list: its weight, too, rests on the width of a line in its light.',
  },
  {
    id: 'smss-j2157-3602',
    name: 'SMSS J2157−3602',
    kind: 'quasar',
    ra: 329.3676219,
    dec: -36.0375447,
    redshift: 4.692,
    measured:
      'Position from [NED](nasaIpacNed). Redshift 4.692 from [Onken et al. (2020)](onken2020J2157).',
    question: 'How did a black hole grow so heavy so early?',
    story:
      'Its light set out when the universe was under a tenth of its age today, and its black hole already weighed tens of billions of Suns ([Onken et al. 2020](onken2020J2157)). It was then the most luminous quasar known. A second look with the same method and a new one brought the weight down by over a third ([Lai et al. 2023](lai2023J2157)).',
    estimates: [
      {
        quantity: 'Mass of the black hole',
        values: [
          {
            value: '34 ± 6 billion Suns',
            method:
              'from the speed of gas round it (the width of its magnesium line) and its brightness',
            source: '[Onken et al. 2020](onken2020J2157)',
          },
          {
            value: 'about 21 billion Suns',
            method: 'the same line, measured again in newer spectra',
            source: '[Lai et al. 2023](lai2023J2157)',
          },
          {
            value: 'about 20 billion Suns',
            method: 'from the colours of its glowing disc of gas, a separate method',
            source: '[Lai et al. 2023](lai2023J2157)',
          },
        ],
      },
    ],
    tryIt:
      'Pick J0313−1806 from the list: a lighter black hole, but seen hundreds of millions of years earlier still.',
  },
];
