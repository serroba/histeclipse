/**
 * The picture each card of the horses shows (#1772), chosen by hand, by the find's id: a panel of
 * the find's own paper cropped where the paper is open (CC BY); else a Wikimedia Commons photograph
 * of the find's own specimen or site, said as such, a museum mount said as a mount; else a link to
 * the figure in its closed paper; else none, with why. Left out, as the second check ruled: the
 * Natural History Museum's Hyracotherium, a life model; Owen's 1841 drawing; the Commons
 * Pliohippus pernix, a cast; the Utah Equus simplicidens, not from Hagerman; the two Commons
 * Hippotherium files, whose source paper's licence is not confirmed; and the Darmstadt Messel mare,
 * another specimen. The Montopoli card shows the type skull of Equus stenonis, said as not from
 * Montopoli, and the Botai card the wild Wally's Beach jaw it is compared with. The Plains card
 * shows no picture: its paper is all rights reserved, and this story shows no images of remains
 * from Indigenous contexts.
 */

import type { StoryFigures } from '../findFigures';
import type { HorseId } from './finds';

export const HORSE_FIGURES: StoryFigures<HorseId> = {
  'sifrhippus-sandrae-petm': {
    commons: 'Sifrhippus sandrae LACM.jpg',
    shows:
      'A skeletal mount of Sifrhippus sandrae, LACM 3340/42885, at the Natural History Museum of Los Angeles County: a specimen of the species, not the PETM teeth, and a mount that may include restored parts.',
  },
  'arenahippus-etm2-dwarfing': {
    none: 'Its paper charts tooth sizes and has no photograph of a specimen, and Commons has none of these teeth.',
  },
  'hyracotherium-leporinum': { paper: 'bronnertMetais2023', figure: 'Fig. 7' },
  'eurohippus-messel-fetus': {
    paper: 'franzen2015',
    figure: 'Fig. 2',
    crop: 'horses/eurohippus-messel-fetus.webp',
    licence: 'CC BY 4.0',
    shows:
      'The Messel mare SMF-ME-11034 lying on her side, her skull at the left, with the bones of her unborn foal ringed in white, and a 10 cm scale; photograph by Sven Tränkner, Senckenberg.',
  },
  'propalaeotherium-hassiacum-messel': {
    commons: 'Propalaeotherium hassiacum - Naturmuseum Senckenberg - DSC02245.JPG',
    shows:
      'A Propalaeotherium hassiacum on show at the Naturmuseum Senckenberg, Frankfurt; its specimen number is not given, and it may be a cast.',
  },
  'epihippus-rancho-mission-viejo': { paper: 'kellyMurphey2016', figure: 'Fig. 6' },
  'propalaeotherium-sudrei-aumelas': { paper: 'remy2019', figure: 'Fig. 3A' },
  'miohippus-annectens-turtle-cove': { paper: 'famoso2017', figure: 'Fig. 3' },
  'parahippus-leonensis-thomas-farm': {
    commons: 'Parahippus leonensis FLMNH.jpg',
    shows:
      'A skeletal mount of Parahippus leonensis at the Florida Museum of Natural History; its specimen numbers are not given, and it may be a composite or a cast.',
  },
  'merychippus-primus-sheep-creek': { paper: 'hulbertMacFadden1991', figure: 'Fig. 6' },
  'anchitherium-carpetana': {
    commons: 'Anchitherium sp. maxillary - Carpetana site - Madrid, Spain.jpg',
    shows:
      'An upper jaw of Anchitherium from the Carpetana site in Madrid, on show at the Museo Arqueológico Regional: Carpetana material, not one of the teeth sectioned in the paper.',
  },
  'ashfall-fossil-beds': {
    commons: 'Ashfall Fossil Beds - Teleoceras and Cormohipparion.jpg',
    shows:
      'Skeletons in place at Ashfall: marker 1 on a young rhinoceros, Teleoceras, and marker 2 on a three-toed horse, Cormohipparion occidentale, as the park’s signs name them.',
  },
  'pliohippus-pernix-ashfall': { paper: 'janisBernor2019', figure: 'Fig. 5' },
  'hippotherium-weihoense-linxia': {
    none: 'Its paper’s photographs of the specimens are in its supplement, not checked here, and the Commons photographs of the species come from a paper whose licence could not be confirmed.',
  },
  'hippotherium-primigenium-howenegg': { paper: 'wolf2012', figure: 'Fig. 2' },
  'dinohippus-mexicanus-rancho-el-ocote': {
    paper: 'carranza2019',
    figure: 'Fig. 3',
    crop: 'horses/dinohippus-mexicanus-rancho-el-ocote.webp',
    licence: 'CC BY 4.0',
    shows:
      'The lower jaw MPGJ 1683 of Dinohippus mexicanus in ventral view, its incisors at the left and its cheek teeth along the jaw, with a 10 cm scale.',
  },
  'laetoli-hipparion-trackway': { paper: 'vincelette2023', figure: 'Fig. 4' },
  'equus-simplicidens-hagerman': {
    paper: 'bernor2019',
    figure: 'Fig. 3A',
    crop: 'horses/equus-simplicidens-hagerman.webp',
    licence: 'CC BY 4.0',
    shows:
      'The skull USNM12573 of Equus simplicidens, an adult male from the Hagerman Horse Quarry, in side view.',
  },
  'equus-datum-montopoli': {
    paper: 'bernor2019',
    figure: 'Fig. 4A',
    crop: 'horses/equus-datum-montopoli.webp',
    licence: 'CC BY 4.0',
    shows:
      'Not a Montopoli fossil: the type skull of Equus stenonis, IGF 560, from Terranova in the Upper Valdarno, about 1.8 million years old, in side view; no photograph of the Montopoli toe bones was found.',
  },
  'haringtonhippus-stilt-legged': {
    commons: 'Metatarsus horses.jpg',
    shows:
      'Three Yukon foot bones side by side, a figure of the paper that named the genus: the slender metatarsal of the stilt-legged Haringtonhippus beside the stouter ones of two caballine horses.',
  },
  'klondike-sedadna': {
    none: 'It is DNA in frozen silt: its paper has charts of reads and no photograph of a specimen.',
  },
  'stevens-village-sedadna': {
    none: 'It is DNA in a permafrost layer: its paper has a stratigraphic drawing, no photograph, and no open licence.',
  },
  'botai-przewalski-horses': {
    paper: 'taylorBarronOrtiz2021',
    figure: 'Fig. 5',
    crop: 'horses/botai-przewalski-horses.webp',
    licence: 'CC BY 4.0',
    shows:
      'Not a Botai horse: the jaw DhPg-8: 861.1 of a wild Pleistocene horse from Wally’s Beach, Alberta, at the Royal Alberta Museum, its bone growth arrowed, the wild comparison for the Botai teeth.',
  },
  'dom2-lower-volga-don': {
    none: 'It is a lineage known from genomes: its papers have maps and charts, no photograph of a specimen.',
  },
  'plains-horses-17th-century': {
    none: 'Its paper is all rights reserved, so its figures are not reproduced, and this story shows no images of remains from Indigenous contexts.',
  },
};
