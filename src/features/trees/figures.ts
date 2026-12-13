/**
 * The picture each tree find's card shows (#1688), chosen by hand, by the find's id: a Wikimedia
 * Commons file of the site or its trees where one is free to show, else a panel of its own open
 * (CC BY, CC BY-NC) paper's figure, else a link to the figure in its paper. Where a picture is of
 * the same plant from elsewhere, what it shows says so.
 */

import type { StoryFigures } from '../findFigures';
import type { TreeId } from './finds';

export const TREE_FIGURES: StoryFigures<TreeId> = {
  'la-elcha': {
    commons: 'Dicroidium odontopteroides.jpg',
    shows:
      'A leaf of Dicroidium, the corystosperm these trees bore, from the Molteno Formation of South Africa: not from La Elcha itself.',
  },
  'petrified-forest': {
    commons: 'USA 09788 Petrified Forest Luca Galuzzi 2007.jpg',
    shows:
      'Petrified logs lying in the Petrified Forest National Park, Arizona, their wood turned to coloured quartz.',
  },
  'ginkgo-wood': {
    paper: 'jiang2016',
    figure: 'Fig. 2a',
    crop: 'trees/ginkgo-wood.webp',
    licence: 'CC BY 4.0',
    shows: 'A cross-section of the wood under the microscope: rows of cells, with a growth ring.',
  },
  'ferron-log': {
    paper: 'jud2018',
    figure: 'Fig. 2A',
    crop: 'trees/ferron-log.webp',
    licence: 'CC BY-NC 4.0',
    shows:
      'The giant log where it lies in the Ferron Sandstone, Utah, beside a measuring tape and a scale bar.',
  },
  dilwynites: {
    paper: 'macphail2013',
    figure: 'Fig. 2A',
    crop: 'trees/dilwynites.webp',
    licence: 'CC BY 4.0',
    shows: 'One Dilwynites pollen grain under the microscope, its surface finely granular.',
  },
  wollemi: {
    commons: 'Wollemia nobilis (Jan 18, 2022) 01.jpg',
    shows: 'A living Wollemi pine planted at the University of Auckland.',
  },
  xinicaulis: { paper: 'xu2017trees', figure: 'Fig. 5' },
  xinhang: {
    paper: 'gao2022',
    figure: 'Fig. 1A',
    crop: 'trees/xinhang.webp',
    licence: 'CC BY 4.0',
    shows:
      'The base of a Guangdedendron trunk where it stood, in the rock of the Yongchuan mine at Xinhang.',
  },
  wuda: { paper: 'wang2012', figure: 'Fig. 4' },
  chemnitz: {
    commons: 'Versteinerter Wald Chemnitz 2009.jpg',
    shows:
      'Petrified trunks of the Chemnitz forest standing in the Museum für Naturkunde, Chemnitz.',
  },
  'lamping-peak': {
    commons: 'Glossopteris sp. (fossil leaf) (Permian; Antarctica) 1 (49063572172).jpg',
    shows:
      'A Glossopteris leaf from the Permian of Antarctica, at Ohio State University’s Orton Geology Museum: the leaves of these trees, not from Lamping Peak itself.',
  },
  fremouw: {
    none: 'Its paper prints no licence and shows cells, not the trees; Commons has nothing of them.',
  },
  'la-matilde': { none: 'Its paper is closed, and Commons has only a map of the site.' },
  'axel-heiberg': { none: 'Its papers are closed, and Commons has nothing of the forests.' },
  hangman: {
    none: 'Its paper is a preprint whose figures could not be read, and Commons has nothing of it.',
  },
  cairo: { none: 'Its paper is CC BY-NC-ND (no crops), and Commons has nothing of it.' },
  joggins: {
    none: "Its paper's figures are maps and charts, and Commons has nothing of the trees.",
  },
  'cottage-grove': {
    none: 'Its open paper shows the pollen, not the conifers, and Commons has nothing of them.',
  },
  'collinson-ridge': {
    none: "Its open paper's figures are graphs, and Commons has nothing of the trees.",
  },
};
