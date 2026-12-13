/**
 * The picture each card of Back to the water shows (#1753), chosen by hand, by the find's id: a
 * Wikimedia Commons photograph of the card's own specimen where one is free to show (a cast, a
 * mount or another specimen said as such), else a panel cropped from its own open paper, else a
 * link to the figure in its paper. Life restorations, drawings and models are not used, nor the
 * files the second check ruled out: the Dinocephalosaurus painting, the Cartorhynchus slab in
 * Beijing and the Cymbospondylus skull in Winnemucca (both looking like casts), the Pakicetus and
 * Ambulocetus reconstructions, the Llanocetus files not confirmed as its holotype, and Kumimanu's
 * drawing. The 2009 whale review's figures are linked, not shown: their own © lines clash with the
 * paper's licence.
 */

import type { StoryFigures } from '../findFigures';
import type { SeaId } from './finds';

export const SEA_FIGURES: StoryFigures<SeaId> = {
  flowerdalen: {
    paper: 'kear2023',
    figure: 'Fig. 1B',
    crop: 'sea-returns/flowerdalen.webp',
    licence: 'CC BY 4.0',
    shows: 'A µCT image of a tail centrum of PMO 245.975, seen obliquely, with its scale bar.',
  },
  marmierfjellet: {
    paper: 'delsett2025',
    figure: 'Fig. 2C',
    crop: 'sea-returns/marmierfjellet.webp',
    licence: 'CC BY 4.0',
    shows:
      'Two Cymbospondylus centra: the tiny foetal PMO 229.744 above and the large adult PMO 229.745 below.',
  },
  'cape-zhitkov': {
    paper: 'nakajima2022',
    figure: 'Fig. 5',
    crop: 'sea-returns/cape-zhitkov.webp',
    licence: 'CC BY 4.0',
    shows: 'The humerus NSM PV 24995 photographed from six sides, with the paper’s labels.',
  },
  cartorhynchus: {
    commons: 'Cartorhynchus lenticarpus (holotype, AGB6257).png',
    shows: 'The holotype AGB 6257, photographed for a later paper (photograph by Wei Wang).',
  },
  hupehsuchus: {
    commons: 'Parahupehsuchus.png',
    shows:
      'The holotype of Parahupehsuchus longus, WGSC 26005, one of the card’s two animals: its trunk enclosed in a tube of ribs.',
  },
  lariosaurus: {
    paper: 'liLiu2020',
    figure: 'Fig. 2a',
    crop: 'sea-returns/lariosaurus.webp',
    licence: 'CC BY 4.0',
    shows:
      'The skeleton HFUT YZS-16-01 from above, its backbone and ribs in a long row: the photograph only.',
  },
  chaohusaurus: {
    paper: 'motani2014',
    figure: 'Fig. 2',
    crop: 'sea-returns/chaohusaurus.webp',
    licence: 'CC BY 4.0',
    shows:
      'The mother AGM I-1 on her slab, with embryos among her bones and one emerging near the pelvis: the photograph only.',
  },
  sclerocormus: {
    commons: 'Sclerocormus.jpg',
    shows: 'The holotype AGB6265, as Fig. 1 of its paper shows it.',
  },
  cymbospondylus: { paper: 'sander2021', figure: 'Fig. 2' },
  dinocephalosaurus: {
    paper: 'liu2017',
    figure: 'Fig. 3a',
    crop: 'sea-returns/dinocephalosaurus.webp',
    licence: 'CC BY 4.0',
    shows:
      'The three blocks of LPV 30280 laid out as found, with close-ups of the embryo and a swallowed fish set into them.',
  },
  mixosaurus: {
    paper: 'gu2026',
    figure: 'Fig. 1A',
    crop: 'sea-returns/mixosaurus.webp',
    licence: 'CC BY 4.0',
    shows: 'The whole skeleton ZMNH M8769 on its slab, its fetuses among its ribs.',
  },
  atopodentatus: {
    commons: 'Atopodentatus unicus (IVPP V20291).png',
    shows: 'The specimen IVPP V20291, photographed for a later paper (photograph by Wei Wang).',
  },
  shonisaurus: {
    commons:
      '2014-07-28 13 05 39 View from the east into the fossil shelter in Berlin–Ichthyosaur State Park, Nevada.JPG',
    shows:
      'The bone bed of Quarry 2 in its shelter at Berlin–Ichthyosaur State Park, ribs in the foreground: the skeletons left in place.',
  },
  odontochelys: {
    commons: 'Odontochelys-Paleozoological Museum of China.jpg',
    shows:
      'The paratype on display in Beijing, which the isotope study names as IVPP V 13240; whether bone or cast is not stated.',
  },
  'ichthyosaurus-doniford': {
    paper: 'lomax2017',
    figure: 'Fig. 7A',
    crop: 'sea-returns/ichthyosaurus-doniford.webp',
    licence: 'CC BY 4.0',
    shows:
      'The tiny embryo in NLMH 106234, a row of vertebrae with ribs, among the mother’s bones, an arrow pointing to it.',
  },
  stenopterygius: { paper: 'lindgren2018', figure: 'Fig. 1' },
  'plesiosaur-mh7': {
    paper: 'marx2025',
    figure: 'Fig. 1A',
    crop: 'sea-returns/plesiosaur-mh7.webp',
    licence: 'CC BY 4.0',
    shows: 'The plesiosaur MH 7 seen from below, with its tail and four flippers.',
  },
  metriorhynchid: { paper: 'spindler2021', figure: 'Fig. 4' },
  dallasaurus: { paper: 'bellPolcyn2005', figure: 'Fig. 6' },
  platecarpus: {
    commons: 'Soft tissue structures in Platecarpus.png',
    shows: 'Close-ups of soft tissue in the head and neck of LACM 128319 (Fig. 3 of its paper).',
  },
  parahesperornis: {
    commons: 'Parahesperornis alexi.jpg',
    shows:
      'An 1898 plate of the holotype KUVP 2287, its foot’s tarsal region with impressions of scutes.',
  },
  elasmosaurus: {
    paper: 'sachs2013',
    figure: 'Fig. 3A',
    crop: 'sea-returns/elasmosaurus.webp',
    licence: 'CC BY 4.0',
    shows:
      'Vertebrae from the shoulder region of the Elasmosaurus type ANSP 10081, seen from the side.',
  },
  polycotylus: {
    commons: 'Polycotylus with fetus LACM.jpg',
    shows:
      'LACM 129639, the mother with her fetus, mounted at the Natural History Museum of Los Angeles County; whether bone or cast is not stated.',
  },
  leviathanochelys: {
    commons: 'Leviathanochelys.png',
    shows: 'The holotype MCD9884, the back of its shell and its pelvis (Fig. 2 of its paper).',
  },
  archelon: {
    commons: 'Archelon ischyros (YPM VP 003000) 3.jpg',
    shows:
      'The holotype YPM VP 3000 at the Yale Peabody Museum, a mount its museum’s record lists as a cast, without the skull.',
  },
  prognathodon: { paper: 'lindgren2013', figure: 'Fig. 1a' },
  kumimanu: {
    paper: 'mayr2017',
    figure: 'Fig. 1a',
    crop: 'sea-returns/kumimanu.webp',
    licence: 'CC BY 4.0',
    shows: 'The holotype NMNZ S.45877, its bones in a partly prepared concretion.',
  },
  pakicetus: { paper: 'thewissen2009', figure: 'Fig. 11' },
  ambulocetus: { paper: 'thewissen2009', figure: 'Fig. 15' },
  pezosiren: {
    paper: 'perezRamos2026',
    figure: 'Fig. 7',
    crop: 'sea-returns/pezosiren.webp',
    licence: 'CC BY 4.0',
    shows:
      'Grey 3D models of the three scanned sacra of Pezosiren, from above, below and the side: renders, not photographs.',
  },
  rodhocetus: {
    commons: 'Rodhocetus (fossil whale) (Middle Eocene; Pakistan) 5 (31498488174).jpg',
    shows:
      'Casts of a Rodhocetus’s pelvis, hind limb and backbone at the Field Museum; which specimen they copy is not stated.',
  },
  maiacetus: {
    commons: 'Adult female and fetal Maiacetus.jpg',
    shows:
      'The holotype mother GSP-UM 3475a and her foetus in their field jackets, the bones shaded red and blue (Fig. 2 of its paper).',
  },
  indohyus: { paper: 'thewissen2009', figure: 'Fig. 6' },
  kutchicetus: { paper: 'bajpaiThewissen2000', figure: 'Fig. 1' },
  peregocetus: { paper: 'lambert2019', figure: 'Fig. 1' },
  aegicetus: {
    commons: 'Aegicetus - Gingerich et al. 2019.png',
    shows: 'Teeth of the holotype CGM 60584 (Fig. 6 of its paper).',
  },
  basilosaurus: {
    paper: 'voss2019',
    figure: 'Fig. 3',
    crop: 'sea-returns/basilosaurus.webp',
    licence: 'CC BY 4.0',
    shows:
      'A field photomosaic of the Basilosaurus skeleton WH 10001, its bones scattered and labelled.',
  },
  dorudon: {
    commons: 'Dorudon atrox Fossil Skeleton in Egypt.jpg',
    shows:
      'A Dorudon atrox skeleton in the ground at Wadi Al Hitan; which specimen it is, the file does not say.',
  },
  mystacodon: { paper: 'deMuizon2019', figure: 'Fig. 1' },
  llanocetus: { paper: 'fordyceMarx2018', figure: 'Fig. 1' },
  fucaia: {
    paper: 'marx2015',
    figure: 'Fig. 2a',
    crop: 'sea-returns/fucaia.webp',
    licence: 'CC BY 4.0',
    shows: 'The cranium of Fucaia buelli, UWBM 84024, photographed from above.',
  },
  olympicetus: {
    commons: 'Olympicetus thalassodon skull (1).png',
    shows:
      'The holotype skull LACM 158720 from above, photographed, beside the same photograph labelled.',
  },
  puijila: {
    commons: 'Puijila darwini (fossil).jpg',
    shows:
      'A mounted Puijila skeleton at the Canadian Museum of Nature, with a whole skull, which NUFV 405 lacks: a cast or reconstruction.',
  },
  enaliarctos: { paper: 'berta1991', figure: 'Fig. 3' },
  desmostylus: {
    commons: 'Fossils at the Geological Museum, Tsukuba 9.jpg',
    shows:
      'A mounted Desmostylus at the Geological Museum, Tsukuba, which holds GSJ F07743; it looks like a replica or restored mount, and its specimen is not given.',
  },
  thalassocnus: {
    commons: 'Thalassocnus skull.jpg',
    shows:
      'A Thalassocnus skull at the Karlsruhe museum, which holds the sampled T. carolomartini SMNK3814; which specimen, and whether bone or cast, is not given.',
  },
};
