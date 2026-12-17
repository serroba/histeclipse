/**
 * The picture each card of the grasslands shows (#1781), chosen by hand, by the find's id: a panel
 * of the find's own paper cropped where the paper is open (CC BY), a rendering said as a
 * rendering; else a Wikimedia Commons photograph of its specimen or near its site, said as such;
 * else a link to the figure in its closed paper; else none, with why. No Commons photo shows a
 * find's own specimen; the Mazongshan jaw is probably the sampled animal, inferred, not stated.
 * Left out, as the decisions ruled: the Ellis County caliche, which is Quaternary; and every
 * figure of a Nature, Science or Elsevier paper, linked at most.
 */

import type { StoryFigures } from '../findFigures';
import type { GrassId } from './finds';

export const GRASS_FIGURES: StoryFigures<GrassId> = {
  'mazongshan-equijubus-grass': {
    commons: 'Equijubus maxilla.jpg',
    shows:
      'The upper jaw of Equijubus normani, IVPP 12534 as its Commons description numbers it, with the crust on its teeth, photographed by Pittman and colleagues: probably the animal whose teeth were sampled, but its paper prints no specimen number, so that is inferred.',
  },
  'lameta-coprolite-grass': {
    commons: 'Lameta Formation at Bara Simla (GeoDIL number - 85).jpg',
    shows:
      'The Lameta Formation at Bara Simla Hill, near Jabalpur: the same rocks at a different locality, not Pisdura, where the dung was found.',
  },
  'canadon-vaca-eocene-savanna': {
    none: 'Its paper prints no licence and its field photographs are not numbered surely enough to link, and Commons has no photograph of Cañadón Vaca.',
  },
  'gran-barranca-phytoliths': {
    commons:
      'Rhynchippus equinus - upper palate and dentition - Sarmiento Formation, Argentina.jpg',
    shows:
      'The upper teeth of Rhynchippus equinus, a late Oligocene high-crowned notoungulate of the Sarmiento Formation: one of the herbivores the record tests, a different specimen, its exact locality not stated on Commons.',
  },
  'tinguiririca-mesowear': {
    paper: 'wilson2026',
    figure: 'Fig. 2',
    crop: 'grasslands/tinguiririca-mesowear.webp',
    licence: 'CC BY 4.0',
    shows:
      'An upper molar of Periphragnis vicentei, SGOPV 3107, from the Tinguiririca Fauna, its wear facets marked with their angles: a rendering of a 3D surface scan, not a photograph.',
  },
  'john-day-bunch-to-sod-grassland': {
    commons: 'John Day River, Kimberly - DPLA - a8c1cb1d0dee91aa8e4e7c420acc9693.jpg',
    shows:
      'The John Day River east of Kimberly, Oregon, in 2009: the country near the fossil soils, not the measured sections themselves.',
  },
  'nebraska-phytoliths-bamboo-to-pooid': {
    paper: 'hermans2026',
    figure: 'Fig. 4d',
    crop: 'grasslands/nebraska-phytoliths-bamboo-to-pooid.webp',
    licence: 'CC BY 4.0',
    shows:
      'Three fossil phytoliths from site NE1, late Eocene Nebraska, classed with the herbaceous bamboos: 3D renderings of microscope scans, not photographs.',
  },
  'patagonia-coastal-pollen': {
    none: 'Its paper is all rights reserved and its only landscape figure is a drawn reconstruction, and Commons has no photograph of the nine sections.',
  },
  'moroto-early-miocene-c4': { paper: 'peppe2023', figure: 'Fig. 3' },
  'junggar-halamagai-open-c3': {
    none: 'Its paper is CC BY-NC-ND, so no crop, and its figures are plots; Commons has no photograph of Halamagai.',
  },
  'tugen-hills-mosaic': {
    commons: 'Orrorin localities.jpg',
    shows:
      'The Orrorin fossil localities in the Tugen Hills, Kenya: the succession sampled, at its younger, Lukeino part, inferred from Orrorin’s formation, not the 15-million-year-old Muruyur beds.',
  },
  'somali-basin-plant-waxes': {
    none: 'A record from deep-sea cores: its papers’ figures are maps and plots, and there is no photograph of the cores to show.',
  },
  'tianshui-yaodian-pollen': { paper: 'liu2016', figure: 'Fig. 2' },
  'potwar-siwalik-fire-and-waxes': {
    none: 'Its paper is CC BY-NC-ND, so no crop, and its figures are plots; Commons has only a replica of an ape’s jaw from these rocks.',
  },
  'pikermi-c4-phytoliths': {
    paper: 'bohme2017',
    figure: 'Fig. 3a',
    crop: 'grasslands/pikermi-c4-phytoliths.webp',
    licence: 'CC BY 4.0',
    shows:
      'Red silts with a band of debris-flow gravel in the Red Conglomeratic Member at Pikermi, by the Megálo Réma stream, a person standing for scale: the rocks of the fossil levels.',
  },
  'central-anatolia-c4-floodplains': {
    paper: 'meijers2026',
    figure: 'Supplementary Fig. S1e',
    crop: 'grasslands/central-anatolia-c4-floodplains.webp',
    licence: 'CC BY 4.0',
    shows:
      'Pale calcretes and root casts in reddish floodplain beds at Orta Tepe S, Cappadocia, where soil carbonates were sampled, a hammer for scale.',
  },
  'ellis-county-berriochloa-anthoecia': { paper: 'thomasson1979', figure: 'Plate 2' },
  'optima-horses-eat-c4': {
    none: 'Its paper is CC BY but has no photograph, only plots, and its quarries are filled in; Commons has none of them.',
  },
  'awash-turkana-woody-cover': {
    none: 'Its paper is all rights reserved and its figures are plots and a map; no Commons photograph of its sites was confirmed.',
  },
  'meade-basin-c4-soils-and-waxes': {
    none: 'Its paper’s figures are a map and plots, and Commons has no photograph of the Meade Basin’s sections.',
  },
  'bay-of-bengal-u1445-indian-peninsula': {
    none: 'A record from a deep-sea core: its paper’s figures are a map and plots, with no photograph to crop.',
  },
  'odp-763-northwest-australia': {
    none: 'A record from a deep-sea core, told second-hand: its describing paper could not be read, and there is no photograph to show.',
  },
  'chinchilla-marsupial-enamel': {
    paper: 'louysPrice2015',
    figure: 'Fig. 8D',
    crop: 'grasslands/chinchilla-marsupial-enamel.webp',
    licence: 'CC BY 4.0',
    shows:
      'The right lower jaw of the kangaroo Sthenurus notabilis, QM F3817, from the Chinchilla Rifle Range: an animal of the same fauna and site, not one of the teeth whose enamel was sampled.',
  },
  'south-china-sea-1146-c4-late': {
    none: 'A record from a deep-sea core: its paper’s figures are a map and plots, with no photograph to crop.',
  },
  'bison-mammoth-c4-since-lgm': {
    none: 'Its paper is CC BY-NC with only maps and plots, and a bison photograph would not show its specimens.',
  },
};
