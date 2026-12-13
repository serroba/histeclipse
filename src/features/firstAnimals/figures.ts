/**
 * The picture each card of First animals shows (#1757), chosen by hand, by the find's id: a panel
 * of the find's own specimen cropped from its own open paper, or a Wikimedia Commons photograph
 * (the find's own specimen, or another of the same animal, said as such), else a link to the
 * figure in its paper. Reconstructions, drawings, models and casts are not used, nor the files
 * the second check ruled out: the Charnia "replica of holotype", the Auroralumina file as a whole
 * (its plastotype is a cast), the Fortune Head section with delegates, and the drawn Saccorhytus,
 * Nomgoliella, Fuxianhuia, Haikouichthys and Kerygmachela. The Charnia holotype on Commons and the
 * Myllokunmingia from Yunnan University are credited to others than their papers' licences cover,
 * so their figures are linked instead.
 */

import type { StoryFigures } from '../findFigures';
import type { AnimalId } from './finds';

export const ANIMAL_FIGURES: StoryFigures<AnimalId> = {
  'weng-an-embryos': {
    commons: 'Yin et al. 2022 S7.jpg',
    shows:
      'A Megaclonophycus-stage embryo-like fossil in an SEM image with a close-up, beside a CT surface rendering and slice.',
  },
  'mistaken-point-e-surface': {
    paper: 'dunn2021',
    figure: 'Fig. 5E',
    crop: 'first-animals/mistaken-point-e-surface.webp',
    licence: 'CC BY 4.0',
    shows:
      'Fractofusus misrai on the E Surface at Mistaken Point, photographed in the field, with a 5 cm scale bar.',
  },
  haootia: {
    paper: 'liu2014',
    figure: 'Fig. 1a',
    crop: 'first-animals/haootia.webp',
    licence: 'CC BY 4.0',
    shows:
      'The holotype of Haootia quadriformis in situ at Back Cove, with the paper’s current-direction arrow and a 10 mm scale bar.',
  },
  'charnia-masoni': { paper: 'wilby2011', figure: 'Fig. 2A' },
  auroralumina: {
    paper: 'dunn2022',
    figure: 'Fig. 1a',
    crop: 'first-animals/auroralumina.webp',
    licence: 'CC BY 4.0',
    shows:
      'The holotype mould GSM 105874 in the field under low-angle light, outlined beside Bradgatia and Charnia, with a 5 cm scale bar.',
  },
  'dickinsonia-white-sea-steroids': { paper: 'bobrovskiy2018', figure: 'Fig. 1B' },
  'dickinsonia-nilpena': {
    paper: 'evans2017',
    figure: 'Fig. 2B',
    crop: 'first-animals/dickinsonia-nilpena.webp',
    licence: 'CC BY 4.0',
    shows:
      'Dickinsonia costata specimen 1TFB-01, in situ in the Ediacara Member at Nilpena, with a 1 cm scale bar.',
  },
  kimberella: {
    paper: 'mccandless2026',
    figure: 'Fig. 3A',
    crop: 'first-animals/kimberella.webp',
    licence: 'CC BY 4.0',
    shows:
      'The holotype of Kimberella quadrata, SAMA P12734, with the paper’s labels for the body and flange and a 10 mm scale bar.',
  },
  spriggina: {
    commons: 'Spriggina observed in situ at Nilpena Ediacara National Park.jpg',
    shows:
      'Another Spriggina, photographed in the field at Nilpena, not one of the paper’s numbered specimens; there is no scale.',
  },
  'cloudina-reefs-nama': { paper: 'penny2014', figure: 'Fig. 1' },
  'namacalathus-nama': {
    paper: 'shore2021',
    figure: 'Fig. 1A',
    crop: 'first-animals/namacalathus-nama.webp',
    licence: 'CC BY-NC 4.0',
    shows:
      'An upright Namacalathus cup on museum specimen F1547 seen from above, its central opening labelled, with a 2 mm scale bar.',
  },
  'shibantan-biota': {
    commons: 'Wutubus fossil Dunn et Liu2017.png',
    shows:
      'Another Wutubus annularis tube, with faint rings, on a bedding surface; Commons names neither the specimen nor the site.',
  },
  'shibantan-trackways': {
    paper: 'chen2018',
    figure: 'Fig. 2A',
    crop: 'first-animals/shibantan-trackways.webp',
    licence: 'CC BY-NC 4.0',
    shows:
      'The top surface of slab NIGP-166148 with trackways TW1 and TW2 and burrows UB1–UB3 labelled, and a 2 cm scale bar.',
  },
  'cloudinomorph-guts-wood-canyon': {
    paper: 'schiffbauer2020',
    figure: 'Fig. 4a',
    crop: 'first-animals/cloudinomorph-guts-wood-canyon.webp',
    licence: 'CC BY 4.0',
    shows:
      'The pyritized cloudinomorph tube USNM-WCF_001 in plan view under light, with the paper’s boxes and a 2 mm scale bar.',
  },
  'cloudina-boreholes-tamengo': {
    paper: 'beckerKerber2017',
    figure: 'Fig. 4A–C',
    crop: 'first-animals/cloudina-boreholes-tamengo.webp',
    licence: 'CC BY 4.0',
    shows:
      'Three Cloudina tubes under the stereomicroscope, arrows on the round bore holes, with 1 mm and 0.5 mm scale bars.',
  },
  'himatiichnus-arimas': {
    paper: 'turk2024',
    figure: 'Fig. 2a',
    crop: 'first-animals/himatiichnus-arimas.webp',
    licence: 'CC BY 4.0',
    shows:
      'The holotype of Himatiichnus mangano on the bed sole, slab GSN F1643, with the paper’s labels and a 1 cm scale bar.',
  },
  'fortune-head-gssp': { paper: 'brasier1994', figure: 'Fig. 3' },
  'saccorhytus-kuanchuanpu': { paper: 'liu2022', figure: 'Fig. 1' },
  'nomgoliella-bayan-gorge': { paper: 'li2024', figure: 'Fig. 1' },
  'boundary-dating-spring-mountains': { paper: 'nelson2023', figure: 'Fig. 3' },
  'chengjiang-fuxianhuia-brain': {
    commons: 'Fuxianhuia protensa, Chengjiang biota.jpg',
    shows:
      'Another Fuxianhuia protensa, about 5 cm long in side view, on display at the Chengjiang fossil museum, not the brain specimen.',
  },
  'chengjiang-myllokunmingiid': { paper: 'zhaoLiSelden2019', figure: 'Fig. 3' },
  'qingjiang-isoxys-minor': {
    paper: 'ma2023',
    figure: 'Fig. 4A',
    crop: 'first-animals/qingjiang-isoxys-minor.webp',
    licence: 'CC BY 4.0',
    shows:
      'Isoxys minor specimen JY0874 seen from the side with its egg cluster, labelled, beside a red alga, with a 5 mm scale bar.',
  },
  'qingjiang-sanshapentella': {
    paper: 'yun2022',
    figure: 'Fig. 1b',
    crop: 'first-animals/qingjiang-sanshapentella.webp',
    licence: 'CC BY 4.0',
    shows:
      'The holotype LELE-TZ-001 (specimen I) with the huddled specimen III, the paper’s boxes on its branches, and a 10 mm scale bar.',
  },
  'sirius-passet-kerygmachela': {
    paper: 'park2018',
    figure: 'Fig. 1a',
    crop: 'first-animals/sirius-passet-kerygmachela.webp',
    licence: 'CC BY 4.0',
    shows:
      'The part of Kerygmachela kierkegaardi specimen MGUH 32048a, the whole slab, with the paper’s scale bar.',
  },
  'emu-bay-anomalocaris-eye': {
    paper: 'patersonEdgecombe2020',
    figure: 'Fig. 4A',
    crop: 'first-animals/emu-bay-anomalocaris-eye.webp',
    licence: 'CC BY-NC 4.0',
    shows:
      'The compound eye SAM P49070 of Anomalocaris aff. canadensis, its lenses visible, with the paper’s box and a 5 mm scale bar.',
  },
  'emu-bay-briggsi-eye': {
    commons: 'Echidnacaris eye.jpg',
    shows:
      'Acute zone-type eyes of ‘Anomalocaris’ briggsi, SAM P48377 and SAM P54853, in three photographs with scale bars.',
  },
  'burgess-opabinia': {
    paper: 'briggs2015',
    figure: 'Fig. 1a',
    crop: 'first-animals/burgess-opabinia.webp',
    licence: 'CC BY 4.0',
    shows:
      'The counterpart of Opabinia regalis USNM 155600 under low-angle light, flipped as in the paper; there is no scale bar.',
  },
  'kaili-wiwaxia-microfossils': { paper: 'harvey2012', figure: 'Fig. 3' },
  'marble-canyon-metaspriggina': {
    commons: 'Metaspriggina.jpg',
    shows:
      'Another Metaspriggina, in the Royal Ontario Museum’s collection, its V-shaped muscle blocks visible; its site and number are not given.',
  },
  'marble-canyon-mollisonia': {
    commons:
      'Central nervous system preservation in Mollisonia symmetrica from the Cambrian (Wuliuan) Burgess Shale, Walcott Quarry, without annotations.png',
    shows:
      'Another Mollisonia symmetrica, USNM 305093 from the Walcott Quarry, in three photographs showing its nervous system, with 1 mm scale bars.',
  },
};
