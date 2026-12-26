/**
 * Well-known galaxies with a busy black hole at their centre: two radio galaxies, whose jets lie
 * across our view, and three blazars, whose jets point almost at us. Every figure from the paper
 * that measured it, as in `famousObjects`.
 *
 * Pure: no DOM.
 */

import type { FamousObject } from './famousObjects';

export const ACTIVE_GALAXIES: readonly FamousObject[] = [
  {
    id: 'perseus-a',
    name: 'Perseus A (NGC 1275)',
    kind: 'galaxy',
    ra: 49.95066713,
    dec: 41.51169545,
    redshift: 0.01767,
    measured: 'Position and redshift from [NED](nasaIpacNed).',
    question: 'Can a black hole make sound?',
    story:
      'Perseus A is the giant galaxy in the middle of the Perseus Cluster. Jets from its black hole blow bubbles in the hot gas that fills the cluster, and ripples spread out from them: [Fabian et al. (2003)](fabian2003Perseus) read those as sound waves, strong enough to keep the gas in the middle from cooling. The bubbles also drag out the red threads of gas in its picture. Some are about 20,000 light-years long (6 kpc) and only some 230 wide (70 pc), held together by magnetic fields ([Fabian et al. 2008](fabian2008Ngc1275)).',
    estimates: [
      {
        quantity: 'Mass of the black hole',
        values: [
          {
            value: 'about 800 million Suns (between 600 million and 1.5 billion)',
            method:
              'from the motion of hydrogen gas in a disc round it, seen with Gemini North; the gas’s own weight may be part of it',
            source: '[Scharwächter et al. 2013](scharwachter2013Ngc1275)',
          },
          {
            value: 'about 340 million Suns',
            method: 'from a jump in the speed of the same kind of gas across the centre, in 2005',
            source: 'Quoted by [Scharwächter et al. 2013](scharwachter2013Ngc1275)',
          },
        ],
      },
    ],
    tryIt: 'Zoom to it and look for the red threads of gas round the galaxy.',
  },
  {
    id: 'markarian-421',
    name: 'Markarian 421',
    kind: 'galaxy',
    ra: 166.1138081,
    dec: 38.20883307,
    redshift: 0.030021,
    measured: 'Position and redshift from [NED](nasaIpacNed).',
    question: 'Which galaxy was the first seen in gamma rays of a trillion electronvolts?',
    story:
      'Markarian 421 is a blazar: a galaxy whose black hole sends a jet almost straight at us. In 1992 it became the first object beyond our Galaxy found to shine in gamma rays of a trillion electronvolts ([Punch et al. 1992](punch1992Mrk421); [Abdo et al. 2011](abdo2011Mrk421)). Its black hole is put at 200 to 900 million Suns ([Abdo et al. 2011](abdo2011Mrk421), from two earlier studies). In 2022 its X-rays were found to be polarised, their waves lined up, at least three times as strongly as its visible light. That suggests a shock in the jet speeds up its particles ([Di Gesu et al. 2022](diGesu2022Mrk421)).',
    tryIt:
      'Zoom to it: the blue point in the middle of the galaxy is where the jet’s light comes from.',
  },
  {
    id: 'markarian-501',
    name: 'Markarian 501',
    kind: 'galaxy',
    ra: 253.4675695,
    dec: 39.76016912,
    redshift: 0.03298,
    measured: 'Position and redshift from [NED](nasaIpacNed).',
    question: 'How fast can a galaxy flicker?',
    story:
      'Markarian 501 is a blazar too, the second found to shine in gamma rays of around a trillion electronvolts ([Quinn et al. 1996](quinn1996Mrk501); [Albert et al. 2007](albert2007Mrk501)). On two nights in 2005 those gamma rays doubled in as little as two minutes ([Albert et al. 2007](albert2007Mrk501)). Its X-rays are polarised about twice as strongly as its visible light, in line with its jet. That points to a shock in the jet as the place where its particles gain their energy ([Liodakis et al. 2022](liodakis2022Mrk501)).',
    tryIt:
      'Pick Markarian 421 from the list, then this one: two blazars, at nearly the same distance from us.',
  },
  {
    id: 'cygnus-a',
    name: 'Cygnus A',
    kind: 'galaxy',
    ra: 299.86815,
    dec: 40.73391556,
    redshift: 0.0562,
    measured: 'Position and redshift from [NED](nasaIpacNed).',
    question: 'Which galaxy shouts the loudest in radio waves?',
    story:
      'No other radio source out to redshift 0.5 is as powerful as Cygnus A ([Tadhunter et al. 2003](tadhunter2003CygnusA)). Two jets leave its centre in opposite directions. Where they end, far out, they light up the hot spots at either side of its X-ray picture ([Chandra X-ray Center](chandraCygnusA)). Its black hole has 2.5 ± 0.7 billion Suns, from the speed of the gas round it, which is not unusual for so big a galaxy ([Tadhunter et al. 2003](tadhunter2003CygnusA)).',
    tryIt:
      'Zoom to it: the bright point in the middle is the galaxy’s centre, and the two at the sides are where its jets end.',
  },
  {
    id: 'bl-lacertae',
    name: 'BL Lacertae',
    kind: 'galaxy',
    ra: 330.6803807,
    dec: 42.27777219,
    redshift: 0.0668,
    measured: 'Position and redshift from [NED](nasaIpacNed).',
    question: 'Why does a galaxy have a star’s name?',
    story:
      'BL Lacertae was first taken for a star of changing brightness in the constellation Lacerta, and named as one ([NASA](nasaIxpeBlLacertae)). In 1968 it was matched to a radio source ([Schmitt 1968](schmitt1968BlLac)). It is a galaxy whose black hole sends a jet almost straight at us, and it gave its name to a whole class of such blazars, the BL Lac objects. In an outburst in 2020 its light rose and fell in cycles as short as 13 hours, which its observers put down to a kink in the jet. They give its black hole 170 million Suns ([Jorstad et al. 2022](jorstad2022BlLac)).',
    tryIt:
      'Zoom to it: even up close it looks like one more star, which is how it kept its secret.',
  },
];
