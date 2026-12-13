/**
 * The picture each card of the dinosaurs shows (#1767), chosen by hand, by the find's id: a panel
 * of the find's own specimen cropped from its own open paper (CC BY, CC BY-NC); else a Wikimedia
 * Commons photograph of the card's own specimen, said as such where its page does not settle what
 * it shows; else a link to the figure in its closed paper, its number checked against the caption;
 * else none, with why. Drawings, life restorations and casts are not used as the specimen, nor the
 * files the second check and the rulings ruled out: the Buriolestes photographs, whose public-domain
 * mark is not a waiver; the casts of Teleocrater, Asilisaurus, Eoraptor, Eodromaeus, Herrerasaurus,
 * Pisanosaurus and Lessemsaurus; the Smithsonian Asilisaurus, unconfirmed; the Patagotitan femur at
 * Trelew, unnamed; the "Auca Mahuevo" egg, from the Allen Formation; and the Sue mount's skull, a
 * replica; and the Field Museum's archival photograph of a "femur and humerus", whose own caption
 * calls the femur Apatosaurus's. Dreadnoughtus's paper is CC BY-NC-SA, a licence crops are not made under here, so its
 * Commons photograph is used.
 */

import type { StoryFigures } from '../findFigures';
import type { DinosaurId } from './finds';

export const DINOSAUR_FIGURES: StoryFigures<DinosaurId> = {
  'prorotodactylus-tracks': { paper: 'brusatte2011', figure: 'Fig. 2' },
  teleocrater: { paper: 'nesbitt2017', figure: 'Fig. 2' },
  asilisaurus: { paper: 'nesbitt2020Asilisaurus', figure: 'Fig. 3' },
  nyasasaurus: { paper: 'nesbitt2013', figure: 'Fig. 1' },
  'carnian-pluvial-tracks': {
    none: 'Its paper has no photograph of a footprint, only charts and maps, and no Commons photograph of these tracksites was found.',
  },
  gnathovorax: {
    paper: 'pacheco2019',
    figure: 'Fig. 2A',
    crop: 'dinosaurs/gnathovorax.webp',
    licence: 'CC BY 4.0',
    shows:
      'The skull of the holotype, CAPPA/UFSM 0009, photographed in right lateral view, with the paper’s labels for its bones.',
  },
  saturnalia: {
    paper: 'bronzati2017',
    figure: 'Fig. 1B',
    crop: 'dinosaurs/saturnalia.webp',
    licence: 'CC BY 4.0',
    shows:
      'A CT rendering, not a photograph: the cranial bones of MCP 3845-PV as they lie in the rock, the braincase highlighted.',
  },
  'silesaurus-coprolite': {
    paper: 'qvarnstrom2021',
    figure: 'Fig. 1A',
    crop: 'dinosaurs/silesaurus-coprolite.webp',
    licence: 'CC BY 4.0',
    shows:
      'A render from synchrotron scans, not a photograph: the coprolite seen through, its beetle remains in colour.',
  },
  'ischigualasto-fauna': {
    none: 'A record of a whole formation, not of one specimen: its papers’ figures are a section, biozones and pie charts.',
  },
  eoraptor: {
    none: 'No free photograph of the holotype, PVSJ 512, was found: the Commons photographs show casts on mounts, and the papers read draw its skull rather than photograph it.',
  },
  herrerasaurus: {
    none: 'No photograph of the holotype, PVL 2566, was found: the Commons photographs show replicas and casts, and the papers read have no figure of it.',
  },
  eodromaeus: {
    none: 'Its paper’s figure is drawn from casts and pencil drawings, not photographs of the bones, and Commons has only casts.',
  },
  buriolestes: { paper: 'cabreira2016', figure: 'Fig. 1' },
  pisanosaurus: { paper: 'agnolinRozadilla2018', figure: 'Fig. 1' },
  'plateosaurus-trossingen': {
    commons: 'Plateosaurus Skelett 1.jpg',
    shows:
      'A nearly complete skeleton from Trossingen, real bone, mounted in Tübingen under von Huene’s direction; its page numbers it GPIT/RE/7288, which could not be matched with the papers’ numbers.',
  },
  'lessemsaurus-ingentia': {
    commons: 'Ingentia prima Holotype PVSJ 1086.jpg',
    shows:
      'The holotype of Ingentia, PVSJ 1086: its cervical vertebrae in lateral view, the left side.',
  },
  'coelophysis-ghost-ranch': {
    commons: 'Coelophysis neotype skull.jpg',
    shows:
      'A close-up of the skull of the neotype, AMNH FR 7224, one of the two skeletons once read as cannibals, at the American Museum of Natural History.',
  },
  heterodontosaurus: {
    paper: 'sereno2012',
    figure: 'Fig. 64A',
    crop: 'dinosaurs/heterodontosaurus.webp',
    licence: 'CC BY 3.0',
    shows: 'The sternal plates and left forelimb of the adult skeleton SAM-PK-K1332, photographed.',
  },
  lesothosaurus: {
    paper: 'porro2015Lesothosaurus',
    figure: 'Fig. 1A',
    crop: 'dinosaurs/lesothosaurus.webp',
    licence: 'CC BY 4.0',
    shows: 'The syntype skull NHMUK PV RU B23 in left lateral view.',
  },
  'dilophosaurus-kayenta': {
    paper: 'marshRowe2020',
    figure: 'Fig. 3.1',
    crop: 'dinosaurs/dilophosaurus-kayenta.webp',
    licence: 'CC BY 4.0',
    shows: 'The articulated right side of the holotype’s skull, UCMP 37302, with a 5 cm scale.',
  },
  'courtedoux-sauropod-trackways': {
    paper: 'sciscio2022',
    figure: 'Fig. 1C',
    crop: 'dinosaurs/courtedoux-sauropod-trackways.webp',
    licence: 'CC BY 4.0',
    shows:
      'A section of trackway 1055-S4 on its bedding surface at Courtedoux-Tchâfouè, its prints labelled, a 20 cm scale.',
  },
  'brachiosaurus-altithorax': {
    commons: 'Brachiosaurus Field Museum Archive dorsal.jpg',
    shows:
      'A dorsal vertebra of the holotype, FMNH P 25107, its sixth before the sacrum, an archival photograph of 1905 at the Field Columbian Museum.',
  },
  psittacosaurus: {
    commons: 'Psittacosaurus SMF R 4970.jpg',
    shows:
      'The specimen SMF R 4970 under cross-polarised light, beside a drawing of it, from the colour study’s figure.',
  },
  borealopelta: {
    paper: 'brown2020',
    figure: 'Fig. 1a',
    crop: 'dinosaurs/borealopelta.webp',
    licence: 'CC BY 4.0',
    shows:
      'The holotype, TMP 2011.033.0001, photographed from above with its armour in place, a 1 m scale bar.',
  },
  patagotitan: { paper: 'carballido2017', figure: 'Fig. 2' },
  'spinosaurus-kem-kem': { paper: 'ibrahim2020', figure: 'Fig. 2' },
  'auca-mahuevo': { paper: 'garcia2015', figure: 'Fig. 3' },
  'maiasaura-nestlings': {
    paper: 'prietoMarquezGuenther2018',
    figure: 'Fig. 2A',
    crop: 'dinosaurs/maiasaura-nestlings.webp',
    licence: 'CC BY 4.0',
    shows:
      'A right maxilla of one of the perinatal Maiasaura of YPM-PU 22400 in lateral view, with the paper’s labels and a 10 mm scale.',
  },
  dreadnoughtus: {
    commons: 'Kenneth J. Lacovara and Dreadnoughtus.jpg',
    shows:
      'Kenneth Lacovara with the fibula and humerus of Dreadnoughtus, real bones, photographed in 2012, before the animal was named.',
  },
  'triceratops-hell-creek': {
    commons: 'Triceratops MOR 1120.jpg',
    shows:
      'A Triceratops skull on display, labelled MOR 1120, one of the paper’s specimens; its page does not say whether it is the original or a cast.',
  },
  'tyrannosaurus-hell-creek-juveniles': {
    paper: 'woodward2020',
    figure: 'Fig. 1A',
    crop: 'dinosaurs/tyrannosaurus-hell-creek-juveniles.webp',
    licence: 'CC BY-NC 4.0',
    shows:
      'A thin section of the femur of BMRP 2002.4.1 under plane- and cross-polarized light: its bone tissue, magnified, not the whole bone.',
  },
  'carnotaurus-skin': {
    paper: 'delcourt2018',
    figure: 'Fig. 3E',
    crop: 'dinosaurs/carnotaurus-skin.webp',
    licence: 'CC BY 4.0',
    shows: 'The skin impression from the tail of the holotype, MACN-CH 894, with a scale.',
  },
  'edmontosaurus-dakota-mummy': {
    paper: 'drumheller2022',
    figure: 'Fig. 5B',
    crop: 'dinosaurs/edmontosaurus-dakota-mummy.webp',
    licence: 'CC BY 4.0',
    shows:
      'The right forearm of NDGS 2000 with its skin, the boxes marking the paper’s close-ups of its bite marks.',
  },
  'hell-creek-last-horn': { paper: 'lyson2011', figure: 'Fig. 1' },
  'tanis-spring': {
    paper: 'during2022',
    figure: 'Fig. 2a–e',
    crop: 'dinosaurs/tanis-spring.webp',
    licence: 'CC BY 4.0',
    shows:
      'Thin sections of bone from five of the Tanis fishes, their growth lines marked by red arrows.',
  },
  'tanis-event-deposit': {
    paper: 'depalma2019',
    figure: 'Fig. 7A',
    crop: 'dinosaurs/tanis-event-deposit.webp',
    licence: 'CC BY 4.0',
    shows:
      'A plaster field jacket with a partly prepared freshwater fish, a sturgeon or paddlefish, beside a nacreous ammonite shell, inset.',
  },
};
