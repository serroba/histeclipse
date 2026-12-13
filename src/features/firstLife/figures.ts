/**
 * The picture each card of First life shows (#1765), chosen by hand, by the find's id, in this
 * order: a Wikimedia Commons photograph of the find's own specimen (only the Apex chert has one);
 * else a panel cropped from an open paper showing the find's own material; else a Commons
 * photograph of the same rock or place, said plainly to be that and not the find; else a link to the figure in its closed
 * paper; else none, and why. The Commons descriptions' own words are not reused where the papers
 * dispute them.
 */

import type { StoryFigures } from '../findFigures';
import type { LifeId } from './finds';

export const LIFE_FIGURES: StoryFigures<LifeId> = {
  'jack-hills-zircon-graphite': {
    commons: 'Jack Hills detrital zircons BSE micrographs.jpg',
    shows:
      'Other Jack Hills zircons in backscattered-electron images: the same population of grains, not zircon RSES 61-18.8 with its graphite.',
  },
  'saglek-graphite': {
    paper: 'guo2024',
    figure: 'Fig. 1a',
    crop: 'first-life/saglek-graphite.webp',
    licence: 'CC BY 4.0',
    shows:
      'A thin-section scan of Guo’s sample SG-274, banded iron formation from the Saglek Block, with the paper’s marked spots and a 1 cm scale bar: the same block’s rock, not Tashiro’s claimed graphite.',
  },
  'akilia-apatite-graphite': {
    commons: 'Estonian Museum of Natural History Specimen No 175780 photo (g308 g308-1 1 jpg).jpg',
    shows:
      'The rock type, not the find: a museum specimen of fine-grained quartz-pyroxene rock from Akilia island, not the sample whose apatite was measured.',
  },
  'isua-turbidite-graphite': {
    paper: 'harding2025',
    figure: 'Fig. 2a',
    crop: 'first-life/isua-turbidite-graphite.webp',
    licence: 'CC BY 4.0',
    shows:
      'A thin section of the paper’s own Isua metasediment in transmitted light, graphite trails as black bands running through a garnet, marked by red arrows, with a 200 µm scale bar.',
  },
  'nuvvuagittuq-haematite-tubes': {
    commons: 'Nuvvuagittuq belt rocks.jpg',
    shows:
      'The place, not the find: an outcrop of the belt’s altered volcanic and sedimentary rocks at Porpoise Cove, Nuvvuagittuq.',
  },
  'nuvvuagittuq-pectinate-filaments': {
    paper: 'papineau2022',
    figure: 'Fig. 1A',
    crop: 'first-life/nuvvuagittuq-pectinate-filaments.webp',
    licence: 'CC BY-NC 4.0',
    shows:
      'The find itself in transmitted light: a bundle of pectinate-branching haematite filaments in Nuvvuagittuq jasper, with a 1 mm scale bar.',
  },
  'isua-stromatolites': { paper: 'nutman2016', figure: 'Fig. 1a' },
  'dresser-stromatolites-drill-core': {
    commons:
      'Stromatolite (Dresser Formation, Paleoarchean, 3.48 Ga; Normay Mine, North Pole Dome, Pilbara Craton, Western Australia) 1 (32857204117).jpg',
    shows:
      'Another Dresser Formation stromatolite, a museum piece from outcrop at the Normay Mine, North Pole Dome, not the drill-core stromatolites of this find.',
  },
  'dresser-microbial-mat-structures': {
    paper: 'wacey2018',
    figure: 'Fig. 2a',
    crop: 'first-life/dresser-microbial-mat-structures.webp',
    licence: 'CC BY 4.0',
    shows:
      'A thin section of the Dresser Formation, its dark, tufted laminae wrapping vesicles, from the same thin sections as the mat structures, with a 500 µm scale bar.',
  },
  'dresser-hot-spring-deposits': {
    paper: 'djokic2017',
    figure: 'Fig. 1a',
    crop: 'first-life/dresser-hot-spring-deposits.webp',
    licence: 'CC BY 4.0',
    shows:
      'The Dresser geyserite itself in a high-resolution gigapan image, its wavy light and dark laminae, with a 2 mm scale bar.',
  },
  'apex-chert-microfossils': {
    commons: 'Apex Chert microfossils, 14 different specimen.jpg',
    shows:
      'The claimed Apex chert microfossils themselves, fourteen specimens photographed by their describer, among them Primaevifilum and Archaeotrichion.',
  },
  'strelley-pool-stromatolites': {
    commons:
      'Silicified stromatolite (Strelley Pool Formation, Paleoarchean, 3.35-3.46 Ga; East Strelley Greenstone Belt, Pilbara Craton, Western Australia) (15177778617).jpg',
    shows:
      'Another Strelley Pool Formation stromatolite, a cut and polished slice from the East Strelley belt, not one of the reef’s outcrops in the paper.',
  },
  'strelley-pool-sandstone-cells': { paper: 'brasier2015', figure: 'Fig. 5' },
  'hooggenoeg-pillow-lava-tubes': { paper: 'groschMcLoughlin2014', figure: 'Fig. 1' },
  'moodies-land-mats': { paper: 'homann2018', figure: 'Fig. 1' },
  'pongola-chobeni-stromatolites': { paper: 'siahi2017', figure: 'Fig. 13' },
  'pongola-sinqeni-manganese': { paper: 'planavsky2014', figure: 'Fig. 2' },
  'pongola-nconga-oncoids': {
    paper: 'smith2020',
    figure: 'Fig. 2A',
    crop: 'first-life/pongola-nconga-oncoids.webp',
    licence: 'CC BY 4.0',
    shows:
      'A CT reconstruction, not a photograph: one coated granule from the Nconga Formation’s drill core in false-colour 3D, about 2 by 2.5 mm.',
  },
  'tumbiana-stromatolites': { paper: 'flannery2016', figure: 'Fig. 11' },
  'tumbiana-light-carbon': {
    none: 'A measurement, not a specimen: its paper is closed, and Commons has no picture of the Tumbiana Formation.',
  },
  'tumbiana-heavy-nitrogen': {
    none: 'A measurement, known here second-hand: no paper read has a figure of it, and Commons has no picture of the Tumbiana Formation.',
  },
  'roy-hill-biomarkers': { paper: 'brocks1999', figure: 'Fig. 1' },
  'campbellrand-malmani-reefs': { paper: 'sumnerGrotzinger2004', figure: 'Fig. 10' },
  'mount-mcrae-whiff': {
    paper: 'slotznick2022',
    figure: 'Fig. 1B',
    crop: 'first-life/mount-mcrae-whiff.webp',
    licence: 'CC BY-NC 4.0',
    shows:
      'Two pieces of drill core ABDP-9 from the whiff interval, black shale with pale pyrite nodules and laminae, as the paper photographed them.',
  },
};
