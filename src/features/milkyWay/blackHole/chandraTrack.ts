import { LY_PER_KPC } from '../../../astro/milkyWay';

/** [Espinasse et al. (2020)](doi:10.3847/2041-8213/ab88b6), Tables 1 and 2 and Fig. 1.
 * Day counts use the first calendar date of each visit, as in Chandra’s movie.
 * For the speed comparison use the observation times in Modified Julian Days.
 * February combines two exposures. The last detection is ObsID 21205.
 * Each detection gives separation in arcseconds and unabsorbed 0.3–8 keV flux
 * in 10⁻¹⁴ erg cm⁻² s⁻¹. */
interface Detection {
  distance: number;
  flux: number;
}

export const visits = [
  {
    date: '13–14 Nov 2018',
    day: 0,
    mjd: 58436,
    north: { distance: 4.27, flux: 7.61 },
    south: { distance: 8.81, flux: 10.5 },
    story:
      'Day 0 is Chandra’s first look, four months after launch. The southern knot stretches almost twice as far along the jet as across it.',
  },
  {
    date: '4–5 Feb 2019',
    day: 83,
    mjd: 58518.95,
    north: { distance: 6.57, flux: 1.48 },
    south: { distance: 12.82, flux: 0.73 },
    story:
      'The southern jet comes towards us. Its light has less distance to travel, so it appears to race ahead. It’s now about fourteen times fainter than in November.',
  },
  {
    date: '24 May 2019',
    day: 192,
    mjd: 58627.5,
    north: { distance: 9.02, flux: 1 },
    south: null,
    story:
      'Chandra caught just six X-ray photons from the northern knot. Even that faint signal let astronomers track its motion.',
  },
  {
    date: '11 Jun 2019',
    day: 210,
    mjd: 58645.5,
    north: { distance: 9.85, flux: 0.28 },
    south: null,
    story:
      'Radio and X-ray observations suggest the jets slowed down. As plasma hits interstellar gas, shock waves can energise electrons that emit X-rays.',
  },
] as const;

export const lastDay = visits[3].day;

// Projected on the sky, at the 2.96 kpc distance used in the paper.
const lyPerArcsecond = (2.96 * LY_PER_KPC * Math.PI) / (180 * 3600);

export function projected(arcseconds: number): string {
  return (arcseconds * lyPerArcsecond).toFixed(2);
}

function blend(a: Detection, b: Detection, share: number): Detection {
  return {
    distance: a.distance + share * (b.distance - a.distance),
    flux: a.flux + share * (b.flux - a.flux),
  };
}

interface TrackPoint extends Detection {
  coast: number;
}

export interface Frame {
  here: (typeof visits)[number];
  moving: boolean;
  north: TrackPoint;
  south: TrackPoint | null;
}

/** The gold markers are a counterfactual. Continue at the fitted initial apparent
 * rates (mas/day, section 4.1), from the fitted launch time. Never use these to
 * place an observed knot or to continue the southern track beyond February. */
export function trackAt(day: number): Frame {
  const index = visits.findLastIndex((visit) => visit.day <= day);
  const here = visits[index] ?? visits[0];
  const next = visits[index + 1];
  const share = next ? (day - here.day) / (next.day - here.day) : 0;
  const sinceLaunch = here.mjd - 58305.97 + share * ((next?.mjd ?? here.mjd) - here.mjd);
  const north = next ? blend(here.north, next.north, share) : here.north;
  const south =
    share === 0
      ? here.south
      : here.south && next?.south
        ? blend(here.south, next.south, share)
        : null;
  return {
    here,
    moving: share > 0,
    north: { ...north, coast: sinceLaunch * 0.0359 },
    south: south && { ...south, coast: sinceLaunch * 0.0933 },
  };
}
