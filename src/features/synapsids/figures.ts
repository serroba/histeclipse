/**
 * The picture each card of the road to mammals shows (#1759), chosen by hand, by the find's id: a
 * Wikimedia Commons file of the find's own specimen (said as such where it is a CT render, and
 * where it shows another specimen or a museum mount), or a panel of the find's own specimen
 * cropped from its own open paper, else a link to the figure in its paper. Reconstructions and
 * drawings are not used, nor the files the second check and the rulings ruled out: the
 * Tetraceratops holotype on Commons (reproduced by a society's permission, so its licence is in
 * doubt), the Inostrancevia africana skulls (a figure credited as a courtesy), and the Commons
 * crops of Viatkogorgon, whose descriptions copy a mistyped specimen number. Where Commons tags a
 * CC BY paper's figure CC BY-SA, the panel is cropped from the paper instead, credited to it and
 * its licence: Melanedaphodon, Cotylorhynchus and Thrinaxodon.
 */

import type { StoryFigures } from '../findFigures';
import type { SynapsidId } from './finds';

export const SYNAPSID_FIGURES: StoryFigures<SynapsidId> = {
  'archaeothyris-florensis': { paper: 'reisz1971', figure: 'Text-fig. 3' },
  'echinerpeton-intermedium': {
    commons: 'Echinerpeton NMNH.jpg',
    shows:
      'Another Echinerpeton, the disarticulated skeleton USNM 299544 on display at the Smithsonian, not the holotype; whether it is the original or a cast is not stated.',
  },
  'melanedaphodon-hovaneci': {
    paper: 'mann2023',
    figure: 'Fig. 1A',
    crop: 'synapsids/melanedaphodon-hovaneci.webp',
    licence: 'CC BY 4.0',
    shows:
      'The holotype CM 93778, a natural mould of a lower jaw, cheek bones and teeth in dark shale, photographed; no scale bar in this panel.',
  },
  'eocasea-martini': {
    paper: 'reiszFrobisch2014',
    figure: 'Fig. 2',
    crop: 'synapsids/eocasea-martini.webp',
    licence: 'CC BY 4.0',
    shows:
      'The skull region of the holotype KUVP 9616b, photographed beside a millimetre ruler; the paper’s drawing of it is left out.',
  },
  'mesenosaurus-efremovi': {
    paper: 'maho2019',
    figure: 'Fig. 1a',
    crop: 'synapsids/mesenosaurus-efremovi.webp',
    licence: 'CC BY 4.0',
    shows:
      'The holotype skull and jaws OMNH 73209 in left lateral view, photographed, its recurved teeth in a row; the 2 cm scale bar is in a panel left out.',
  },
  'varanops-richards-spur': {
    paper: 'maho2023',
    figure: 'Fig. 1A',
    crop: 'synapsids/varanops-richards-spur.webp',
    licence: 'CC BY 4.0',
    shows:
      'The block ROMVP 87380 with its hip bones, vertebrae, femur and part of the tibia, photographed; the paper’s coloured rendering is left out.',
  },
  'ophiacodon-fast-growth': {
    commons: 'Ophiacodon FMNH.jpg',
    shows:
      'Another Ophiacodon, a mounted skeleton at the Field Museum of Natural History, not one of the sectioned bones.',
  },
  'dimetrodon-teeth': {
    commons: 'Dimetrodon limbatus skeleton.jpg',
    shows:
      'Another Dimetrodon limbatus, a mounted skeleton in a museum, not one of the papers’ teeth or bones; the museum is not named.',
  },
  'cotylorhynchus-romeri': {
    paper: 'reisz2022',
    figure: 'Fig. 1',
    crop: 'synapsids/cotylorhynchus-romeri.webp',
    licence: 'CC BY 4.0',
    shows:
      'The holotype skull OMNH 00637 from the right side, photographed, its upper and lower teeth in a long row, with a 5 cm scale bar.',
  },
  'tetraceratops-insignis': { paper: 'spindler2020', figure: 'Fig. 1' },
  'anteosaurus-bp1-7074': {
    commons: 'Anteosaurus & Moschognathus.png',
    shows:
      'CT reconstructions, not photographs: the skull BP/1/7074 (A) semi-transparent, beside the dinocephalian Moschognathus, AM4950 (B), aligned on their inner ears.',
  },
  'viatkogorgon-kotelnich': {
    paper: 'kammererMasyutin2018',
    figure: 'Fig. 4A',
    crop: 'synapsids/viatkogorgon-kotelnich.webp',
    licence: 'CC BY 4.0',
    shows:
      'The holotype skull PIN 2212/61 in right lateral view, photographed, with the paper’s scale bar; its drawing is left out.',
  },
  'nochnitsa-kpm310': {
    commons: 'Nochnitsa geminidens fossil skull.jpg',
    shows:
      'The holotype skull KPM 310 in left lateral view, a photograph cropped from the paper’s figure and mirrored back to the fossil’s own side.',
  },
  'euchambersia-venom': {
    commons: 'Euchambersia.PNG',
    shows:
      'CT renders, not photographs: the skulls NHMUK R5696 and BP/1/4009 side by side, with close-ups of the deep pit in front of each eye.',
  },
  'rubidgina-rc55': {
    paper: 'duhamel2021',
    figure: 'Fig. 1A',
    crop: 'synapsids/rubidgina-rc55.webp',
    licence: 'CC BY 4.0',
    shows:
      'RC 55 in right lateral view, photographed, its lower jaw in place; two stray labels from the rendering beside it painted white.',
  },
  'inostrancevia-africana': {
    paper: 'macungo2025',
    figure: 'Fig. 4A',
    crop: 'synapsids/inostrancevia-africana.webp',
    licence: 'CC BY 4.0',
    shows:
      'The skull roof of PPM2018-7Z from above, photographed; the figure’s 5 cm scale bar is under the drawing beside it, left out.',
  },
  'lystrosaurus-across-ptb': {
    commons:
      'August 1, 2012 - Fossil Lystrosaurus Skull on Display at the Royal Ontario Museum (ROM 52420).jpg',
    shows:
      'Another Lystrosaurus, the skull ROM 52420 on display at the Royal Ontario Museum; its species and where it was found are not given.',
  },
  'lystrosaurus-embryo': {
    paper: 'benoit2026',
    figure: 'Fig. 1a',
    crop: 'synapsids/lystrosaurus-embryo.webp',
    licence: 'CC BY 4.0',
    shows:
      'The nodule NMQR 3636, the curled-up skeleton showing on its surface, photographed; the scale bar is beside the next panel.',
  },
  'thrinaxodon-burrow': {
    paper: 'fernandez2013',
    figure: 'Fig. 2A',
    crop: 'synapsids/thrinaxodon-burrow.webp',
    licence: 'CC BY 4.0',
    shows:
      'A rendering from synchrotron scans, not a photograph: the skeleton BP/1/7199 from above, as it lay curled inside the burrow cast.',
  },
  'lystrosaurus-antarctic-torpor': {
    paper: 'whitneySidor2020',
    figure: 'Fig. 1a',
    crop: 'synapsids/lystrosaurus-antarctic-torpor.webp',
    licence: 'CC BY 4.0',
    shows:
      'A thin section across the tusk UWBM 118025 under the microscope, its growth rings, and a close-up of the boxed “hibernation zone”.',
  },
  brasilodon: { paper: 'bonaparte2005', figure: 'Fig. 4' },
  riograndia: {
    commons: 'Riograndia guaibensis skulls.jpg',
    shows:
      'Three skulls of Riograndia, both sides of each, photographed for a later study: among them the holotype MCN-PV 2264, with UFRGS-PV-596-T and UFRGS-PV-788-T.',
  },
  morganucodon: {
    commons: 'Morganucodon watsoni.JPG',
    shows:
      'Another Morganucodon, a fossil photographed at the Natural History Museum, London; its number is not given, so it may not be one of the paper’s jaws.',
  },
  kuehneotherium: { paper: 'gill2014', figure: 'Extended Data Fig. 3f–i' },
  hadrocodium: {
    commons: 'Hadrocodium wui lower jaw 1.png',
    shows:
      'CT renders, not photographs: the holotype IVPP 8275’s right lower jaw from the side, and its left from the side and below, as stereo pairs.',
  },
  arboroharamiya: {
    commons: 'Arboroharamiya.jpg',
    shows:
      'Another Arboroharamiya jenkinsi, or a cast, on display at the Baoding Natural History Museum; the holotype STM33-9 is in the Shandong Tianyu Museum.',
  },
  liaoconodon: {
    commons: 'Liaoconodon hui Holotype IVPP.jpg',
    shows:
      'The holotype skeleton IVPP V16051 on display at the Paleozoological Museum of China; whether it is the original or a cast is not stated.',
  },
  'sinobaatar-pani': {
    paper: 'mao2021',
    figure: 'Fig. 1A',
    crop: 'synapsids/sinobaatar-pani.webp',
    licence: 'CC BY 4.0',
    shows:
      'The holotype skeleton BPMC 0051 on its slab, photographed, its long tail curving below; no scale bar in this panel.',
  },
  teinolophos: { paper: 'rich2001', figure: 'Fig. 1' },
};
