/**
 * Pictures of the near clusters of galaxies (famousNearClusters.ts), retrieved 2026-12-26: the
 * "large" JPEGs of NOIRLab for Virgo and Coma, ESO's publication JPEG for Fornax (CC BY 4.0) and
 * ESA's Euclid picture for Perseus (CC BY-SA 3.0 IGO). Served as `famousPictures` serves its own,
 * but Euclid's, full of faint galaxies, at most 1200 a side. Their crops and the SHA-256 of each
 * file are in the pull request that added them.
 *
 * Their places on the sky come from their files' own coordinates. Euclid's file has none: its place
 * is fitted to seven of its galaxies at their NED positions (NGC 1265, 1270, 1272, 1273, 1275, 1277
 * and 1278), which it matches to within 1″, at the 0.3″ a pixel of Euclid's infrared camera.
 */

import { CC_BY, CC_BY_SA_IGO, eso, type FamousPicture, noirlab } from './famousPictureSources';

export const CLUSTER_PICTURES: Readonly<Record<string, FamousPicture>> = {
  'virgo-cluster': {
    page: noirlab('noao-virgo'),
    credit: 'NOIRLab/NSF/AURA',
    licence: CC_BY,
    alt: 'Kitt Peak: the glowing galaxy M87 in the Virgo Cluster, with smaller galaxies scattered far round it.',
    sky: { ra: 187.20294, dec: 12.4883, width: 7309.4, height: 5177.5, up: 0.06 },
  },
  'coma-cluster': {
    page: noirlab('noirlab2420a'),
    credit: 'CTIO/NOIRLab/DOE/NSF/AURA. Image Processing: D. de Martin & M. Zamani (NSF NOIRLab)',
    licence: CC_BY,
    alt: 'The Dark Energy Camera: two giant, hazy galaxies in the Coma Cluster among hundreds of smaller ones.',
    sky: { ra: 195.03566, dec: 28.00206, width: 3177.5, height: 2012.1, up: 0.01 },
  },
  'fornax-cluster': {
    page: eso('eso1612a'),
    credit: 'ESO. Acknowledgement: Aniello Grado and Luca Limatola',
    licence: CC_BY,
    alt: 'The VLT Survey Telescope: round, golden galaxies of the Fornax Cluster, with a barred spiral galaxy apart from them.',
    sky: { ra: 53.88008, dec: -35.57553, width: 7281.6, height: 5089.5, up: -0.2 },
  },
  'perseus-cluster': {
    page: 'https://www.esa.int/ESA_Multimedia/Images/2023/11/Euclid_s_view_of_the_Perseus_cluster_of_galaxies',
    credit:
      'ESA/Euclid/Euclid Consortium/NASA, image processing by J.-C. Cuillandre (CEA Paris-Saclay), G. Anselmi',
    licence: CC_BY_SA_IGO,
    alt: 'Euclid: the Perseus Cluster, its two brightest galaxies in a shared haze, among a thousand more and countless faint ones behind.',
    sky: { ra: 49.68085, dec: 41.61401, width: 2639.8, height: 2639.8, up: -30.81 },
  },
};
