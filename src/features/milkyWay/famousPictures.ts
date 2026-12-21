/**
 * A picture for each famous object's card (#1991): real observations where any are free to use,
 * an artist's impression, labelled, only where none is.
 *
 * Retrieved 2026-12-21: the "large" JPEGs of ESA/Hubble, ESA/Webb, ESO and NOIRLab (CC BY 4.0),
 * ESA's Euclid picture (CC BY-SA 3.0 IGO) and SkyServer cutouts from the Sloan Digital Sky Survey
 * DR18 (CC BY), each cropped round its object and served by the site: a square of 320 a side and
 * a copy at most 1600 a side, WebP at quality 80. Issue #1991 keeps the crop script and the
 * SHA-256 of each file fetched. Left without one: the Shapley Supercluster (ESA's picture is not
 * openly licensed), the Boötes Void (an emptiness, nothing to photograph) and the Sloan Great
 * Wall (too large for any picture; only maps of the survey show it). For the four
 * galaxies in Smethurst et al., a broadband portrait cannot show the measured wind.
 * Their cards open the scale drawing from the spectra instead (windComparison.ts).
 */

import type { CardImage } from '../../data/pictures';
import { FIELD_PICTURES } from '../../data/observedFields';

interface Licence {
  readonly name: string;
  readonly url: string;
}

const CC_BY: Licence = { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' };
/** SDSS's image-use policy says CC BY without a version. */
const SDSS_CC_BY: Licence = {
  name: 'CC BY',
  url: 'https://www.sdss.org/collaboration/image-use-policy/',
};
const CC_BY_SA_IGO: Licence = {
  name: 'CC BY-SA 3.0 IGO',
  url: 'https://creativecommons.org/licenses/by-sa/3.0/igo/',
};

interface FamousPicture {
  /** Its page in the archive it is from. */
  readonly page: string;
  readonly credit: string;
  readonly licence: Licence;
  /** What it shows, in the site's own words. */
  readonly alt: string;
  /** Drawn, not seen. */
  readonly art?: true;
  /** Only resized, not cropped. */
  readonly whole?: true;
}

const hubble = (id: string) => `https://esahubble.org/images/${id}/`;
const webb = (id: string) => `https://esawebb.org/images/${id}/`;
const eso = (id: string) => `https://www.eso.org/public/images/${id}/`;
const noirlab = (id: string) => `https://noirlab.edu/public/images/${id}/`;
const sdss = (ra: number, dec: number) =>
  `https://skyserver.sdss.org/dr18/VisualTools/navi?ra=${String(ra)}&dec=${String(dec)}`;
const SDSS_CREDIT = 'Sloan Digital Sky Survey';

const PICTURES: Readonly<Record<string, FamousPicture>> = {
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
  },
  '3c-48': {
    page: sdss(24.42208, 33.15975),
    credit: SDSS_CREDIT,
    licence: SDSS_CC_BY,
    alt: 'A survey picture: the quasar 3C 48, a blue point with a faint haze of its galaxy round it.',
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
  },
  'ton-618': {
    page: sdss(187.10404, 31.47713),
    credit: SDSS_CREDIT,
    licence: SDSS_CC_BY,
    alt: 'A survey picture: TON 618, a faint blue point. From 10.8 billion light-years even the brightest quasars look like stars.',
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
  'stephans-quintet': { ...FIELD_PICTURES['stephans-quintet'], licence: CC_BY },
  'hubble-ultra-deep-field': { ...FIELD_PICTURES['hubble-ultra-deep-field'], licence: CC_BY },
  'hoags-object': {
    page: hubble('opo0221a'),
    credit: 'NASA/ESA and The Hubble Heritage Team (STScI/AURA)',
    licence: CC_BY,
    alt: 'Hubble: a yellow core inside a near-perfect blue ring of young stars.',
    whole: true,
  },
  cartwheel: {
    page: webb('weic2211a'),
    credit: 'NASA, ESA, CSA, STScI',
    licence: CC_BY,
    alt: 'Webb: the Cartwheel, a pink outer ring of new stars and a bright inner ring, spokes between, two small galaxies beside it.',
    whole: true,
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
  },
  'abell-1689': {
    page: hubble('heic1317a'),
    credit:
      'NASA, ESA, the Hubble Heritage Team (STScI/AURA), J. Blakeslee (NRC Herzberg Astrophysics Program, Dominion Astrophysical Observatory), and H. Ford (JHU)',
    licence: CC_BY,
    alt: 'Hubble: the crowded yellow galaxies of Abell 1689, among the many arcs its mass bends.',
    whole: true,
  },
  'bullet-cluster': {
    page: hubble('opo0639a'),
    credit:
      'X-ray: NASA/CXC/M.Markevitch et al. / Optical: NASA/STScI; Magellan/U.Arizona/D.Clowe et al. / Lensing Map: NASA/STScI; ESO WFI; Magellan/U.Arizona/D.Clowe et al.',
    licence: CC_BY,
    alt: 'The Bullet Cluster: pink hot gas seen in X-rays lags between two blue clouds where lensing finds most of the mass.',
    whole: true,
  },
  'el-gordo': {
    page: webb('elgordo1'),
    credit:
      'NASA, ESA, CSA, J. Diego (Instituto de Física de Cantabria), B. Frye (University of Arizona), P. Kamieneski (Arizona State University), T. Carleton (Arizona State University), R. Windhorst (Arizona State University), A. Pagan (STScI), J. Summers (Arizona State University), J. D’Silva (University of Western Australia), A. Koekemoer (STScI), A. Robotham (University of Western Australia), R. Windhorst (ASU)',
    licence: CC_BY,
    alt: 'Webb: the galaxies of El Gordo in infrared light, with arcs of galaxies behind it bent by its mass.',
    whole: true,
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

/** Its licence's own page, for a link beside the credit. */
export function famousPictureLicence(id: string): Licence | undefined {
  return PICTURES[id]?.licence;
}

/** The ids with a picture. */
export const FAMOUS_PICTURE_IDS: readonly string[] = Object.keys(PICTURES);
