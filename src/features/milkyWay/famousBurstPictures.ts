/**
 * Pictures for `famousBursts`, retrieved 2026-12-26: the "large" JPEGs of NOIRLab and ESA/Webb
 * (CC BY 4.0), served as `famousPictures` serves its own. The radio burst's is the inset of
 * NOIRLab's picture, with its label. Their crops and the SHA-256 of each file are in the pull
 * request that added them.
 */

import { CC_BY, type FamousPicture, noirlab, webb } from './famousPictureSources';

export const BURST_PICTURES: Readonly<Record<string, FamousPicture>> = {
  'grb-221009a': {
    page: noirlab('noirlab2224b'),
    credit:
      'International Gemini Observatory/NOIRLab/NSF/AURA/B. O’Connor (UMD/GWU) & J. Rastinejad & W. Fong (Northwestern Univ). Image processing: T.A. Rector (University of Alaska Anchorage/NSF NOIRLab), J. Miller, M. Zamani & D. de Martin (NSF NOIRLab)',
    licence: CC_BY,
    alt: 'Gemini South: a small red dot, the fading glow of the gamma-ray burst GRB 221009A, among hundreds of nearer stars.',
    // The file's own rotation, checked against a Pan-STARRS cutout of the same stars: east is up.
    sky: { ra: 288.2645, dec: 19.77319, width: 222.3, height: 143.4, up: 90 },
  },
  'frb-121102': {
    page: noirlab('gemini1701a'),
    credit: 'Gemini Observatory/AURA/NSF/NRC',
    licence: CC_BY,
    alt: 'Gemini North: a faint green smudge in a red circle, the dwarf galaxy the radio bursts FRB 121102 come from.',
  },
  'the-cliff': {
    page: webb('littlereddots'),
    credit: 'NASA, ESA, CSA, STScI, D. Kocevski (Colby College)',
    licence: CC_BY,
    alt: 'Webb: six little red dots, each a yellow-white point in a fuzzy red ring. The Cliff itself is not among them.',
    whole: true,
  },
};
