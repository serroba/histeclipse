/**
 * The picture each card of Flight, four times shows (#1763), chosen by hand, by the find's id: a
 * Wikimedia Commons file of the find's own specimen, said as such where it is a cast, another
 * specimen, or one whose page does not say which; else a panel of the find's own specimen cropped
 * from its own open paper; else a link to the figure in its paper. Drawings and reconstructions
 * are not used, nor the files the second check and the rulings ruled out: the Toulouse
 * "Meganeura", which is Arctotypus; the Darwinopterus egg, a cast with a wrong caption; the Ixalerpeton
 * models; the Royal Ontario Museum "Icaronycteris", of unknown identity; the Berlin Archaeopteryx,
 * another specimen. Where Commons tags an open paper's figure with another licence (Srokalarva,
 * Icaronycteris gunnelli), the panel is cropped from the paper instead, credited to it and its
 * licence. Alcione's paper was republished with corrected figures, and the copy fetched could not
 * be told from the first, so its figure is linked, not cropped.
 */

import type { StoryFigures } from '../findFigures';
import type { FlightId } from './finds';

export const FLIGHT_FIGURES: StoryFigures<FlightId> = {
  'rhyniognatha-hirsti': {
    commons: 'Rhyniognatha hirsti BMNH IN. 38234.png',
    shows:
      'The specimen’s jaws under the microscope, a photomicrograph credited to the Natural History Museum, London, as cropped in a 2016 preprint.',
  },
  'delitzschala-bitterfeldensis': {
    commons: 'Delitzschala bitterfeldensis BGR X 9216.png',
    shows:
      'The specimen’s right wings and the end of its abdomen, photographed by C. Brauckmann, numbered BGR X 9216 by the 2016 preprint it is cropped from, not by a paper read here.',
  },
  'haidilaozhen-cuiae': {
    paper: 'yangRenBethoux2023',
    figure: 'Fig. 2b',
    crop: 'flight/haidilaozhen-cuiae.webp',
    licence: 'CC BY 4.0',
    shows:
      'The holotype wing CNU-NX1-466 photographed under polarized light, the boxes marking the paper’s close-ups.',
  },
  'srokalarva-berthei': {
    paper: 'haug2015',
    figure: 'Fig. 2a',
    crop: 'flight/srokalarva-berthei.webp',
    licence: 'CC BY 4.0',
    shows:
      'The head of the larva MCP-322 in unpolarized reflected light, a 1 mm scale bar beside it.',
  },
  'mischoptera-douglassi-larva': {
    paper: 'prokop2019',
    figure: 'Fig. 2b',
    crop: 'flight/mischoptera-douglassi-larva.webp',
    licence: 'CC BY 4.0',
    shows:
      'The nymph HTP 1232 from above, the arrows at its supposed tracheal gills, a 5 mm scale bar below.',
  },
  'katosaxoniapteron-brauneri': {
    paper: 'prokop2023',
    figure: 'Fig. 1a',
    crop: 'flight/katosaxoniapteron-brauneri.webp',
    licence: 'CC BY 4.0',
    shows:
      'The holotype Pal1242, a late-instar moulted skin, its curved wing pads at the top, a 5 mm scale bar.',
  },
  'meganeura-monyi': {
    commons: 'Meganeura monyi MNHN R51142 2.jpg',
    shows:
      'The type specimen MNHN R51142 at the Paris museum, its wings on the slab; Commons calls it the lectotype, its paper the holotype.',
  },
  'meganeurites-gracilipes': {
    commons: 'Meganeurites gracilipes fossil.webp',
    shows:
      'The holotype MNHN R53005, its head, thorax, legs and wings on the slab, from its paper’s figure.',
  },
  'coleopsis-archaica': {
    commons: 'Coleopsis fossil.jpg',
    shows:
      'The holotype ZfB 3315, part and counterpart, the tip of a hind wing beyond the right elytron.',
  },
  'lagerpetids-pterosaur-kin': { paper: 'ezcurra2020', figure: 'Fig. 1' },
  'seazzadactylus-venieri': {
    commons: 'Seazzadactylus venieri.jpg',
    shows: 'The holotype MFSN 21545, its scattered bones on the slab, from its paper’s figure.',
  },
  'jeholopterus-wing-membrane': {
    commons: 'Jeholopterus fossil.jpg',
    shows:
      'The holotype IVPP V12705, its wings spread on the slab, from a 2011 paper’s figure; that paper’s journal states a CC BY licence, Commons a share-alike one.',
  },
  'anurognathid-pycnofibres': { paper: 'yang2019', figure: 'Fig. 2' },
  'darwinopterus-modularis': {
    commons: 'Darwinopterus.jpg',
    shows:
      'A Darwinopterus modularis skeleton of unstated number and museum: not said to be the holotype, nor the specimen with eggs.',
  },
  'yi-qi': {
    paper: 'dececchi2020',
    figure: 'Fig. 4A',
    crop: 'flight/yi-qi.webp',
    licence: 'CC BY 4.0',
    shows:
      'The left forearm and wrist of STM 31-2 in a processed white-light photograph, the rod of bone and the membrane patches beside the fingers, a 2 cm scale bar.',
  },
  ambopteryx: {
    commons: 'Ambopteryx longibrachium holotype.jpg',
    shows:
      'The holotype on temporary display at the Shanghai Natural History Museum; whether the original or a replica, its page does not say.',
  },
  'archaeopteryx-flight': {
    commons: 'Archaeopteryx - Eichstätt Exemplar.jpg',
    shows:
      'The fifth specimen, the Eichstätt one, the original at the Jura Museum: one of the three whose bones the paper scanned.',
  },
  'rhamphorhynchus-dark-wing': {
    commons: 'Rhamphorhynchus YPM.jpg',
    shows:
      'Another Rhamphorhynchus, the Marsh specimen YPM VP 1778 at Yale, the other wing fossil of 1882, whose wing base is not preserved: not the Dark Wing.',
  },
  'crayssac-landing-trackway': { paper: 'mazin2009', figure: 'Fig. 1' },
  'hamipterus-eggs-embryos': {
    commons: 'Hamipterus tianshanensis egg.jpg',
    shows:
      'One Hamipterus egg at the Paleozoological Museum of China, its number unstated, and whether it is one of the paper’s eggs not said.',
  },
  'confuciusornis-flight': {
    paper: 'falk2016',
    figure: 'Fig. 1A',
    crop: 'flight/confuciusornis-flight.webp',
    licence: 'CC BY 4.0',
    shows:
      'IVPP V13156 photographed whole, its broad wings and two long tail feathers, a scale card beside it.',
  },
  microraptor: {
    commons: 'Microraptor gui (BMNHC-Ph000881).jpg',
    shows:
      'BMNHC PH881, the specimen the aerodynamic model drew on, on temporary display at the Shanghai Natural History Museum.',
  },
  'prosphex-anthophilos': {
    commons: 'Prosphex anthophilos holotype.jpg',
    shows: 'The holotype in its piece of Kachin amber, under the microscope.',
  },
  'quetzalcoatlus-giants-launch': {
    commons:
      'Cast of Quetzalcoatlus northropi humerus 01 - Pterosaurs Flight in the Age of Dinosaurs.jpg',
    shows:
      'A cast, not the fossil: the holotype’s humerus, as shown in a museum exhibition on pterosaurs.',
  },
  'alcione-elainus': { paper: 'longrich2018', figure: 'Fig. 6' },
  'onychonycteris-finneyi': {
    commons: 'Onychonycteris finneyi Fossil Butte National Monument.jpg',
    shows:
      'An Onychonycteris on show at Fossil Butte National Monument; its page does not say which specimen, nor whether it is the original or a cast.',
  },
  'icaronycteris-gunnelli': {
    paper: 'rietbergen2023',
    figure: 'Fig 1A',
    crop: 'flight/icaronycteris-gunnelli.webp',
    licence: 'CC0 1.0',
    shows:
      'The holotype AMNH FM.145747A from above, its long finger bones folded, a 1 cm scale bar.',
  },
  'icaronycteris-index': {
    commons: 'WDC - Icaronycteris index.jpg',
    shows:
      'Another Icaronycteris index, two slabs at the Wyoming Dinosaur Center, their number unstated: not the holotype.',
  },
  'vielasia-sigei': {
    paper: 'hand2023',
    figure: 'Fig. 1A–C',
    crop: 'flight/vielasia-sigei.webp',
    licence: 'CC BY-NC 4.0',
    shows:
      'The holotype skull UM-VIE-250 from below, above and the side: CT renders, not photographs, a 5 mm scale bar.',
  },
  palaeochiropteryx: {
    commons: 'Altfledermaus (Palaeochiropteryx tupaiodon) 01.jpg',
    shows:
      'A Palaeochiropteryx tupaiodon from Messel, HLMD-Be 202, at the Hessian State Museum, Darmstadt.',
  },
};
