/**
 * The picture each feathered find's card shows (#1686), chosen by hand, by the find's id: a
 * Wikimedia Commons file of its specimen where one is free to show, else a panel of its own
 * open (CC BY) paper's figure, else a link to the figure in its paper. Where a picture is of
 * another specimen, what it shows says which.
 */

import type { StoryFigures } from '../findFigures';
import type { FeatherId } from './finds';

export const FEATHER_FIGURES: StoryFigures<FeatherId> = {
  eoconfuciusornis: {
    commons: 'Eoconfuciusornis STM7-144.jpg',
    shows:
      'The fossil STM 7-144 on its slab, beside microscope images of the dark melanosomes in its wing coverts and crown feathers.',
  },
  sinosauropteryx: {
    commons: 'Sinosauropteryx plumage fossils.jpg',
    shows:
      'Two other specimens of Sinosauropteryx, NIGP 127586 and 127587, their dark plumage along the back and banded tail.',
  },
  changyuraptor: { paper: 'han2014', figure: 'Fig. 2' },
  confuciusornis: {
    commons:
      'Confuciusornis sanctus (Vogel des heiligen Konfuzius) im Senckenberg-Naturmuseum 01.jpg',
    shows:
      'A Confuciusornis sanctus fossil at the Senckenberg Natural History Museum, Frankfurt, its wings and long tail feathers dark on the slab.',
  },
  beipiaosaurus: {
    commons: 'Beipiaosaurus holotype fossil.png',
    shows:
      'The holotype, IVPP V 11559: the parts of its skeleton, from the paper’s supplementary figure.',
  },
  zhenyuanlong: {
    commons: 'Zhenyuanlong feathers.jpg',
    shows: 'The holotype, JPM-0008, on its slab, with feathers along its short arms and long tail.',
  },
  jianianhualong: {
    commons: 'Jianianhualong tengi holotype fossil.jpg',
    shows: 'The holotype, DLXH 1218, the whole skeleton on its slab with its feathers.',
  },
  psittacosaurus: {
    commons: 'Psittacosaurus SMF R 4970.jpg',
    shows:
      'The specimen SMF R 4970 under cross-polarised light, beside a drawing of it, from the colour study’s figure.',
  },
  microraptor: {
    commons: 'Microraptor gui holotype.png',
    shows:
      'Another specimen, the holotype of Microraptor gui (IVPP V 13352), its feathers a halo round the skeleton.',
  },
  jeholornis: {
    commons: 'Jeholornis prima Holotype IVPP.jpg',
    shows:
      'Another specimen, the holotype of Jeholornis prima (IVPP V13274), on display in Beijing.',
  },
  koonwarra: {
    collection: 'mvKoonwarraSpecimen',
    institution: 'Museums Victoria',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
    crop: 'feathers/koonwarra-p250624.jpg',
    creator: 'Martin Kundrat',
    licence: 'CC BY 4.0',
    original: 'https://collections.museumsvictoria.com.au/content/media/4/1295604-large.jpg',
    shows:
      'Isolated fossil feather P 250624 from Koonwarra, its dark shaft and branching barbs preserved against the pale rock matrix.',
  },
  tupandactylus: {
    paper: 'cincotta2022',
    figure: 'Fig. 1a',
    crop: 'feathers/tupandactylus.webp',
    licence: 'CC BY 4.0',
    shows: 'The crest of MCT.R.1884 on its slab, the soft tissue fanning out from the skull.',
  },
  'amber-wings': {
    paper: 'xing2016',
    figure: 'Fig. 2a',
    crop: 'feathers/amber-wings.webp',
    licence: 'CC BY 4.0',
    shows:
      'One of the wings, DIP-V-15100, in amber: its claws and feathers, the barbs and rachises clear.',
  },
  citipati: {
    commons: 'Citipati IGM 100 979 (2).jpg',
    shows: 'Citipati IGM 100/979 on its nest of eggs, its arms spread over them.',
  },
  nomingia: {
    commons: 'Nomingia.jpg',
    shows: 'Vertebrae of the holotype, GIN 100/119, from its description.',
  },
  kulindadromeus: {
    commons: 'Kulindadromeus elements.jpg',
    shows:
      'A museum display in Japan: pieces of Kulindadromeus fossils set round a drawing of its skeleton.',
  },
  'anurognathid-mutoudeng': { paper: 'yang2019', figure: 'Fig. 2' },
  'anurognathid-daohugou': { paper: 'yang2019', figure: 'Fig. 1' },
  caihong: {
    commons: 'Caihong feathers.jpg',
    shows:
      'The feathers of the holotype, PMoL-B00175: those on its neck, chest and limbs, close up.',
  },
  anchiornis: {
    commons: 'Anchiornis feathers.jpg',
    shows: 'Another specimen, BMNHC PH828, its feathered arms and legs dark on the slab.',
  },
  eosinopteryx: { paper: 'godefroit2013a', figure: 'Fig. 1' },
  aurornis: { paper: 'godefroit2013b', figure: 'Fig. 1' },
  xiaotingia: {
    commons: 'Xiaotingia fossil.jpg',
    shows:
      'The fossil, STM 27-2, on display, its skeleton in broken slabs with dark feathers round it.',
  },
  epidexipteryx: {
    commons: 'Epidexipteryx hui Holotype IVPP.jpg',
    shows: 'The holotype, IVPP V15471, on display in Beijing, with its four long tail feathers.',
  },
  sciurumimus: {
    commons: 'Sciurumimus albersdoerfi 38.jpg',
    shows: 'The fossil, BMMS BK 11, at the Bürgermeister-Müller-Museum in Solnhofen.',
  },
  'archaeopteryx-feather': {
    commons: 'Archaeopteryx isolated feather MB.Av.100 Kaye et al 2019 SciRep 9-1182 fig 1.png',
    shows: 'The isolated feather, MB.Av.100, as it looks today, beside its first drawing.',
  },
  'archaeopteryx-berlin': { none: 'Its card has its own photograph and 3D cast (specimen.ts).' },
  'mcgraths-flat': {
    paper: 'mccurry2022',
    figure: 'Fig. 4A',
    crop: 'feathers/mcgraths-flat.webp',
    licence: 'CC BY 4.0',
    shows:
      'Australian Museum feather AM F.145096, a pale feather impression in reddish iron-rich rock from McGraths Flat; the white scale bar represents 1 mm.',
  },
  shuvuuia: { none: 'Its paper is closed and Commons has only drawings and reconstructions.' },
};
