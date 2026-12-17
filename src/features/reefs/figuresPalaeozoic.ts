/**
 * The pictures of the reef builders' first finds (#1770), Cambrian to Devonian, chosen by hand:
 * none of their papers is both open and holds a photograph of a reef. The open ones have only
 * maps, logs and charts; the Chazy and Estonian reefs' paper is closed, so its figures are
 * linked; two Commons landscapes show the places themselves,
 * said as such, their own descriptions not reused. The polished "Champlain Black Marble" tiles
 * and the National Park Service's colouring-book drawing of the Chazy reef are not used. Part of
 * `REEF_FIGURES`: see `figures.ts`.
 */

import type { FindFigure } from '../findFigures';

export const PALAEOZOIC_FIGURES = {
  'siberia-archaeocyath-reefs': {
    none: 'Its paper has no photograph of a reef, only maps, sections and logs, and no Commons photograph of these reefs was found.',
  },
  'chazy-reefs': { paper: 'kroger2017', figure: 'Fig. 4B and 4E' },
  'vasalemma-reefs': { paper: 'kroger2017', figure: 'Fig. 7A' },
  'hogklint-patch-reefs': {
    commons: 'Högklint 2019.jpg',
    shows:
      'The cliff of Högklint on Gotland’s coast, the type cliff of the Högklint Formation: a landscape, not one of the patch reefs the paper figures.',
  },
  'canning-reef-complex': {
    commons: 'Windjana Gorge - an ancient reef in the Kimberley Western Australia.jpg',
    shows:
      'Windjana Gorge in the Kimberley, cut through the exhumed Devonian reef belt of the Napier Range: a landscape of the place, not a described specimen.',
  },
} as const satisfies Readonly<Record<string, FindFigure>>;
