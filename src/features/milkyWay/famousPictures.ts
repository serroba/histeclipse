/**
 * A picture for each famous object's card (#1991): real observations where any are free to use,
 * an artist's impression, labelled, only where none is.
 *
 * Retrieved 2026-12-21: the "large" JPEGs of ESA/Hubble, ESA/Webb, ESO and NOIRLab (CC BY 4.0),
 * ESA's Euclid picture (CC BY-SA 3.0 IGO) and SkyServer cutouts from the Sloan Digital Sky Survey
 * DR18 (CC BY), each cropped round its object and served by the site: a square of 320 a side and
 * a copy at most 1600 a side, WebP at quality 80. Issue #1991 keeps the crop script and the
 * SHA-256 of each file fetched. Left without one: the Shapley Supercluster (ESA's picture is not
 * openly licensed), the Boötes Void (an emptiness, nothing to photograph), and Laniakea, the Sloan
 * Great Wall and the Hercules–Corona Borealis Great Wall (too large for any picture). For the four
 * galaxies in Smethurst et al., a broadband portrait cannot show the measured wind.
 * Their cards open the scale drawing from the spectra instead (windComparison.ts).
 *
 * The heaviest black holes' galaxies (famousBlackHoles.ts), retrieved 2026-12-26: cutouts of the
 * DESI Legacy Surveys (release 10; release 9 for IC 1101, whose colours release 10 lacks), of
 * SDSS DR18 for OJ 287, whose middle is overexposed in the Legacy Surveys, and of the infrared
 * unWISE sky (seven years of NEOWISE) for S5 0014+81, north of the others' reach, and
 * SMSS J2157−3602, which the Legacy Surveys show without all their colours.
 * Their crops and the SHA-256 of each file are in the pull request that added them.
 *
 * The active galaxies (famousActiveGalaxies.ts), retrieved 2026-12-26: Hubble for Perseus A,
 * Chandra's X-rays for Cygnus A, SDSS DR18 for Markarian 421 and 501, and infrared unWISE for
 * BL Lacertae, outside the others' reach.
 *
 * Where each served picture lies on the sky (#2037), `sky`: worked out from the sky coordinates
 * its source file carries (its AVM metadata, Spatial.*: a reference point, a scale and a turn,
 * as FITS gives them), with the crop on #1991 applied; for the survey cutouts, from what was
 * asked of the survey: 1,024 pixels a side, north up, at 0.396″ a pixel from SDSS and for
 * NGC 1600, 0.262″ from the Legacy Surveys otherwise, 0.55″ from unWISE, and 0.15″ and 0.25″ from SDSS for
 * Markarian 421 and 501. Cygnus A's file gives its east-west scale without the minus sign; its place
 * and turn were checked against Chandra's own map of the sky. Checked by marking, through
 * it, the five galaxies of Stephan’s Quintet and each object’s own place on its picture: the
 * Cartwheel’s core, the Cosmic Horseshoe’s lens, the Twin Quasar, the middles of Abell 1689 and
 * El Gordo. Left without one: the Einstein Cross, NGC 6505, SDP.81, SN Refsdal and APM
 * 08279+5255, whose files carry no scale; Phoenix A, whose file puts its reference point outside
 * the picture and, read either way up, the cluster not in it; the Great Attractor, whose picture
 * is of the Norma Cluster, some 23° from the middle the site marks; and an artist’s impression,
 * which was never on the sky.
 */

import type { CardImage } from '../../data/pictures';
import { FIELD_PICTURES } from '../../data/observedFields';
import { BURST_PICTURES } from './famousBurstPictures';
import { CLUSTER_PICTURES } from './famousClusterPictures';
import {
  CC_BY,
  CC_BY_SA_IGO,
  CHANDRA_FREE,
  eso,
  type FamousPicture,
  hubble,
  legacy,
  LEGACY_CREDIT,
  type Licence,
  noirlab,
  type PictureSky,
  sdss,
  SDSS_CC_BY,
  SDSS_CREDIT,
  square,
  UNWISE_CREDIT,
  webb,
} from './famousPictureSources';

const PICTURES: Readonly<Record<string, FamousPicture>> = {
  ...CLUSTER_PICTURES,
  ...BURST_PICTURES,
  'einstein-cross': {
    page: hubble('opo9020a'),
    credit: 'NASA & ESA',
    licence: CC_BY,
    alt: 'Hubble, 1990: four blue images of one quasar in a cross round the faint core of the galaxy that bends its light.',
  },
  'ngc-6505': {
    page: 'https://www.esa.int/ESA_Multimedia/Images/2025/02/Euclid_image_of_a_bright_Einstein_ring_around_galaxy_NGC_6505',
    credit:
      'ESA/Euclid/Euclid Consortium/NASA, image processing by J.-C. Cuillandre, G. Anselmi, T. Li',
    licence: CC_BY_SA_IGO,
    alt: 'Euclid: a thin ring of light round the bright core of the galaxy NGC 6505, the bent light of a galaxy far behind it.',
  },
  'sdp-81': {
    page: eso('ann15028a'),
    credit: 'ALMA (NRAO/ESO/NAOJ); B. Saxton NRAO/AUI/NSF',
    licence: CC_BY,
    alt: 'ALMA: an orange ring of radio light, a distant galaxy bent almost into a circle by a nearer one.',
    whole: true,
  },
  'cosmic-horseshoe': {
    page: hubble('potw1151a'),
    credit: 'ESA/Hubble & NASA',
    licence: CC_BY,
    alt: 'Hubble: a blue arc bent almost all the way round a red galaxy, the Cosmic Horseshoe.',
    sky: { ra: 177.13946, dec: 19.49448, width: 128.6, height: 102.2, up: 92.14 },
  },
  'sn-refsdal': {
    page: hubble('ann1526a'),
    credit:
      'NASA, ESA, S. Rodney (John Hopkins University, USA) and the FrontierSN team; T. Treu (University of California Los Angeles, USA), P. Kelly (University of California Berkeley, USA) and the GLASS team; J. Lotz (STScI) and the Frontier Fields team; M. Postman (STScI) and the CLASH team; and Z. Levay (STScI)',
    licence: CC_BY,
    alt: 'Hubble: the galaxy cluster MACS J1149, with circles where the supernova Refsdal was seen and where it reappeared.',
    whole: true,
  },
  earendel: {
    page: hubble('heic2203a'),
    credit: 'NASA, ESA, B. Welch (JHU), D. Coe (STScI), A. Pagan (STScI)',
    licence: CC_BY,
    alt: 'Hubble: galaxies of the cluster WHL0137-08, and the long, thin Sunrise Arc in which the star Earendel lies.',
    whole: true,
    sky: { ra: 24.35351, dec: -8.45786, width: 114.8, height: 143.1, up: 15.15 },
  },
  '3c-48': {
    page: sdss(24.42208, 33.15975),
    credit: SDSS_CREDIT,
    licence: SDSS_CC_BY,
    alt: 'A survey picture: the quasar 3C 48, a blue point with a faint haze of its galaxy round it.',
    sky: { ra: 24.42208, dec: 33.15975, width: 405.5, height: 405.5, up: 0 },
  },
  'phoenix-a': {
    page: hubble('opo1944a'),
    credit: 'NASA, ESA, and NRAO',
    licence: CC_BY,
    alt: 'X-ray, radio and visible light together: the Phoenix Cluster’s hot gas glows purple round its central galaxy.',
    whole: true,
  },
  'twin-quasar': {
    page: hubble('potw1403a'),
    credit: 'ESA/Hubble & NASA',
    licence: CC_BY,
    alt: 'Hubble: two bright blue points close together, two images of one quasar, beside the galaxy that splits its light.',
    sky: { ra: 150.33617, dec: 55.89772, width: 126, height: 118, up: -53.24 },
  },
  'ton-618': {
    page: sdss(187.10404, 31.47713),
    credit: SDSS_CREDIT,
    licence: SDSS_CC_BY,
    alt: 'A survey picture: TON 618, a faint blue point. From 10.8 billion light-years even the brightest quasars look like stars.',
    sky: { ra: 187.10404, dec: 31.47713, width: 405.5, height: 405.5, up: 0 },
  },
  'apm-08279-5255': {
    page: noirlab('noao-04794'),
    credit: 'NOIRLab/NSF/AURA',
    licence: CC_BY,
    alt: 'A ground-based telescope’s field with an arrow to the quasar APM 08279+5255, a small red point.',
    whole: true,
  },
  'j0313-1806': {
    page: noirlab('noirlab2102a'),
    credit: 'NOIRLab/NSF/AURA/J. da Silva (Spaceengine)',
    licence: CC_BY,
    alt: 'An artist’s impression of a quasar: a bright disc of gas swirling round a black hole, a jet rising from it.',
    art: true,
    whole: true,
  },
  'stephans-quintet': {
    ...FIELD_PICTURES['stephans-quintet'],
    licence: CC_BY,
    sky: { ra: 338.99763, dec: 33.9605, width: 380.2, height: 364.5, up: 62.02 },
  },
  'hubble-ultra-deep-field': {
    ...FIELD_PICTURES['hubble-ultra-deep-field'],
    licence: CC_BY,
    sky: { ra: 53.16212, dec: -27.79139, width: 186.2, height: 186.2, up: -46.54 },
  },
  'hoags-object': {
    page: hubble('opo0221a'),
    credit: 'NASA/ESA and The Hubble Heritage Team (STScI/AURA)',
    licence: CC_BY,
    alt: 'Hubble: a yellow core inside a near-perfect blue ring of young stars.',
    whole: true,
    sky: { ra: 229.3106, dec: 21.58559, width: 75.7, height: 74.1, up: -19.3 },
  },
  cartwheel: {
    page: webb('weic2211a'),
    credit: 'NASA, ESA, CSA, STScI',
    licence: CC_BY,
    alt: 'Webb: the Cartwheel, a pink outer ring of new stars and a bright inner ring, spokes between, two small galaxies beside it.',
    whole: true,
    sky: { ra: 9.42347, dec: -33.71323, width: 140.5, height: 129.4, up: -27.97 },
  },
  'great-attractor': {
    page: eso('eso9954c'),
    credit: 'ESO',
    licence: CC_BY,
    alt: 'ESO: a field crowded with the Milky Way’s stars, with the galaxies of the Norma Cluster, near the Great Attractor, among them.',
    whole: true,
  },
  'abell-2218': {
    page: hubble('heic0814a'),
    credit:
      'NASA, ESA, and Johan Richard (Caltech, USA) / Acknowledgement: Davide de Martin & James Long (ESA/Hubble)',
    licence: CC_BY,
    alt: 'Hubble: the yellow galaxies of Abell 2218, with thin arcs round them, the bent light of galaxies far behind.',
    whole: true,
    sky: { ra: 248.9662, dec: 66.21076, width: 189.5, height: 180.1, up: 8.8 },
  },
  'abell-1689': {
    page: hubble('heic1317a'),
    credit:
      'NASA, ESA, the Hubble Heritage Team (STScI/AURA), J. Blakeslee (NRC Herzberg Astrophysics Program, Dominion Astrophysical Observatory), and H. Ford (JHU)',
    licence: CC_BY,
    alt: 'Hubble: the crowded yellow galaxies of Abell 1689, among the many arcs its mass bends.',
    whole: true,
    sky: { ra: 197.87532, dec: -1.33861, width: 200.1, height: 193.1, up: 25.04 },
  },
  'bullet-cluster': {
    page: hubble('opo0639a'),
    credit:
      'X-ray: NASA/CXC/M.Markevitch et al. / Optical: NASA/STScI; Magellan/U.Arizona/D.Clowe et al. / Lensing Map: NASA/STScI; ESO WFI; Magellan/U.Arizona/D.Clowe et al.',
    licence: CC_BY,
    alt: 'The Bullet Cluster: pink hot gas seen in X-rays lags between two blue clouds where lensing finds most of the mass.',
    whole: true,
    sky: { ra: 104.6171, dec: -55.94414, width: 446.1, height: 322.4, up: -0.02 },
  },
  'el-gordo': {
    page: webb('elgordo1'),
    credit:
      'NASA, ESA, CSA, J. Diego (Instituto de Física de Cantabria), B. Frye (University of Arizona), P. Kamieneski (Arizona State University), T. Carleton (Arizona State University), R. Windhorst (Arizona State University), A. Pagan (STScI), J. Summers (Arizona State University), J. D’Silva (University of Western Australia), A. Koekemoer (STScI), A. Robotham (University of Western Australia), R. Windhorst (ASU)',
    licence: CC_BY,
    alt: 'Webb: the galaxies of El Gordo in infrared light, with arcs of galaxies behind it bent by its mass.',
    whole: true,
    sky: { ra: 15.73067, dec: -49.26039, width: 132.7, height: 132.7, up: 5.2 },
  },
  'ngc-1600': {
    page: legacy(67.91612, -5.08627),
    credit: LEGACY_CREDIT,
    licence: CC_BY,
    alt: 'A survey picture: the smooth, pale glow of the galaxy NGC 1600, with two small galaxies beside it.',
    sky: square(67.91612, -5.08627, 405.5),
  },
  'holmberg-15a': {
    page: legacy(10.46029, -9.30313),
    credit: LEGACY_CREDIT,
    licence: CC_BY,
    alt: 'A survey picture: the wide, soft glow of the galaxy Holmberg 15A among the small galaxies of its cluster.',
    sky: square(10.46029, -9.30313, 268.3),
  },
  'ic-1101': {
    page: legacy(227.73375, 5.74479, 'ls-dr9'),
    credit: LEGACY_CREDIT,
    licence: CC_BY,
    alt: 'A survey picture: the long, faint glow of the giant galaxy IC 1101, with many small galaxies round it.',
    sky: square(227.73375, 5.74479, 155.6),
  },
  'abell-1201': {
    page: legacy(168.22709, 13.43591),
    credit: LEGACY_CREDIT,
    licence: CC_BY,
    alt: 'A survey picture: the yellow central galaxy of the cluster Abell 1201, among smaller ones.',
    sky: square(168.22709, 13.43591, 268.3),
  },
  'oj-287': {
    page: sdss(133.70365, 20.10851),
    credit: SDSS_CREDIT,
    licence: SDSS_CC_BY,
    alt: 'A survey picture: OJ 287, a bright point that looks like a star.',
    sky: square(133.70365, 20.10851, 405.5),
  },
  's5-0014-81': {
    page: legacy(4.28531, 81.58559, 'unwise-neo7'),
    credit: UNWISE_CREDIT,
    licence: CC_BY,
    alt: 'An infrared survey picture in false colour: S5 0014+81, a small orange point among white stars.',
    sky: square(4.28531, 81.58559, 563.2),
  },
  'smss-j0529-4351': {
    page: legacy(82.31585, -43.86445),
    credit: LEGACY_CREDIT,
    licence: CC_BY,
    alt: 'A survey picture: SMSS J0529−4351, a white point like a star, left of a much brighter star.',
    sky: square(82.31585, -43.86445, 268.3),
  },
  'smss-j2157-3602': {
    page: legacy(329.36762, -36.03754, 'unwise-neo7'),
    credit: UNWISE_CREDIT,
    licence: CC_BY,
    alt: 'An infrared survey picture in false colour: SMSS J2157−3602, a small orange point among white stars.',
    sky: square(329.36762, -36.03754, 563.2),
  },
  'perseus-a': {
    page: hubble('heic0817a'),
    credit: 'NASA, ESA and Andy Fabian (University of Cambridge, UK)',
    licence: CC_BY,
    alt: 'Hubble: the bright, hazy galaxy Perseus A with thin red threads of gas reaching out all round it.',
    sky: { ra: 49.95162, dec: 41.51139, width: 231.3, height: 179.2, up: -8.5 },
  },
  'markarian-421': {
    page: sdss(166.11381, 38.20883),
    credit: SDSS_CREDIT,
    licence: SDSS_CC_BY,
    alt: 'A survey picture: Markarian 421, a blue-white point in a soft yellow galaxy, with a small galaxy beside it.',
    sky: square(166.11381, 38.20883, 153.6),
  },
  'markarian-501': {
    page: sdss(253.46757, 39.76017),
    credit: SDSS_CREDIT,
    licence: SDSS_CC_BY,
    alt: 'A survey picture: Markarian 501, a wide, oval yellow galaxy with a bright centre.',
    sky: square(253.46757, 39.76017, 256),
  },
  'cygnus-a': {
    page: 'https://chandra.si.edu/photo/2015/iyl/more.html',
    credit: 'NASA/CXC/SAO',
    licence: CHANDRA_FREE,
    alt: 'Chandra’s X-rays, in blue: a glowing oval round a bright centre, with bright spots at both ends where the jets stop.',
    sky: { ra: 299.86715, dec: 40.7345, width: 162.5, height: 130.8, up: 11.97 },
  },
  'bl-lacertae': {
    page: legacy(330.68038, 42.27777, 'unwise-neo7'),
    credit: UNWISE_CREDIT,
    licence: CC_BY,
    alt: 'An infrared survey picture in false colour: BL Lacertae, a bright orange point among many white stars.',
    sky: square(330.68038, 42.27777, 563.2),
  },
  'gaia-bh1': {
    page: noirlab('noirlab2227a'),
    credit: 'International Gemini Observatory/NOIRLab/NSF/AURA/J. da Silva/Spaceengine/M. Zamani',
    licence: CC_BY,
    alt: 'An artist’s impression: a Sun-like star beside a black hole, whose gravity bends the starlight behind it into a ring.',
    art: true,
  },
  'gaia-bh3': {
    page: eso('eso2408c'),
    credit: 'ESO/Digitized Sky Survey 2. Acknowledgement: D. De Martin.',
    licence: CC_BY,
    alt: 'A sky survey’s crowded star field in Aquila: Gaia BH3’s star is at the centre; the black hole itself cannot be seen.',
  },
  'cygnus-x1': {
    page: noirlab('noao-cyg_x1'),
    credit:
      'T.A. Rector (University of Alaska Anchorage) and H. Schweiker (WIYN and NOIRLab/NSF/AURA)',
    licence: CC_BY,
    alt: 'Cygnus X-1’s star among glowing gas, with a faint curved shock above it, driven by the black hole’s jet.',
    whole: true,
  },
};

/** The picture for a famous object's card, by its id; none for one without. */
export function famousPicture(id: string): CardImage | undefined {
  const picture = PICTURES[id];
  if (picture === undefined) return undefined;
  const base = `${import.meta.env.BASE_URL}pictures/famous/${id}`;
  const change = picture.whole === true ? 'resized' : 'cropped and resized';
  return {
    src: `${base}-thumb.webp`,
    large: `${base}.webp`,
    alt: picture.alt,
    credit: `${picture.art === true ? 'Artist’s impression. ' : ''}${picture.credit} · ${picture.licence.name} · ${change}`,
    page: picture.page,
  };
}

/** Whether its picture is an artist's impression, drawn rather than seen (#2035). */
export function famousPictureDrawn(id: string): boolean {
  return PICTURES[id]?.art === true;
}

/** Where its picture lies on the sky (#2037); none where its file does not say. */
export function famousPictureSky(id: string): PictureSky | undefined {
  return PICTURES[id]?.sky;
}

/** Its licence's own page, for a link beside the credit. */
export function famousPictureLicence(id: string): Licence | undefined {
  return PICTURES[id]?.licence;
}

/** The ids with a picture. */
export const FAMOUS_PICTURE_IDS: readonly string[] = Object.keys(PICTURES);
