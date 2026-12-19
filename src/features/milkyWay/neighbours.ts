/** Named landmarks between the Milky Way and the survey. A selection, not a volume sample. */
import { LY_PER_KPC } from '../../astro/milkyWay';

export interface Neighbour {
  readonly id: string;
  readonly name: string;
  /** Equatorial coordinates in degrees, J2000. */
  readonly ra: number;
  readonly dec: number;
  readonly distanceMly: number;
  readonly uncertaintyMly: number;
  /** Projected optical major diameter, in thousands of light-years. */
  readonly diameterKly: number;
  /** Apparent minor/major ratio and approximate axis angle in degrees east of north.
   * RC3 quotes angles for the 1950 equinox, used as-is for the marker orientation. */
  readonly axisRatio: number;
  readonly positionAngle: number | null;
  readonly type: string;
  readonly group: string;
  readonly detail: string;
  readonly source: string;
  readonly method: string;
  readonly distanceSource: string;
}

/** de Vaucouleurs et al., Third Reference Catalogue of Bright Galaxies via NASA HEASARC. */
export const RC3 = 'https://heasarc.gsfc.nasa.gov/w3browse/all/rc3.html';

interface Measurement {
  /** RC3 ra, dec, log_d25, log_r25, position_angle. A missing angle stays unknown. */
  readonly rc3: readonly [number, number, number, number, number | null];
  /** Adopted distance and quoted error, Mpc. Use the larger side of asymmetric errors,
   * combine separate statistical and systematic errors in quadrature where supplied. */
  readonly mpc: readonly [number, number];
}

function geometry({ rc3, mpc }: Measurement) {
  const [ra, dec, logD25, logR25, positionAngle] = rc3;
  const distanceMly = (mpc[0] * LY_PER_KPC) / 1000;
  const uncertaintyMly = (mpc[1] * LY_PER_KPC) / 1000;
  // RC3 tabulates log10 of the apparent diameter in tenths of an arcminute at
  // 25 blue mag/arcsec². This contour gives a rough optical scale. For these local
  // landmarks we approximate angular diameter distance by the quoted distance
  // (a few percent difference at Coma), and ignore inclination and faint outskirts.
  const diameterRad = (10 ** logD25 * Math.PI) / (10 * 60 * 180);
  const diameterKly = 2000 * distanceMly * Math.tan(diameterRad / 2);
  return {
    ra,
    dec,
    positionAngle,
    axisRatio: 10 ** -logR25,
    distanceMly,
    uncertaintyMly,
    diameterKly,
  };
}

const messier = (n: number) =>
  `https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-${String(n)}/`;
const rrLyrae = {
  method: 'RR Lyrae variable stars',
  distanceSource: 'https://doi.org/10.3847/1538-4357/ac91cb',
};

export const NEIGHBOURS: readonly Neighbour[] = [
  {
    id: 'lmc',
    name: 'Large Magellanic Cloud',
    type: 'Barred irregular',
    group: 'Local Group',
    ...geometry({
      rc3: [80.89458333, -69.75611111, 3.81, 0.07, 170],
      mpc: [0.04959, Math.hypot(0.00009, 0.00054)],
    }),
    method: 'Eclipsing binary stars',
    distanceSource: 'https://arxiv.org/abs/1903.08096',
    detail:
      'The Tarantula Nebula in this Milky Way satellite is a nursery for some of the most massive stars known.',
    source:
      'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-caldwell-catalog/caldwell-103/',
  },
  {
    id: 'smc',
    name: 'Small Magellanic Cloud',
    type: 'Dwarf irregular',
    group: 'Local Group',
    ...geometry({
      rc3: [13.15875, -72.80027778, 3.5, 0.23, 45],
      mpc: [0.06244, Math.hypot(0.00047, 0.00081)],
    }),
    method: 'Eclipsing binary stars',
    distanceSource: 'https://arxiv.org/abs/2010.08754',
    detail:
      'Webb traced cool dust through the star-forming region NGC 346 in this small companion of the Milky Way.',
    source:
      'https://science.nasa.gov/missions/webb/nasas-webb-captures-an-ethereal-view-of-ngc-346/',
  },
  {
    id: 'm31',
    name: 'Andromeda (M31)',
    type: 'Spiral',
    group: 'Local Group',
    ...geometry({ rc3: [10.685, 41.26888889, 3.28, 0.49, 35], mpc: [0.7762, 0.022] }),
    ...rrLyrae,
    detail:
      'Hubble spent over a decade mapping Andromeda. Its panorama resolves some 200 million stars, a fraction of the galaxy’s total.',
    source: messier(31),
  },
  {
    id: 'm32',
    name: 'M32',
    type: 'Compact elliptical',
    group: 'Local Group',
    ...geometry({ rc3: [10.67458333, 40.86527778, 1.94, 0.13, 170], mpc: [0.7727, 0.022] }),
    ...rrLyrae,
    detail:
      'This compact satellite of Andromeda appears as a spot of light in the same telescope field as its much larger neighbour.',
    source: messier(32),
  },
  {
    id: 'm110',
    name: 'M110',
    type: 'Dwarf elliptical',
    group: 'Local Group',
    ...geometry({ rc3: [10.09375, 41.68638889, 2.34, 0.3, 170], mpc: [0.8356, 0.023] }),
    ...rrLyrae,
    detail:
      'Astronomers have found signs of young blue stars near the centre of this small satellite of Andromeda.',
    source: messier(110),
  },
  {
    id: 'm33',
    name: 'Triangulum (M33)',
    type: 'Spiral',
    group: 'Local Group',
    ...geometry({ rc3: [23.46208333, 30.66027778, 2.85, 0.23, 23], mpc: [0.859, 0.024] }),
    ...rrLyrae,
    detail: 'One spiral arm holds NGC 604, a star-forming nebula nearly 1,500 light-years across.',
    source: messier(33),
  },
  {
    id: 'ngc253',
    name: 'Sculptor Galaxy (NGC 253)',
    type: 'Starburst spiral',
    group: 'Sculptor Group',
    ...geometry({ rc3: [11.88791667, -25.28833333, 2.44, 0.61, 52], mpc: [3.5, 0.22] }),
    method: 'Tip of the red giant branch',
    distanceSource: 'https://arxiv.org/abs/2403.16011',
    detail:
      'A burst of star formation lights up the dust in the brightest galaxy of the Sculptor Group.',
    source: 'https://eso.org/public/images/potw1017a/',
  },
  {
    id: 'm81',
    name: 'Bode’s Galaxy (M81)',
    type: 'Spiral',
    group: 'M81 Group',
    ...geometry({ rc3: [148.88958333, 69.06666667, 2.43, 0.28, 157], mpc: [3.63, 0.14] }),
    method: 'Cepheid variables and red giant stars',
    distanceSource: 'https://doi.org/10.3847/1538-4357/ae64f0',
    detail: 'Hot young blue stars trace the arms of M81, which wind all the way into the nucleus.',
    source: messier(81),
  },
  {
    id: 'ngc5128',
    name: 'Centaurus A (NGC 5128)',
    type: 'Peculiar elliptical',
    group: 'Centaurus A Group',
    ...geometry({ rc3: [201.37083333, -43.01666667, 2.41, 0.11, 35], mpc: [3.8, 0.1] }),
    method: 'Multiple stellar distance indicators',
    distanceSource: 'https://arxiv.org/abs/0911.3180',
    detail:
      'A dark belt of dust crosses Centaurus A. A supermassive black hole at its centre powers two jets.',
    source: 'https://science.nasa.gov/missions/hubble/active-galaxy-centaurus-a/',
  },
  {
    id: 'm51',
    name: 'Whirlpool (M51)',
    type: 'Spiral',
    group: 'M51 Group',
    ...geometry({ rc3: [202.47208333, 47.19666667, 2.05, 0.21, 163], mpc: [8.58, 0.1] }),
    method: 'Tip of the red giant branch (statistical error only)',
    distanceSource: 'https://arxiv.org/abs/1606.04120',
    detail:
      'A smaller galaxy, NGC 5195, appears at the end of one of the Whirlpool’s two winding arms.',
    source: messier(51),
  },
  {
    id: 'm104',
    name: 'Sombrero (M104)',
    type: 'Disc galaxy',
    group: 'M104 Group',
    ...geometry({
      rc3: [189.9975, -11.62277778, 1.94, 0.39, 90],
      mpc: [9.55, Math.hypot(0.13, 0.31)],
    }),
    method: 'Tip of the red giant branch',
    distanceSource: 'https://arxiv.org/abs/1610.03857',
    detail:
      'Seen nearly edge-on, a ring of dust cuts across the bright bulge and gives the Sombrero its broad brim.',
    source: messier(104),
  },
  {
    id: 'm87',
    name: 'Virgo A (M87)',
    type: 'Giant elliptical',
    group: 'Virgo Cluster',
    ...geometry({ rc3: [187.70708333, 12.39, 1.92, 0.1, null], mpc: [16.8, 0.8] }),
    method: 'Stellar distances adopted by the Event Horizon Telescope team',
    distanceSource: 'https://arxiv.org/abs/1906.11243',
    detail:
      'A jet from the region around M87’s central black hole carries particles at close to the speed of light.',
    source: messier(87),
  },
  {
    id: 'ngc4993',
    name: 'NGC 4993',
    type: 'Lenticular',
    group: 'NGC 4993 Group',
    ...geometry({
      rc3: [197.44708333, -23.38444444, 1.11, 0.06, null],
      mpc: [40.7, Math.hypot(1.4, 1.9)],
    }),
    method: 'Surface brightness fluctuations',
    distanceSource: 'https://arxiv.org/abs/1801.06080',
    detail:
      'Two neutron stars merged here. Astronomers detected both gravitational waves and light from the event, GW170817.',
    source: 'https://arxiv.org/abs/1710.05856',
  },
  {
    id: 'ngc4889',
    name: 'NGC 4889',
    type: 'Giant elliptical',
    group: 'Coma Cluster',
    ...geometry({ rc3: [195.03458333, 27.9775, 1.46, 0.19, 80], mpc: [98.5, 2.2] }),
    method: 'Type Ia supernovae in Coma (cluster luminosity distance, excludes cluster depth)',
    distanceSource: 'https://arxiv.org/abs/2409.14546',
    detail:
      'This giant elliptical in Coma harbours an enormous black hole that appears dormant today.',
    source:
      'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-caldwell-catalog/caldwell-35/',
  },
];
