/**
 * The pictures of the reef builders' Mesozoic finds (#1770), by the find's id, merged into
 * `REEF_FIGURES` (`figures.ts`): a panel of the find's own reef cropped from its open paper (CC
 * BY); a Commons photograph of the place itself, said as such; else a link to the figure in its
 * paper; else none, with why. Not used: the Nützel et al. figures with a third party's photo
 * credit; a Retiophyllia from Gosau in a Munich museum, not the Rötelwand's; a Pamiroseris
 * silesiaca of unstated locality, not the Silesian bioherms'; and a Massenkalk outcrop at Bronnen,
 * not a site the Swabian paper names.
 */

import type { FindFigure } from '../findFigures';

export const MESOZOIC_FIGURES = {
  'gbg-reef': {
    paper: 'kelley2023',
    figure: 'Fig. 4B',
    crop: 'reefs/gbg-reef.webp',
    licence: 'CC BY 4.0',
    shows:
      'An outcrop of the reef’s framework at the Great Bank of Guizhou, with the paper’s labels: dark-grey masses holding Tubiphytes, light-grey to white early marine cement, a 2 cm scale.',
  },
  'silesia-anisian-bioherms': { paper: 'morycowaSzulc2007', figure: 'Fig. 1D' },
  'alpe-di-specie-patch-reefs': { paper: 'russo2005', figure: 'Pl. 3, Fig. 3' },
  'dachstein-reef-margin': {
    commons: 'Gosaukamm from Gosausee.jpg',
    shows:
      'A landscape, not a fossil: the Gosaukamm’s cliffs seen from the Gosausee, the Dachstein reef margin the paper studied; no reef builder can be seen at this distance.',
  },
  'rotelwand-reef': {
    paper: 'nutzel2023',
    figure: 'Fig. 4d',
    crop: 'reefs/rotelwand-reef.webp',
    licence: 'CC BY 4.0',
    shows:
      'A weathered rock sample of the Rötelwand reef’s branching coral bafflestone, SNSB-BSPG 2021 XVI 4, its Cycliphyllia cyclica branches traced in dashed lines, the scale bar 1 cm.',
  },
  'le-perthus-patch-reef': { paper: 'boivin2018', figure: 'Fig. 2a' },
  'swabian-sponge-reefs': {
    none: 'Its paper is a review with no photographs, and no free photograph of the Lochen reefs it names was found.',
  },
  'sardinia-coral-reefs': {
    paper: 'nembrini2021',
    figure: 'Fig. 4f',
    crop: 'reefs/sardinia-coral-reefs.webp',
    licence: 'CC BY 4.0',
    shows:
      'An outcrop of the type 1 build-up, coral–stromatoporoid boundstone (F10) over coral–stromatoporoid rudstone (F9), below the Urzulei Formation, with a 5 m scale.',
  },
} as const satisfies Readonly<Record<string, FindFigure>>;
