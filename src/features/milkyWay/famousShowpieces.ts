/**
 * Famous showpieces (#1938): galaxies and a patch of sky known for how they look, and for what
 * that look turned out to mean. Every figure from the paper that measured it, as in
 * `famousObjects`.
 */

import type { FamousObject } from './famousObjects';

export const SHOWPIECES: readonly FamousObject[] = [
  {
    id: 'stephans-quintet',
    name: 'Stephan’s Quintet',
    kind: 'galaxy',
    ra: 338.9895833,
    dec: 33.96,
    redshift: 0.0215,
    measured:
      'Position of the group from [NED](nasaIpacNed). Redshift 0.0215, the median of its four members moving together, from [Hickson et al. (1992)](hickson1992), Table 3.',
    question: 'Are galaxies that look close together really neighbours?',
    story:
      'In 1877 Édouard Stephan, at Marseille, listed four very faint nebulae here ([Stephan 1877](stephan1877)). Five galaxies seem to crowd together, but one is not with the others: four move away from us at 5,800 to 6,800 km/s, NGC 7320 at under 800 ([Hickson et al. 1992](hickson1992), Table 2). It lies in front, about 33 million light-years away against about 210 million for the rest (10 and 65 Mpc) ([Moles et al. 1997](moles1997Quintet)). Among the four, NGC 7318B is crashing in for the first time ([Sulentic et al. 2001](sulentic2001Quintet)), driving a shock through the gas between the galaxies that glows in the light of hot hydrogen ([Appleton et al. 2006](appleton2006Quintet)); JWST and ALMA have mapped it in fine detail ([Appleton et al. 2023](appleton2023Quintet)).',
    estimates: [
      {
        quantity: 'How fast the collision is',
        values: [
          {
            value: 'about 1,000 km/s',
            method: 'NGC 7318B’s speed along our line of sight, against the group',
            source: '[Sulentic et al. 2001](sulentic2001Quintet)',
          },
          {
            value: 'about 500 to 600 km/s',
            method: 'its collision with NGC 7319 or the gas, from earlier work, as quoted',
            source: '[Appleton et al. 2006](appleton2006Quintet)',
          },
          {
            value: '600 to 800 km/s',
            method: 'the shock wave itself, from JWST and ALMA',
            source: '[Appleton et al. 2023](appleton2023Quintet)',
          },
        ],
      },
    ],
    tryIt:
      'Zoom to it, turn it from the side, then go to NGC 7320, the galaxy in front. It is about a seventh of the way here from Earth.',
  },
  {
    id: 'hubble-ultra-deep-field',
    name: 'Hubble Ultra Deep Field',
    kind: 'field',
    ra: 53.1625,
    dec: -27.79142,
    redshift: 1.79,
    measured:
      'Centre of the field from [Beckwith et al. (2006)](beckwith2006Hudf), Table 1. Placed at redshift 1.79, the median of its galaxies brighter than magnitude 29 by their colours, from [Coe et al. (2006)](coe2006Hudf), Table 9; its galaxies lie at every distance along this line.',
    question: 'What do we see if we stare at one dark patch of sky?',
    story:
      'For 400 orbits in 2003 and 2004, just under a million seconds, Hubble stared at one patch of sky 200 arcseconds across, about a tenth of the full Moon’s width. It holds at least 10,000 objects, nearly all galaxies, down to magnitude 29 ([Beckwith et al. 2006](beckwith2006Hudf)). Of its galaxies brighter than magnitude 29, half are farther than redshift 1.79 by their colours ([Coe et al. 2006](coe2006Hudf)), and JWST’s spectra have confirmed galaxies here beyond redshift 10, seen less than 500 million years after the Big Bang ([Curtis-Lake et al. 2023](curtisLake2023)). The marker stands for the whole line of sight.',
    estimates: [
      {
        quantity: 'Redshift of one faint galaxy, UDFj-39546284',
        values: [
          {
            value: 'about 10.3',
            method: 'from Hubble’s colours, in 2009’s infrared images',
            source: '[Bouwens et al. 2011](bouwens2011Udfj)',
          },
          {
            value: '11.9, or about 2.4',
            method:
              'deeper Hubble images in 2012: very far, or a nearer galaxy glowing in a few lines',
            source: '[Ellis et al. 2013](ellis2013Udf12)',
          },
          {
            value: '2.19, more plausibly',
            method: 'a faint line in Hubble’s spectrum, read as oxygen',
            source: '[Brammer et al. 2013](brammer2013Udfj)',
          },
          {
            value: '11.58',
            method:
              'measured in JWST’s spectrum, which shows no such line: it is very far after all',
            source: '[Curtis-Lake et al. 2023](curtisLake2023)',
          },
        ],
      },
    ],
    tryIt:
      'Zoom to it and look back towards the Milky Way: the field is a line of sight through galaxies at every distance, from near us to beyond the survey’s farthest.',
  },
  {
    id: 'hoags-object',
    name: 'Hoag’s Object',
    kind: 'galaxy',
    ra: 229.3100495,
    dec: 21.5855379,
    redshift: 0.0425,
    measured:
      'Position from [NED](nasaIpacNed). Redshift from its core’s speed, 12,735 ± 4 km/s, by [Schweizer et al. (1987)](schweizer1987Hoag).',
    question: 'Can a galaxy be a perfect ring?',
    story:
      'Arthur Hoag found it in 1950 and wondered if it might even be a lens. It is a round core inside a near-perfect ring. The ring is made of young stars and has the same redshift as the core, so it is one galaxy, not a lens ([Schweizer et al. 1987](schweizer1987Hoag)). The ring of stars, about 150,000 light-years across (47 kpc), lies in a ring of hydrogen twice as wide ([Brosch et al. 2013](brosch2013Hoag)). It is very alone: its nearest known neighbour is about 10 million light-years away (3 Mpc) ([Finkelman et al. 2011](finkelman2011Hoag)). How it got its ring is argued.',
    estimates: [
      {
        quantity: 'How the ring formed',
        values: [
          {
            value: 'a bar that dissolved',
            method:
              'proposed in 1985; both later studies argue against it from its shape and motions',
            source:
              '[Schweizer et al. 1987](schweizer1987Hoag); [Finkelman et al. 2011](finkelman2011Hoag)',
          },
          {
            value: 'a large swallowing of gas or a galaxy, 2 to 3 billion years ago or more',
            method: 'like galaxies with polar rings',
            source: '[Schweizer et al. 1987](schweizer1987Hoag)',
          },
          {
            value: 'gas falling in slowly from around it, onto an old core',
            method:
              'from the motions and ages of its core’s stars; a large swallowing then seems unlikely',
            source: '[Finkelman et al. 2011](finkelman2011Hoag)',
          },
          {
            value: 'no sign of a recent swallowing',
            method: 'from the map of its hydrogen',
            source: '[Brosch et al. 2013](brosch2013Hoag)',
          },
        ],
      },
    ],
    tryIt: 'Pick the Cartwheel Galaxy from the list: another ring, made in a very different way.',
  },
  {
    id: 'cartwheel',
    name: 'Cartwheel Galaxy',
    kind: 'galaxy',
    ra: 9.4214036,
    dec: -33.716309,
    redshift: 0.030187,
    measured:
      'Position from [NED](nasaIpacNed). Redshift from its speed, 9,050 ± 3 km/s, by [Amram et al. (1998)](amram1998Cartwheel).',
    question: 'What happens when one galaxy punches through another?',
    story:
      'A small galaxy plunged through the Cartwheel, slightly off its centre, and the jolt spread out like a ripple on a pond, setting off new stars in a ring ([Struck-Marcell & Higdon 1993](struckMarcellHigdon1993)). Most of its hydrogen is now in that outer ring, and a plume of gas points to a small gas-rich companion, G3, the likeliest intruder ([Higdon 1996](higdon1996Cartwheel)).',
    estimates: [
      {
        quantity: 'How long ago it was hit',
        values: [
          {
            value: 'about 300 million years',
            method: 'from how fast its ring of hydrogen spreads, 53 ± 9 km/s',
            source: '[Higdon 1996](higdon1996Cartwheel)',
          },
          {
            value: '210 to 720 million years',
            method:
              'from how fast its glowing gas spreads, 13 to 30 km/s, depending on where the hit landed',
            source: '[Amram et al. 1998](amram1998Cartwheel)',
          },
        ],
      },
    ],
    tryIt: 'Pick Hoag’s Object from the list: a ring that may have grown slowly instead.',
  },
];
