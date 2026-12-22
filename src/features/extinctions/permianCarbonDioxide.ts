/**
 * Carbon dioxide through the end-Permian extinction (#1229): Wu et al. (2021, Nature
 * Communications, Supplementary Data 3), worked out from the carbon isotopes of fossil plants in
 * southwest China against those of the sea's carbonates, both smoothed (LOESS).
 *
 * Their curve gives the median every 2,000 years from 252.104 to 251.4 Ma; every fifth is kept
 * here, 10,000 years apart, with the last. The ages are theirs: the plants' sections are matched
 * to the sea's carbon-isotope shift and dated by Meishan's ash beds (Burgess et al. 2014).
 *
 * Pure.
 */

import type { ProxyChart } from '../ownTime';

const KYR = 1000 * 365.25 * 86_400;
/** The clock's zero: bed 25 at Meishan, the extinction's start. */
const ZERO = 251.941;

/** Supplementary Data 3, columns A and Q–S. CO₂ in ppm, oldest first. */
const CURVE: readonly (readonly [ma: number, ppm: number, p16: number, p84: number])[] = [
  [252.104, 427, 330, 562],
  [252.094, 428, 334, 556],
  [252.084, 429, 336, 557],
  [252.074, 430, 337, 553],
  [252.064, 432, 336, 562],
  [252.054, 432, 335, 562],
  [252.044, 421, 330, 546],
  [252.034, 424, 332, 553],
  [252.024, 450, 349, 585],
  [252.014, 478, 369, 632],
  [252.004, 510, 391, 681],
  [251.994, 507, 387, 676],
  [251.984, 457, 356, 603],
  [251.974, 449, 351, 589],
  [251.964, 496, 383, 654],
  [251.954, 587, 444, 808],
  [251.944, 618, 460, 860],
  [251.934, 688, 506, 991],
  [251.924, 950, 655, 1542],
  [251.914, 1536, 932, 3352],
  [251.904, 2125, 1172, 5591],
  [251.894, 2507, 1314, 7270],
  [251.884, 2374, 1262, 6732],
  [251.874, 2032, 1128, 5258],
  [251.864, 1802, 1024, 4515],
  [251.854, 1680, 984, 3919],
  [251.844, 1442, 879, 3056],
  [251.834, 1328, 825, 2673],
  [251.824, 1314, 823, 2653],
  [251.814, 1293, 825, 2602],
  [251.804, 1299, 834, 2620],
  [251.794, 1328, 840, 2645],
  [251.784, 1338, 845, 2681],
  [251.774, 1358, 860, 2749],
  [251.764, 1396, 876, 2889],
  [251.754, 1451, 902, 3041],
  [251.744, 1484, 915, 3196],
  [251.734, 1549, 932, 3459],
  [251.724, 1607, 957, 3603],
  [251.714, 1623, 970, 3766],
  [251.704, 1682, 985, 3926],
  [251.694, 1730, 1013, 4126],
  [251.684, 1803, 1034, 4263],
  [251.674, 1845, 1050, 4646],
  [251.664, 1849, 1054, 4540],
  [251.654, 1838, 1052, 4580],
  [251.644, 1872, 1068, 4665],
  [251.634, 1902, 1076, 4800],
  [251.624, 1920, 1091, 4801],
  [251.614, 1948, 1101, 4983],
  [251.604, 1980, 1110, 5068],
  [251.594, 1968, 1113, 5121],
  [251.584, 1945, 1116, 5034],
  [251.574, 1920, 1092, 4980],
  [251.564, 1863, 1070, 4658],
  [251.554, 1782, 1036, 4307],
  [251.544, 1699, 1003, 3981],
  [251.534, 1628, 971, 3696],
  [251.524, 1551, 937, 3411],
  [251.514, 1475, 910, 3107],
  [251.504, 1378, 865, 2823],
  [251.494, 1297, 830, 2540],
  [251.484, 1211, 792, 2294],
  [251.474, 1133, 746, 2087],
  [251.464, 1059, 706, 1851],
  [251.454, 981, 673, 1674],
  [251.444, 916, 631, 1507],
  [251.434, 845, 588, 1354],
  [251.424, 788, 555, 1233],
  [251.414, 731, 518, 1125],
  [251.404, 684, 484, 1024],
  [251.4, 665, 472, 997],
];

export const PERMIAN_CARBON_DIOXIDE: ProxyChart = {
  name: 'Carbon dioxide',
  title: 'Carbon dioxide, ppm, worked out from fossil plants',
  low: 0,
  high: 8000,
  uncertainty: {
    style: 'band',
    description:
      'Shading spans the 16th to 84th percentiles. At the peak the median is 2,507 ppm and the range is 1,314 to 7,270 ppm.',
  },
  series: ['Median ([Wu et al. 2021](wu2021))'],
  readings: CURVE.map(([ma, ppm, p16, p84]) => ({
    seconds: (ZERO - ma) * 1000 * KYR,
    value: ppm,
    range: [p16, p84] as const,
    series: 0,
  })),
  says: 'From the carbon isotopes of fossil plants in southwest China, against the sea’s ([Wu et al. 2021](wu2021)): some 430 ppm before, about 2,500 at the peak, 47,000 years after the extinction began, then near 2,000 again some 340,000 years on. An Earth-system model fitted to other records gives far more, some 7,400 ppm ([Cui et al. 2021](cui2021)). Dated by matching the plants’ carbon-isotope shift to the sea’s at Meishan.',
};
