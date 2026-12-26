/**
 * Where the famous objects' pictures (famousPictures.ts) come from: each archive's page, the credit
 * it asks for and its licence.
 *
 * Pure: no DOM.
 */

export interface Licence {
  readonly name: string;
  readonly url: string;
}

export const CC_BY: Licence = {
  name: 'CC BY 4.0',
  url: 'https://creativecommons.org/licenses/by/4.0/',
};
/** SDSS's image-use policy says CC BY without a version. */
export const SDSS_CC_BY: Licence = {
  name: 'CC BY',
  url: 'https://www.sdss.org/collaboration/image-use-policy/',
};
export const CC_BY_SA_IGO: Licence = {
  name: 'CC BY-SA 3.0 IGO',
  url: 'https://creativecommons.org/licenses/by-sa/3.0/igo/',
};

/** Chandra's own pictures: SAO claims no copyright, and asks for the credit. */
export const CHANDRA_FREE: Licence = {
  name: 'No copyright claimed',
  url: 'https://chandra.si.edu/photo/image_use.html',
};

/** Where a picture lies on the sky: its centre (degrees, ICRS), its width and height
 * (arcseconds) and which way its top points (degrees east of north). */
export interface PictureSky {
  readonly ra: number;
  readonly dec: number;
  readonly width: number;
  readonly height: number;
  readonly up: number;
}

export interface FamousPicture {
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
  /** Where it lies on the sky, where its file says. */
  readonly sky?: PictureSky;
}

export const hubble = (id: string): string => `https://esahubble.org/images/${id}/`;
export const webb = (id: string): string => `https://esawebb.org/images/${id}/`;
export const eso = (id: string): string => `https://www.eso.org/public/images/${id}/`;
export const noirlab = (id: string): string => `https://noirlab.edu/public/images/${id}/`;
export const sdss = (ra: number, dec: number): string =>
  `https://skyserver.sdss.org/dr18/VisualTools/navi?ra=${String(ra)}&dec=${String(dec)}`;
export const SDSS_CREDIT = 'Sloan Digital Sky Survey';
/** The Legacy Surveys ask for these words unaltered. */
export const LEGACY_CREDIT = 'Legacy Surveys / D. Lang (Perimeter Institute)';
export const UNWISE_CREDIT = 'unWISE / NASA/JPL-Caltech / D. Lang (Perimeter Institute)';
export const legacy = (ra: number, dec: number, layer = 'ls-dr10'): string =>
  `https://www.legacysurvey.org/viewer?ra=${String(ra)}&dec=${String(dec)}&layer=${layer}&zoom=14`;
/** A square cut from a survey round a place, north up. */
export const square = (ra: number, dec: number, side: number): PictureSky => ({
  ra,
  dec,
  width: side,
  height: side,
  up: 0,
});
