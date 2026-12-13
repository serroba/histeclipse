/**
 * The picture each flowering-plant find's card shows (#1687), chosen by hand, by the find's id:
 * a Wikimedia Commons file of its fossils where one is free to show, else a panel of its own
 * open (CC BY) paper's figure, else a link to the figure in its paper. Finds whose papers are
 * scanned without a licence or figure we could read show none.
 */

import type { StoryFigures } from '../findFigures';
import type { FlowerId } from './finds';

export const FLOWER_FIGURES: StoryFigures<FlowerId> = {
  'kingsclere-pollen': { paper: 'hughes1991', figure: 'Plate 1' },
  montsechia: {
    commons: 'Montsechia vidalii 20170317.jpg',
    shows:
      'A Montsechia vidalii fossil from Rubies, Lleida, one of its Montsec sites, at the Museo Geominero in Madrid: its slender, branching shoots.',
  },
  archaefructus: {
    commons: 'Archaefructus liaoningensis BMNHC.jpg',
    shows:
      'An Archaefructus liaoningensis fossil at the Beijing Museum of Natural History: a stem with its fruits along it.',
  },
  canrightiopsis: { paper: 'friis2015', figure: 'Fig. 1' },
  'thrips-penacerrada': { paper: 'penalver2012', figure: 'Fig. 1' },
  darwinylus: { paper: 'peris2017', figure: 'Fig. 1' },
  'kateretid-nymphaeales': {
    paper: 'peris2020',
    figure: 'Fig. 1',
    crop: 'flowers/kateretid-nymphaeales.webp',
    licence: 'CC BY 4.0',
    shows:
      'The amber piece NIGP171365: dozens of small beetles in golden amber, many crowded along its lower edge.',
  },
  angimordella: {
    paper: 'bao2019',
    figure: 'Fig. 1A',
    crop: 'flowers/angimordella.webp',
    licence: 'CC BY 4.0',
    shows: 'The holotype, NIGP171315: a small humpbacked beetle in amber, seen from the side.',
  },
  'grass-phytoliths': { paper: 'prasad2011', figure: 'Fig. 1' },
  nanjinganthus: {
    commons: 'Nanjinganthus protologue Figure 1F.jpg',
    shows: 'A slab with many of the flowers taken for Nanjinganthus, from its description.',
  },
  schmeissneria: {
    commons: 'Schmeissneria sinensis 2.jpg',
    shows:
      'The slab of Schmeissneria sinensis from its description: two female structures, a leaf and a short shoot.',
  },
  juraherba: { paper: 'han2016', figure: 'Fig. 2' },
  gastonispermum: {
    none: 'Its paper (Fossil Imprint) is a scan with no licence printed, and Commons has nothing of it.',
  },
  'torres-vedras': {
    none: 'Its paper (Fossil Imprint) is a scan with no licence printed, and Commons has nothing of it.',
  },
  cratosmilax: {
    none: 'Its paper is a scan with no licence printed, and Commons has nothing of it.',
  },
  'tricolpate-portugal': {
    none: 'Its paper is CC BY-NC-ND (no crops), and Commons has nothing of it.',
  },
  euanthus: { none: 'Its paper is CC BY-NC-ND (no crops), and Commons has nothing of it.' },
  'seymour-wood': {
    none: 'Its paper is closed and its plates show other woods; Commons has nothing of it.',
  },
};
