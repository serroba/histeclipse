/**
 * Observed sky directions in degrees (J2000/ICRS). The provider supplies the
 * redshifts and modelled distances separately. A lensed object is marked at
 * its observed image, without trying to invert the lens.
 */
export const DISTANT_POSITIONS: Readonly<
  Record<string, { ra: number; dec: number; source: string }>
> = {
  // Bordeaux VLBI Image Database, ICRF3 S/X position of 1226+023.
  '3c-273': {
    ra: 187.277915591,
    dec: 2.052388366,
    source: 'https://bvid.astrophy.u-bordeaux.fr/source/382/1226%2B023.html',
  },
  // Swinbank et al. (2010), Table 1, main 870 μm image.
  'smm-j2135-0102': {
    ra: 323.79833333,
    dec: -1.04777778,
    source: 'https://arxiv.org/pdf/1003.3674#page=6',
  },
  // Venemans et al. (2020), Table 1, ALMA position.
  'ulas-j1120-0641': {
    ra: 170.00609583,
    dec: 6.68994167,
    source: 'https://arxiv.org/pdf/2010.14874#page=3',
  },
  // STScI JWST programme 5086, fixed target GNz11.
  'gn-z11': {
    ra: 189.10604208,
    dec: 62.24204167,
    source: 'https://www.stsci.edu/jwst/phase2-public/5086.pdf#page=4',
  },
  // Schouws et al. (2025), Table 1.
  'jades-gs-z14-0': {
    ra: 53.08293708,
    dec: -27.85562917,
    source: 'https://arxiv.org/pdf/2409.20549#page=8',
  },
};
