/**
 * The famous gravitational lenses (#1938): galaxies and clusters whose gravity bends the light
 * of something far behind them into copies, rings and arcs. Each is placed at the lens, the thing
 * in front; its card gives what lies behind, and a drawing of how the images lie. Every figure
 * from the paper that measured it, as in `famousObjects`.
 */

import type { FamousObject } from './famousObjects';

export const LENSES: readonly FamousObject[] = [
  {
    id: 'einstein-cross',
    name: 'Einstein Cross',
    kind: 'lens',
    ra: 340.126004,
    dec: 3.358589,
    redshift: 0.0394,
    lensed: { name: 'the quasar', redshift: 1.695, shape: 'cross' },
    measured:
      'Position of the lens galaxy from [NED](nasaIpacNed). Redshifts 0.0394 for the galaxy and 1.695 for the quasar from [Huchra et al. (1985)](huchra1985EinsteinCross); NED lists 0.0386 for the galaxy.',
    question: 'Can one quasar be seen four times?',
    story:
      'In 1985 a quasar was found sitting almost exactly behind the centre of a nearby spiral galaxy ([Huchra et al. 1985](huchra1985EinsteinCross)). Sharper pictures split it into four images in a cross round the galaxy’s centre, at most 1.8 arcseconds apart ([Yee 1988](yee1988EinsteinCross)): the galaxy’s gravity bends the quasar’s light along four paths. The four paths differ by only hours of travel, too little yet to measure surely ([Vakulik et al. 2006](vakulik2006EinsteinCross)).',
    tryIt:
      'Zoom to it: one of the nearest lenses known, among the nearby galaxies, while the quasar it bends is nearly 30 times farther away, on the same line.',
  },
  {
    id: 'ngc-6505',
    name: 'Euclid’s ring in NGC 6505',
    kind: 'lens',
    ra: 267.781083,
    dec: 65.530772,
    redshift: 0.04243,
    lensed: { name: 'the far galaxy', redshift: 0.406, shape: 'ring' },
    measured:
      'Position and redshifts (0.04243 ± 0.00003 for NGC 6505, 0.406 for the galaxy behind) from [O’Riordan et al. (2025)](oriordan2025Ngc6505).',
    question: 'What does a perfect Einstein ring look like?',
    story:
      'NGC 6505 is a big elliptical galaxy, one of the nearest known to act as a lens. In the Euclid space telescope’s early test images it showed a complete ring of light round its centre, 2.5 arcseconds in radius: a galaxy far behind, bent into a circle ([O’Riordan et al. 2025](oriordan2025Ngc6505)). Weighing the lens by its ring shows that only about 11% of its middle is dark matter; the rest is stars.',
    tryIt:
      'Pick the Einstein Cross from the list, then this one: two of the nearest lenses known, both among the nearby galaxies.',
  },
  {
    id: 'sdp-81',
    name: 'SDP.81',
    kind: 'lens',
    ra: 135.7982216,
    dec: 0.6518213,
    redshift: 0.299,
    lensed: { name: 'the dusty galaxy', redshift: 3.042, shape: 'arcs' },
    measured:
      'Position of the lens galaxy from [NED](nasaIpacNed). Redshifts 0.299 and 3.042, measured by [Negrello et al. (2010)](doi:10.1126/science.1193420), as [ALMA Partnership et al. (2015)](almaPartnership2015Sdp81) quote them.',
    question: 'How sharp can a lens make a picture?',
    story:
      'In 2014 the ALMA radio telescopes were spread up to 15 km apart to see the finest detail they could, and turned on a galaxy bent into two arcs on a ring about 1.55 arcseconds in radius ([ALMA Partnership et al. 2015](almaPartnership2015Sdp81)). With the lens magnifying it, the dust of a galaxy seen as it was more than 11 billion years ago was mapped on scales under 50 parsecs ([Rybak et al. 2015](rybak2015Sdp81)). The lens galaxy must hold a black hole of more than 300 million Suns, or a third image would show at its centre ([Tamura et al. 2015](tamura2015Sdp81)).',
    estimates: [
      {
        quantity: 'How much the lens magnifies its dust',
        values: [
          {
            value: 'about 11 times',
            method: 'from earlier models fitted to coarser images, as the ALMA paper quotes them',
            source: '[ALMA Partnership et al. 2015](almaPartnership2015Sdp81), introduction',
          },
          {
            value: '17.6 ± 0.4 times',
            method: 'from a model fitted directly to the sharp ALMA data',
            source: '[Rybak et al. 2015](rybak2015Sdp81)',
          },
        ],
      },
    ],
    tryIt:
      'Zoom to it and look away from the Milky Way: the galaxy whose light it bends lies on that line, about five times farther.',
  },
  {
    id: 'cosmic-horseshoe',
    name: 'Cosmic Horseshoe',
    kind: 'lens',
    ra: 177.138125,
    dec: 19.500972,
    redshift: 0.444,
    lensed: { name: 'the far galaxy', redshift: 2.379, shape: 'horseshoe' },
    measured:
      'Position and redshifts (0.444 for the lens, 2.379 for the galaxy behind) from [Belokurov et al. (2007)](belokurov2007Horseshoe), Table 1.',
    question: 'How heavy is a galaxy that bends light into a horseshoe?',
    story:
      'Found in the Sloan Digital Sky Survey, a ring of light 10 arcseconds across wraps 300° of the way round a giant red galaxy ([Belokurov et al. 2007](belokurov2007Horseshoe)). The ring is so wide because the lens is so heavy: about 5.4 trillion Suns lie inside it, the heaviest galaxy lens known when it was found. At its centre is one of the heaviest black holes found, about 36 billion Suns, weighed from the bent light and the motions of the galaxy’s stars together ([Melo-Carneiro et al. 2025](meloCarneiro2025Horseshoe)).',
    estimates: [
      {
        quantity: 'How much the lens magnifies the galaxy behind',
        values: [
          {
            value: 'about 25 to 35 times',
            method: 'from models of the lens',
            source: '[Belokurov et al. 2007](belokurov2007Horseshoe), section 3.2',
          },
          {
            value: 'about 50 times',
            method: 'a rough estimate from how thin the ring is',
            source: '[Belokurov et al. 2007](belokurov2007Horseshoe), section 3.2',
          },
        ],
      },
    ],
    tryIt:
      'Zoom to it, then pick the Einstein Cross: one lens bends its source into four points, the other into a near-ring 10 arcseconds across.',
  },
  {
    id: 'sn-refsdal',
    name: 'Supernova Refsdal',
    kind: 'lens',
    ra: 177.399167,
    dec: 22.398611,
    redshift: 0.54,
    lensed: { name: 'the supernova’s galaxy', redshift: 1.49, shape: 'cross' },
    measured:
      'Position of the cluster MACS J1149.5+2223 from [Kelly et al. (2023)](kelly2023RefsdalH0). Redshifts 0.54 for the lens and 1.49 for the supernova’s galaxy from [Kelly et al. (2015)](kelly2015Refsdal).',
    question: 'Can we predict where a star will explode in the sky?',
    story:
      'In November 2014 Hubble caught one exploding star seen four times, in a cross round a galaxy of a cluster ([Kelly et al. 2015](kelly2015Refsdal)). The cluster bends the light of the star’s galaxy along other, longer paths too, so lens models predicted the explosion would be seen again. On 11 December 2015 it appeared where they said ([Kelly et al. 2016](kelly2016Refsdal)), 376 days after the first image ([Kelly et al. 2023](kelly2023RefsdalDelay)). That delay measures how fast the universe expands ([Kelly et al. 2023](kelly2023RefsdalH0)).',
    estimates: [
      {
        quantity: 'How long until it reappeared',
        values: [
          {
            value: '224 to 361 days',
            method: 'predicted by seven lens models before it reappeared',
            source: '[Treu et al. 2016](treu2016Refsdal), Table 6',
          },
          {
            value: '376 days',
            method: 'measured, with an uncertainty of about 6 days',
            source: '[Kelly et al. 2023](kelly2023RefsdalDelay)',
          },
        ],
      },
      {
        quantity: 'How fast the universe expands, from the delay',
        values: [
          {
            value: '64.8 km/s per megaparsec, give or take about 4',
            method: 'with all eight lens models made before it reappeared',
            source: '[Kelly et al. 2023](kelly2023RefsdalH0)',
          },
          {
            value: '66.6 km/s per megaparsec, give or take about 4',
            method: 'with the two models that best match what was seen',
            source: '[Kelly et al. 2023](kelly2023RefsdalH0)',
          },
        ],
      },
    ],
    tryIt:
      'Zoom to it: the cluster sits among the survey’s galaxies, and the supernova’s own galaxy lies about twice as far, on the same line.',
  },
  {
    id: 'earendel',
    name: 'Earendel',
    kind: 'lens',
    ra: 24.33243,
    dec: -8.47797,
    redshift: 0.566,
    lensed: { name: 'the Sunrise Arc', redshift: 5.926, shape: 'arc' },
    measured:
      'Position of the cluster WHL0137−08 from [NED](nasaIpacNed), its redshift, 0.566, from [Welch et al. (2022)](welch2022Earendel). The Sunrise Arc’s redshift, 5.926, from its spectrum ([Pascale et al. 2025](pascale2025Earendel)); from its colours, [Welch et al. (2022)](welch2022Earendel) had 6.2 ± 0.1.',
    question: 'Can we see a single star in the early universe?',
    story:
      'A cluster of galaxies stretches a far galaxy into a long thin arc, the Sunrise Arc. On it sits one tiny point of light, Earendel, right where the lens magnifies most ([Welch et al. 2022](welch2022Earendel)). If it is magnified thousands of times, it is a single star of 50 to 100 Suns, seen as it was in the universe’s first billion years. Later lens models and its spectrum suggest it may be a small cluster of stars instead ([Scofield et al. 2025](scofield2025Earendel); [Pascale et al. 2025](pascale2025Earendel)). The question is open. Here the marker is the cluster, the lens.',
    estimates: [
      {
        quantity: 'What Earendel is',
        values: [
          {
            value: 'a single star, magnified 1,000 to 40,000 times',
            method:
              'lens models that put it on the line of greatest magnification; seen again with JWST, it was still one point, smaller than 0.02 parsecs',
            source:
              '[Welch et al. 2022](welch2022Earendel), Table 1; [Welch et al. 2022, JWST](welch2022EarendelJwst)',
          },
          {
            value: 'a cluster of stars, magnified 43 to 67 times',
            method:
              'a new lens model, with more images from JWST, puts that line more than an arcsecond away',
            source: '[Scofield et al. 2025](scofield2025Earendel)',
          },
          {
            value: 'a cluster of stars 30 to 150 million years old, poor in metals',
            method:
              'its spectrum fits such a cluster as well as it fits a known cluster in the same arc',
            source: '[Pascale et al. 2025](pascale2025Earendel)',
          },
          {
            value: 'perhaps larger than 1 parsec',
            method:
              'unseen clumps of dark matter loosen its size limit, so a small cluster cannot be ruled out',
            source: '[Ji & Dai 2025](jiDai2025Earendel)',
          },
        ],
      },
      {
        quantity: 'Redshift of the Sunrise Arc',
        values: [
          {
            value: '6.2 ± 0.1',
            method: 'from its colours',
            source: '[Welch et al. 2022](welch2022Earendel)',
          },
          {
            value: '5.926',
            method: 'from lines in its spectrum; the arc is placed here by this one',
            source: '[Pascale et al. 2025](pascale2025Earendel)',
          },
        ],
      },
    ],
    tryIt:
      'Zoom to it: the Sunrise Arc lies almost four times farther than the cluster, on the same line, its light more than twice as old.',
  },
];
