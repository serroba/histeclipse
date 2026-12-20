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
  // Naidu et al. (2026), Table 1, in degrees.
  'mom-z14': {
    ra: 150.0933255,
    dec: 2.2731627,
    source: 'https://arxiv.org/pdf/2505.11263#page=7',
  },
  // Carniani et al. (2024), Table 1, ICRS.
  'jades-gs-z14-1': {
    ra: 53.07427083,
    dec: -27.88592778,
    source: 'https://arxiv.org/pdf/2405.18485#page=6',
  },
  // Donnan et al. (2026), Table 1, in degrees.
  'pan-z14-1': {
    ra: 334.25035598,
    dec: 0.3792145611,
    source: 'https://arxiv.org/pdf/2601.11515#page=3',
  },
  // Curtis-Lake et al. (2023), Table 1, the full names in degrees.
  'jades-gs-z13-0': {
    ra: 53.14988,
    dec: -27.7765,
    source: 'https://arxiv.org/pdf/2212.04568#page=4',
  },
  // Witstok et al. (2025), footnote, in degrees.
  'jades-gs-z13-1-la': {
    ra: 53.06475,
    dec: -27.89024,
    source: 'https://arxiv.org/pdf/2408.16608#page=6',
  },
  'jades-gs-z12-0': {
    ra: 53.16634,
    dec: -27.82156,
    source: 'https://arxiv.org/pdf/2212.04568#page=4',
  },
  // Wang et al. (2023), Table 1, in degrees; lensed by Abell 2744, marked at its image.
  'uncover-z12': {
    ra: 3.51356,
    dec: -30.3568,
    source: 'https://arxiv.org/pdf/2308.03745#page=8',
  },
  // Zavala et al. (2024), ALMA position.
  ghz2: {
    ra: 3.499,
    dec: -30.32476667,
    source: 'https://arxiv.org/pdf/2411.03593#page=4',
  },
  'jades-gs-z11-0': {
    ra: 53.16476,
    dec: -27.77463,
    source: 'https://arxiv.org/pdf/2212.04568#page=4',
  },
  // Arrabal Haro et al. (2023), Table 1, J2000 in degrees.
  'maisies-galaxy': {
    ra: 214.943152,
    dec: 52.942442,
    source: 'https://arxiv.org/pdf/2303.15431#page=6',
  },
  'ceers2-588': {
    ra: 214.90664,
    dec: 52.945504,
    source: 'https://arxiv.org/pdf/2303.15431#page=6',
  },
};
