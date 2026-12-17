/**
 * The pictures of the reef builders' last finds (#1770), Cretaceous to today, by the find's id:
 * a panel cropped from the find's own open paper (Saiwan from Skelton & Gili, CC BY-SA, the licence
 * kept; Galala's patch reef, CC BY 3.0; Aldabra's site 15J, CC BY); the Copernicus satellite view
 * of the Great Barrier Reef in the 2024 bleaching; Murdjadjo's massif as a landscape, said as such;
 * else a link to the figure in a paper with no open licence; else none, with why. The Commons
 * Vaccinites from the United Arab Emirates is not Saiwan's, so it is not used. Part of
 * `REEF_FIGURES`: see `figures.ts`. Pure.
 */

import type { FindFigure } from '../findFigures';

export const CENOZOIC_FIGURES = {
  'saiwan-rudist-biostromes': {
    paper: 'skeltonGili2025',
    figure: 'Fig. 2A',
    crop: 'reefs/saiwan-rudist-biostromes.webp',
    licence: 'CC BY-SA 4.0',
    shows:
      'A field photograph by Peter Skelton of the Saiwan layer dominated by Vaccinites vesiculosus, its tall rudist shells side by side, with a hammer whose shaft is 35 cm long.',
  },
  'cardenas-coral-rudist-reefs': { paper: 'schafhauser2003', figure: 'Fig. 9' },
  'maiella-rudists-to-corals': { paper: 'coletti2025', figure: 'Fig. 6A' },
  'galala-patch-reef': {
    paper: 'scheibnerSpeijer2008',
    figure: 'Fig. 1',
    crop: 'reefs/galala-patch-reef.webp',
    licence: 'CC BY 3.0',
    shows:
      'A field photograph of the South Galala patch reef on its reef debris, under bedded limestones and over marls, with the paper’s labels and a 25 m scale bar.',
  },
  'murdjadjo-fringing-reef': {
    commons: 'Site du Murdjadjo Site Naturel (Oran).JPG',
    shows:
      'A landscape of the Djebel Murdjadjo massif above Oran, not a close view of its reef limestone.',
  },
  'aldabra-limestone': {
    paper: 'braithwaite2020',
    figure: 'Fig. 5E',
    crop: 'reefs/aldabra-limestone.webp',
    licence: 'CC BY 4.0',
    shows:
      'The Aldabra Limestone at site 15J, Palm Beach, Polymnie: thin, concave-up sheets of the coral Acropora hyacinthus, some in place, with a hammer for scale.',
  },
  'huon-reef-terraces': {
    none: 'Its paper has only maps and logs, no photograph, and no Commons photograph of the terraces was found.',
  },
  'gbr-fossil-reefs': {
    none: 'Its paper draws its cores as logs and cross-sections, with no photograph, and Commons shows only the living reef.',
  },
  'barbados-acropora-cores': {
    none: 'Its paper has a bathymetric map and core logs, no photograph of the cores, and Commons has none of them.',
  },
  'fourth-global-bleaching': {
    commons: 'Extensive bleaching in the Great Barrier Reef (Copernicus 2024-03-05).jpg',
    shows:
      'A Sentinel-2 satellite view of part of the Great Barrier Reef on 6 February 2024, during the 2024 bleaching; it contains modified Copernicus Sentinel data 2024.',
  },
} as const satisfies Readonly<Record<string, FindFigure>>;
