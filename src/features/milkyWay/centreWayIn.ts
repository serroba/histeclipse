/**
 * What the zoom in to Sagittarius A* tells, stretch by stretch, and where each one's stop is: the
 * stars that go round it, the nearest pass of one of them, and the shadow of the black hole.
 *
 * Pure: no DOM.
 */

import type { StretchIn } from './heart/wayIn';
import { WIDTH_PER_DISTANCE } from './cluster/clusterWayIn';
import { RADII_PER_LIGHT_YEAR } from './galaxyViews';

const AU_PER_LY = 63_241.077;

/** How many AU wide a view `au` off is. */
const across = (au: number): number => au * WIDTH_PER_DISTANCE;

/** A stretch of the way in, as many AU across as it says. */
export interface CentreStretch extends StretchIn {
  readonly id: 'orbits' | 'pass' | 'shadow';
  /** What is left to read of how it is known, a cited paragraph each. */
  readonly how: readonly string[];
  /** How what is drawn is known. */
  readonly known: string;
}

/** How far off the stars' orbits and the shadow are best seen, AU. */
export const ORBITS_FROM_AU = 5000;
export const SHADOW_FROM_AU = 2.4;

export const CENTRE_WAY_IN: readonly CentreStretch[] = [
  {
    id: 'orbits',
    from: Infinity,
    stop: across(ORBITS_FROM_AU),
    name: 'Its stars',
    title: 'Stars round something unseen',
    text: 'All 40 of these stars are bent off their way by one dark point. Only about 4 million Suns, packed into less room than the Solar System, could swing them so ([Gillessen et al. 2017](gillessen2017)). It is Sagittarius A*, the Milky Way’s own black hole.',
    how: [
      'ESO’s telescopes in Chile followed the stars’ places and speeds for 25 years. One point of 4.28 million Suns fits all their orbits ([Gillessen et al. 2017](gillessen2017)).',
      'The star S2 gives the distance too: 26,700 light-years from us, to within 0.3% ([GRAVITY 2019](gravity2019)). For finding the black hole, Reinhard Genzel and Andrea Ghez shared the 2020 Nobel Prize in Physics.',
    ],
    known:
      'Measured: each star’s orbit. Blue-white stars are young and hot, orange ones old and cool. Which side of an orbit is nearer us follows the usual reading of the paper.',
  },
  {
    id: 'pass',
    from: 1500,
    stop: 400,
    name: 'S2’s close pass',
    title: 'A star at 7,700 km a second',
    text: 'Every 16 years the star S2 comes within 120 AU of the black hole, four times as far out as Neptune is from the Sun. It goes by at about 2.5% of the speed of light ([Gillessen et al. 2017](gillessen2017)). Each time round its orbit turns a little, by 12 arcminutes, as Einstein’s relativity says it should ([GRAVITY 2020](gravity2020)).',
    how: [],
    known:
      'Measured: the orbits. Drawn without the turn Einstein’s relativity gives them, which is too small to see here.',
  },
  {
    id: 'shadow',
    from: 14,
    stop: across(SHADOW_FROM_AU),
    name: 'Black hole',
    title: 'The black hole’s shadow',
    text: 'Light that comes too near falls in, and leaves this dark disc. Light that just gets by is bent round it into a ring. In 2017 eight radio telescopes across the Earth, working as one, saw the real ring ([EHT 2022](ehtSgrA2022)).',
    how: [
      'With no spin, a black hole of 4.28 million Suns has an edge of no return about 25 million km across, by our own sum. Its shadow looks 2.6 times as wide, since its pull bends light in from all round.',
      'Seen from Earth the real ring is 52 millionths of an arcsecond across, about 63 million km, as a black hole this heavy should look ([EHT 2022](ehtSgrA2022)).',
      'The black hole probably spins. That would flatten one side of the shadow a little, and is not drawn.',
    ],
    known:
      'Worked out from the mass the stars give: how wide the shadow is, and how light bends round it. Not modelled: the hot gas that makes the ring, drawn as a plain glow.',
  },
];

/** The stretch a view `au` wide is in. */
export function centreStretchAt(au: number): CentreStretch | undefined {
  return CENTRE_WAY_IN.findLast(({ from }) => au <= from);
}

/** How far off a stretch's stop is, Earth radii. */
export function centreStop({ stop }: Pick<CentreStretch, 'stop'>): number {
  return (stop / WIDTH_PER_DISTANCE / AU_PER_LY) * RADII_PER_LIGHT_YEAR;
}

/** Neptune's orbit across, AU. */
const NEPTUNE_ACROSS = 60;

const rounded = (value: number): string =>
  value.toLocaleString('en-US', { maximumSignificantDigits: 2 });

/** How wide a view is, in AU and against something known. */
export function auInWords(au: number): readonly [width: string, against: string] {
  const width = `${rounded(au)} AU wide`;
  return au >= NEPTUNE_ACROSS
    ? [width, `${rounded(au / NEPTUNE_ACROSS)} × Neptune’s orbit`]
    : [width, `${rounded(au)} × the way from Earth to the Sun`];
}
