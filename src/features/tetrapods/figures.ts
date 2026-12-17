/**
 * The picture each four-limbed animals' find's card shows (#1728), chosen by hand, by the find's
 * id: a Wikimedia Commons photograph of the card's own specimen where one is free to show (a cast,
 * or another specimen, said as such), else a panel cropped from its own open (CC BY) paper, else a
 * link to the figure in its paper, else why it has none. Reconstructions and life restorations
 * are not used, nor Lille's Panderichthys skull, a "Reconstitution".
 */

import type { StoryFigures } from '../findFigures';
import type { TetrapodId } from './finds';

export const TETRAPOD_FIGURES: StoryFigures<TetrapodId> = {
  tungsenia: { paper: 'lu2012', figure: 'Fig. 2b–d' },
  tinirau: {
    paper: 'swartz2012',
    figure: 'Fig. 2A',
    crop: 'tetrapods/tinirau.webp',
    licence: 'CC BY 4.0',
    shows:
      'The holotype UCMP 118605 in its slab, the skull at the right and the backbone running left: the photograph only, without the paper’s drawing.',
  },
  panderichthys: { paper: 'boisvert2008', figure: 'Fig. 2' },
  qikiqtania: {
    commons: 'Qikiqtania fossil material.webp',
    shows:
      'Photographs of the holotype NUFV 137, its jaws, palate and pectoral fin in their blocks of rock (Extended Data Fig. 2 of its paper).',
  },
  tiktaalik: {
    commons: 'Tiktaalik Chicago.JPG',
    shows:
      'A cast, probably of the holotype NUFV 108, at the Field Museum, Chicago: the skull, shoulder, pectoral fin and scaled trunk.',
  },
  eusthenopteron: {
    commons: 'Eusthenopteron foordi (fossil lobe-finned fish).jpg',
    shows:
      'Another Eusthenopteron foordi from Miguasha, TMP 2000.042.0010 at the Royal Tyrrell Museum, a real fossil, not a cast: not one of the specimens the card’s papers describe.',
  },
  rhizodus: { paper: 'jeffery2018', figure: 'Fig. 2A' },
  'ujazd-trackway': { paper: 'szrek2025', figure: 'Fig. 3' },
  zachelmie: {
    paper: 'qvarnstrom2018',
    figure: 'Fig. 1b',
    crop: 'tetrapods/zachelmie.webp',
    licence: 'CC BY 4.0',
    shows:
      'A large print of a hand or foot, Muz. PGI 1728.II.1, its digits pressed into the rock as dark grooves, with a scale bar.',
  },
  parmastega: { paper: 'beznosov2019', figure: 'Fig. 1' },
  ichthyostega: {
    commons: 'Ichthyostega skull in Copenhagen.jpg',
    shows:
      'An Ichthyostega skull, specimen A.199, at the Zoological Museum of Copenhagen: not one of the specimens of the card’s model.',
  },
  acanthostega: {
    commons: 'Acanthostega gunnari (Journal.pone.0118882.g001).TIF',
    shows:
      'Photographs of the Acanthostega skulls scanned for its paper, among them MGUH 29019 ‘Boris’ in its slab (Fig. 1 of its paper).',
  },
  brittagnathus: {
    commons: 'Holotype of Brittagnathus minutus.png',
    shows: 'Its only specimen, the jaw NHMD 116368, seen from inside and outside.',
  },
  ventastega: { paper: 'ahlberg2008', figure: 'Fig. 1' },
  strud: { paper: 'olive2016', figure: 'Fig. 3' },
  becco: { paper: 'olive2016', figure: 'Fig. 5' },
  'blue-beach': { paper: 'anderson2015', figure: 'Fig 17' },
  'burnmouth-foot': { paper: 'smithson2012', figure: 'Fig. 2A' },
  ossirarus: {
    commons: 'Ossirarus holotype UMZC 2016.3.png',
    shows: 'Its holotype, UMZC 2016.3, its scattered bones in the siltstone (Fig. 1 of its paper).',
  },
  aytonerpeton: {
    none: 'It is known only from micro-CT scans, with no photograph published; its paper is not open, and Commons has nothing of it.',
  },
  diploradus: {
    none: 'Its paper is not open, its figures were read only in a manuscript whose numbering could not be checked, and Commons has nothing of it.',
  },
  perittodus: { paper: 'smithson2012', figure: 'Fig. 4' },
  koilops: { paper: 'smithson2012', figure: 'Fig. 3C' },
  termonerpeton: {
    paper: 'clack2022',
    figure: 'Fig. 1a',
    crop: 'tetrapods/termonerpeton.webp',
    licence: 'CC BY 4.0',
    shows:
      'The holotype UMZC 2019.1, its hip, leg and foot bones pale against the grey slab, with a 10 mm scale bar.',
  },
  crassigyrinus: {
    commons: 'Crassigyrinus isosurfaces.jpg',
    shows:
      'CT renderings, not photographs, of the four specimens of its paper, among them ‘Dora’, NHMUK VP R10000 (Fig. 1 of its paper).',
  },
  acherontiscus: {
    commons: 'Acherontiscus fossil and CT.jpg',
    shows:
      'Its holotype: a photograph of the skull and the front of the body, beside CT renderings (Fig. 1 of its paper).',
  },
  hylonomus: {
    commons: 'Type specimen of Hylonomus lyelli.png',
    shows:
      'The type specimen of Hylonomus lyelli, as Fig. 3H of the paper read pictures it (cropped on Commons).',
  },
};
