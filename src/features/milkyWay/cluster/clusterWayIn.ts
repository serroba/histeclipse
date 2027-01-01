/**
 * What the zoom in to Omega Centauri tells, stretch by stretch, and where each one's stop is: the
 * cluster, the crowd inside it, and the seven stars at its centre that move too fast.
 *
 * Pure: no DOM.
 */

import type { GlobeCamera } from '../../../state/viewState';
import { equatorial } from '../../../globe/galaxyProjection';
import { IDENTITY } from '../../../astro/matrix';
import { cameraAlong, RADII_PER_LIGHT_YEAR } from '../galaxyViews';
import type { StretchIn } from '../heart/wayIn';
import { OMEGA_CENTAURI_AT, OMEGA_CENTAURI_TOLD } from '../omegaCentauri';

/** A stretch of the way in, as many light-years across as it says. */
export interface ClusterStretch extends StretchIn {
  readonly id: 'cluster' | 'crowd' | 'fast';
  /** How what is drawn is known. */
  readonly known: string;
}

export const CLUSTER_WAY_IN: readonly ClusterStretch[] = [
  {
    id: 'cluster',
    from: 700,
    stop: 62,
    name: 'Star cluster',
    title: 'A ball of old stars',
    text: OMEGA_CENTAURI_TOLD.what,
    known:
      'Seen by Hubble: each star’s place, light and colour. Modelled: how far in front or behind it lies. These are the brighter stars of its middle. The cluster goes on well past them, and Hubble measured 1.4 million stars in it ([Häberle et al. 2024](haberle2024Catalogue)).',
  },
  {
    id: 'crowd',
    from: 20,
    stop: 5,
    name: 'In the crowd',
    title: 'Over a thousand stars next door',
    text: 'The star nearest the Sun is 4.2 light-years off. Here, over a thousand stars lie within 1.7 light-years of the centre, counting only those whose motion Hubble could measure, and by our model of how deep each lies. Their motions are real ([Häberle et al. 2024](haberle2024Catalogue)).',
    known:
      'Seen by Hubble: each star’s place and motion across the sky. Modelled: its depth. We draw the paths straight, since nobody has measured a bend.',
  },
  {
    id: 'fast',
    from: 1.8,
    stop: 0.66,
    name: 'Fast stars',
    title: 'Seven stars that move too fast',
    text: 'Gravity from the whole cluster can hold a star up to 62 km/s. These seven go faster: A, the fastest, at 113. With nothing else to hold them they would leave the middle in under 1,000 years. So something heavy may be there that we cannot see ([Häberle et al. 2024](haberle2024OmegaCen)).',
    known:
      'Seen by Hubble over 20 years: where the seven are and how they move across the sky, drawn larger and brighter than they look. Not known: how far in front or behind each lies, so all are drawn level with the centre.',
  },
];

/** The stretch a view `lightYears` wide is in: none from farther out. */
export function clusterStretchAt(lightYears: number): ClusterStretch | undefined {
  return CLUSTER_WAY_IN.findLast(({ from }) => lightYears <= from);
}

/** How wide the view's narrower side is for each unit of distance: twice the tangent of half the
 * 40° the lens is fixed on. */
export const WIDTH_PER_DISTANCE = 2 * Math.tan((20 * Math.PI) / 180);

/** How many light-years wide the view is from `radii` Earth radii off. */
export function widthFrom(radii: number): number {
  return (radii / RADII_PER_LIGHT_YEAR) * WIDTH_PER_DISTANCE;
}

/** How far off a stretch's stop is, Earth radii. */
export function clusterStop({ stop }: Pick<ClusterStretch, 'stop'>): number {
  return (stop / WIDTH_PER_DISTANCE) * RADII_PER_LIGHT_YEAR;
}

/** The cluster whole, seen from Earth's side with north up, as the telescopes saw it. */
export function clusterVantage(): GlobeCamera {
  const [whole] = CLUSTER_WAY_IN;
  const { x, y, z } = equatorial(OMEGA_CENTAURI_AT.ra, OMEGA_CENTAURI_AT.dec, -1);
  const lightYears = (whole?.stop ?? 0) / WIDTH_PER_DISTANCE;
  return cameraAlong([x, y, z], lightYears, IDENTITY);
}
