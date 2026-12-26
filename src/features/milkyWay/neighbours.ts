/** Named landmarks between the Milky Way and the survey. A selection, not a volume sample. */
import { SOURCES } from '../../sources/registry';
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

/** The colour its marker on the sky, and the glow standing in for its picture in space, are
 * drawn in: warm for an elliptical, blue for the rest. */
export function neighbourColour(item: Pick<Neighbour, 'type'>): string {
  return item.type.includes('elliptical') ? '#ffdaa3' : '#98dfff';
}

/** de Vaucouleurs et al., Third Reference Catalogue of Bright Galaxies via NASA HEASARC. */
export const RC3 = SOURCES.rc3Galaxies.url;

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

const messier = (n: number) => `${SOURCES.nasaHubbleMessier.url}messier-${String(n)}/`;
const rrLyrae = {
  method: 'RR Lyrae variable stars',
  distanceSource: SOURCES.savino2022M31.url,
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
    distanceSource: SOURCES.pietrzynski2019Lmc.url,
    detail:
      'The Tarantula Nebula in this Milky Way satellite is a nursery for some of the most massive stars known.',
    source: `${SOURCES.nasaHubbleCaldwell.url}caldwell-103/`,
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
    distanceSource: SOURCES.graczyk2020Smc.url,
    detail:
      'Webb traced cool dust through the star-forming region NGC 346 in this small companion of the Milky Way.',
    source: SOURCES.nasaWebbNgc346.url,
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
    distanceSource: SOURCES.mcclain2026Sculptor.url,
    detail:
      'A burst of star formation lights up the dust in the brightest galaxy of the Sculptor Group.',
    source: SOURCES.esoPictures.url + 'potw1017a/',
  },
  {
    id: 'm82',
    name: 'Cigar (M82)',
    type: 'Starburst galaxy',
    group: 'M81 Group',
    ...geometry({ rc3: [148.975, 69.6825, 2.05, 0.42, 65], mpc: [3.53, 0.068] }),
    method: 'Tip of the red giant branch (measurement error only)',
    distanceSource: SOURCES.dalcanton2009Angst.url,
    detail:
      'M82 is pulled at by its neighbour M81. Round its centre stars are born ten times faster than in our whole galaxy, and they blow a wind of gas out of it.',
    source: messier(82),
  },
  {
    id: 'm81',
    name: 'Bode’s Galaxy (M81)',
    type: 'Spiral',
    group: 'M81 Group',
    ...geometry({ rc3: [148.88958333, 69.06666667, 2.43, 0.28, 157], mpc: [3.63, 0.14] }),
    method: 'Cepheid variables and red giant stars',
    distanceSource: SOURCES.nguyen2026M81.url,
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
    distanceSource: SOURCES.harris2010CentaurusA.url,
    detail:
      'A dark belt of dust crosses Centaurus A. A supermassive black hole at its centre powers two jets.',
    source: SOURCES.nasaHubbleCentaurusA.url,
  },
  {
    id: 'm83',
    name: 'Southern Pinwheel (M83)',
    type: 'Barred spiral',
    group: 'M83 Group',
    ...geometry({ rc3: [204.25125, -29.86777778, 2.11, 0.05, null], mpc: [4.5, 0.3] }),
    method: 'Cepheid variables',
    distanceSource: SOURCES.thim2003M83.url,
    detail: 'Hubble’s picture shows bubbles blown by nearly 300 exploded stars among its arms.',
    source: messier(83),
  },
  {
    id: 'm101',
    name: 'Pinwheel (M101)',
    type: 'Spiral',
    group: 'M101 Group',
    ...geometry({
      rc3: [210.80208333, 54.34861111, 2.46, 0.03, null],
      mpc: [6.52, Math.hypot(0.12, 0.15)],
    }),
    method: 'Tip of the red giant branch',
    distanceSource: SOURCES.beaton2019M101.url,
    detail:
      'A giant spiral that we see face-on. Its arms are sprinkled with large clouds of gas where stars are being born.',
    source: messier(101),
  },
  {
    id: 'm106',
    name: 'M106 (NGC 4258)',
    type: 'Spiral',
    group: 'M106 Group',
    ...geometry({
      rc3: [184.74125, 47.30444444, 2.27, 0.41, 150],
      mpc: [7.576, Math.hypot(0.082, 0.076)],
    }),
    method: 'Water masers going round its central black hole',
    distanceSource: SOURCES.reid2019Ngc4258.url,
    detail:
      'M106 has two arms of stars and two more of hot gas, which astronomers put down to the giant black hole at its centre.',
    source: messier(106),
  },
  {
    id: 'm51',
    name: 'Whirlpool (M51)',
    type: 'Spiral',
    group: 'M51 Group',
    ...geometry({ rc3: [202.47208333, 47.19666667, 2.05, 0.21, 163], mpc: [8.58, 0.1] }),
    method: 'Tip of the red giant branch (statistical error only)',
    distanceSource: SOURCES.mcquinn2016M51.url,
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
    distanceSource: SOURCES.mcquinn2016M104.url,
    detail:
      'Seen nearly edge-on, a ring of dust cuts across the bright bulge and gives the Sombrero its broad brim.',
    source: messier(104),
  },
  {
    id: 'ngc7320',
    name: 'NGC 7320',
    type: 'Spiral',
    group: 'In front of Stephan’s Quintet',
    ...geometry({ rc3: [339.0175, 33.94777778, 1.35, 0.29, 132], mpc: [13.2, 2.4] }),
    method: 'Median and spread of 19 published estimates, all but one from how fast it spins',
    distanceSource: SOURCES.steer2017NedD.url,
    detail:
      'The odd one out of Stephan’s Quintet. From Earth it seems to sit among four other galaxies, but they are several times farther away, straight behind it.',
    source: `${SOURCES.esaWebbPictures.url}weic2208a/`,
  },
  {
    id: 'm87',
    name: 'Virgo A (M87)',
    type: 'Giant elliptical',
    group: 'Virgo Cluster',
    ...geometry({ rc3: [187.70708333, 12.39, 1.92, 0.1, null], mpc: [16.8, 0.8] }),
    method: 'Stellar distances adopted by the Event Horizon Telescope team',
    distanceSource: SOURCES.ehtM872019.url,
    detail:
      'A jet from the region around M87’s central black hole carries particles at close to the speed of light.',
    source: messier(87),
  },
  {
    id: 'ngc4038',
    name: 'Antennae (NGC 4038 and 4039)',
    type: 'Merging spirals',
    group: 'NGC 4038 Group',
    ...geometry({ rc3: [180.47041667, -18.865, 1.72, 0.23, 80], mpc: [22, 3] }),
    method: 'Three methods, among them the Type Ia supernova 2007sr',
    distanceSource: SOURCES.schweizer2008Antennae.url,
    detail:
      'Two spirals in the middle of a crash, which has set off a burst of new stars. Long streamers of stars trail from them like an insect’s antennae. Its size and place here are those of NGC 4038, the northern one.',
    source: `${SOURCES.nasaHubbleCaldwell.url}caldwell-60-61/`,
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
    distanceSource: SOURCES.cantiello2018Ngc4993.url,
    detail:
      'Two neutron stars merged here. Astronomers detected both gravitational waves and light from the event, GW170817.',
    source: SOURCES.abbott2017Multimessenger.url,
  },
  {
    id: 'ngc4889',
    name: 'NGC 4889',
    type: 'Giant elliptical',
    group: 'Coma Cluster',
    ...geometry({ rc3: [195.03458333, 27.9775, 1.46, 0.19, 80], mpc: [98.5, 2.2] }),
    method: 'Type Ia supernovae in Coma (cluster luminosity distance, excludes cluster depth)',
    distanceSource: SOURCES.scolnic2025Coma.url,
    detail:
      'This giant elliptical in Coma harbours a black hole of about 21 billion Suns that appears dormant today.',
    source: `${SOURCES.nasaHubbleCaldwell.url}caldwell-35/`,
  },
];
