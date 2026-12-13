/**
 * The four-limbed animals' fishes (#1728): the fishes on the four-limbed line, from Tungsenia to
 * the elpistostegalians, and Rhizodus, a lobe-finned line that carried on after limbs appeared.
 * The first part of `TETRAPOD_FINDS`, kept in a file of its own for length: see `finds.ts`. Pure.
 */

import type { TetrapodFind } from './finds';
import { PBDB } from './places';

export const FISH_FINDS = [
  {
    id: 'tungsenia',
    name: 'Tungsenia, the oldest of the line',
    animal: 'Tungsenia paradoxa, a stem tetrapod',
    stage: 'lobe-fin',
    row: 'tetrapodomorphs',
    limbs: {
      text: 'No fin is preserved: its skull and jaws only. Its authors call it “a new finned stem-tetrapod” (p. 2) from its place on the tree, not from fin bones; its lobe fin is inferred.',
      sources: ['lu2012'],
    },
    when: {
      text: 'Early Devonian: “Posongchong Formation (Pragian, Early Devonian)” (p. 2), “~409 million years ago” (p. 1). 409 Ma here, the paper’s figure.',
      sources: ['lu2012'],
    },
    what: {
      text: '“Holotype. IVPP V10687, a parietal shield”, with skulls, lower jaws and a cheek bone referred to it (p. 2), from a yellow sandstone near the dam of the Qingmen Reservoir, Zhaotong, Yunnan. “The new taxon is ~10 million years older than Kenichthys, and shifts the beginning of stem-tetrapods back to the Pragian” (p. 2).',
      sources: ['lu2012'],
    },
    size: { text: '“A small cosmine-covered stem-tetrapod” (p. 2).', sources: ['lu2012'] },
    where: PBDB,
  },
  {
    id: 'tinirau',
    name: 'Tinirau, a fish of the sea',
    animal: 'Tinirau clackae, a stem tetrapod',
    stage: 'lobe-fin',
    row: 'tetrapodomorphs',
    limbs: {
      text: 'Its pectoral fin is “generally similar to the ‘osteolepiform’ condition”: the ulna “articulates with an ulnare and intermedium”, and “the ulnare retains a postaxial process and only articulates with two additional distal radials” (p. 6). Its hind fin is nearer later animals’: “the lack of a prominent postaxial process in the fibula of Tinirau is more similar to the condition observed in crownward taxa” (p. 8).',
      sources: ['swartz2012'],
    },
    when: {
      text: 'Middle Devonian: “Middle Devonian, upper Givetian stage” (p. 4), by its conodonts “the late Givetian stage” (p. 1). The paper gives no age in millions of years: 383.3 Ma here, the middle of the Givetian’s last third on the ICS chart.',
      sources: ['swartz2012', 'ics'],
    },
    what: {
      text: 'Six specimens from one locality, Red Hill I in Nevada’s Simpson Park Mountains, all with skulls; “Paired appendages are only preserved in UCMP 118605” (p. 6), the holotype. It lived in the sea: the rocks “were deposited in a marine environment” (p. 1).',
      sources: ['swartz2012'],
    },
    argued: {
      text: 'Its place: “Tinirau emerges as the sister to Platycephalichthys and elpistostegalians, one step crownward of tristichopterids” (p. 6), but “I avoid calling this animal an elpistostegalian, and let future studies confirm or refute the phylogenetic hypothesis presented here” (p. 4). It doubts the Zachełmie tracks too: “the phylogenetic distribution of potential sarcopterygian trackmakers does bring into question whether digited tetrapodomorphs even produced the Zachełmie trackways” (p. 7).',
      sources: ['swartz2012'],
    },
    where: PBDB,
  },
  {
    id: 'panderichthys',
    name: 'Panderichthys of Lode',
    animal: 'Panderichthys rhombolepis, an elpistostegalian fish',
    stage: 'wrist-fin',
    row: 'elpistostegalians',
    limbs: {
      text: '“The fin endoskeleton is complete and is composed of the humerus, radius, ulna, ulnare, bipartite intermedium and four small distal radials arranged in a transverse terminal array”, and “The entire fin is covered by scales and lepidotrichia”, fin rays; its distal radials “can be interpreted as digit homologues”. Yet the fin “is oriented anteroposteriorly in line with the body axis”, as a fish’s is ([Boisvert et al. 2008](boisvert2008)).',
      sources: ['boisvert2008'],
    },
    when: {
      text: 'The papers differ: “late Middle Devonian period (385 million years ago…)” ([Boisvert et al. 2008](boisvert2008)), or “Middle to Late Devonian age (late Givetian and early Frasnian stages)” ([Daeschler et al. 2006](daeschler2006), p. 757). 385 Ma here, the first paper’s figure.',
      sources: ['boisvert2008', 'daeschler2006'],
    },
    what: {
      text: 'A near-complete specimen, GIT434-1, from Lode, Latvia: “the dorsal part of the skull and left side of the body have suffered substantial damage from a mechanical excavator”, but it holds “the only known pelvis and pelvic fin skeleton of Panderichthys”; its right pectoral fin, “concealed under the body”, was read by CT scan ([Boisvert et al. 2008](boisvert2008)).',
      sources: ['boisvert2008'],
    },
    argued: {
      text: 'Its fin is more limb-like than that of Tiktaalik, above it on the tree: “it is surprising to discover that its pectoral fin skeleton is more limb-like than that of its supposedly more derived relative”, and the authors leave open “whether this character distribution implies that Tiktaalik is autapomorphic, that Panderichthys and tetrapods are convergent, or that Panderichthys is closer to tetrapods than Tiktaalik”. Its scan showed the “plate-like ‘ulnare’ of previous reconstructions” to be “an artefact” ([Boisvert et al. 2008](boisvert2008)): [Coates et al. (2002)](coates2002) had drawn “A large plate-like ulnare” (p. 393).',
      sources: ['boisvert2008', 'coates2002'],
    },
    where: {
      text: 'Its place is the Lode quarry, at the geotag of a photograph of the site on Wikimedia Commons; the Paleobiology Database’s point for Lode lies some 68 km to the north.',
      sources: ['lodeSitePhoto', 'pbdb'],
    },
  },
  {
    id: 'qikiqtania',
    name: 'Qikiqtania, back to open water',
    animal: 'Qikiqtania wakei, an elpistostegalian fish',
    stage: 'wrist-fin',
    row: 'elpistostegalians',
    limbs: {
      text: 'Its left pectoral fin keeps “the humerus, ulna, radius, intermedium, third mesomere, third radial, fin web and associated scales”, and “Roughly 30 lepidotrichia are preserved” (p. 566); in the CT scans “Dotted lines indicate the boundary between ulna and ulnare” (p. 565), and the fin, “lacking a postaxial process on the ulnare”, “is clearly elpistostegalian” (p. 567).',
      sources: ['stewart2022'],
    },
    when: {
      text: 'Late Devonian: “Fram Formation (Upper Devonian, early Frasnian Stage)” (p. 564), lower in the same rocks as Tiktaalik: “NUFV 137 is older than T. roseae” (p. 563). The paper gives no age in millions of years: 380.6 Ma here, the middle of the Frasnian’s first third on the ICS chart.',
      sources: ['stewart2022', 'ics'],
    },
    what: {
      text: 'One specimen, NUFV 137, “the only specimen found at the site” (p. 563), site NV0401 on southern Ellesmere Island, Nunavut: “lower jaws, partial left upper jaw and palate in articulation, gulars, ceratohyals, an articulated left pectoral fin and articulated scales” (p. 564).',
      sources: ['stewart2022'],
    },
    size: {
      text: '“estimated to be a standard length of 75 cm”, “smaller than other described elpistostegalians” (p. 567).',
      sources: ['stewart2022'],
    },
    argued: {
      text: 'Its fin “shows specializations for swimming that are unlike those known from other sarcopterygians”: “a secondary return to open water, near the origin of limbed vertebrates” (p. 563). Which of it, Tiktaalik and Elpistostege is nearest the four-limbed animals is unresolved: parsimony “shows an unresolved polytomy, whereas Bayesian analysis finds weak support for a sister relationship between Q. wakei and T. roseae with E. watsoni positioned more crownward” (p. 567).',
      sources: ['stewart2022'],
    },
  },
  {
    id: 'tiktaalik',
    name: 'Tiktaalik',
    animal: 'Tiktaalik roseae, an elpistostegalian fish',
    stage: 'wrist-fin',
    row: 'elpistostegalians',
    limbs: {
      text: 'Its fin has an ulnare (“uln, ulnare”, Fig. 2, p. 758) and “a functional wrist joint” (p. 757), yet keeps “lepidotrichia in the pectoral and pelvic fins” (p. 760): fin rays, which “do not extend significantly beyond the distal terminus of the endoskeleton” ([Stewart et al. 2020](stewart2020), p. 1614).',
      sources: ['daeschler2006', 'stewart2020'],
    },
    when: {
      text: 'Late Devonian: “Late Devonian, early Frasnian stage” (p. 759). The paper gives no age in millions of years: 380.6 Ma here, the middle of the Frasnian’s first third on the ICS chart.',
      sources: ['daeschler2006', 'ics'],
    },
    what: {
      text: 'The holotype NUFV 108, “skull and postcrania”, among NUFV 108–135 from one site near Bird Fiord, southern Ellesmere Island, Nunavut; “Three specimens (NUFV 108–110) preserve skulls, pectoral girdles and fins in articulation” (p. 759). They lived by “meandering stream systems” (p. 758). Its pelvis “is represented by five specimens, each preserved uncrushed” ([Shubin et al. 2014](shubin2014), Results).',
      sources: ['daeschler2006', 'shubin2014'],
    },
    size: {
      text: '“at least 20 individuals that are estimated to range from 1.25 to 2.75 m in length” ([Stewart et al. 2020](stewart2020), p. 1612).',
      sources: ['stewart2020'],
    },
    argued: {
      text: 'How far it left the water: it could “exploit shallow water and even subaerial habitats” ([Daeschler et al. 2006](daeschler2006), p. 762), or it was “an animal interacting with the substrate in an aquatic context” ([Stewart et al. 2020](stewart2020), p. 1618). Its pelvis, “1/12th of estimated body length in Tiktaalik versus 1/20th in Eusthenopteron”, tells against the fishes nearest the tetrapods being “‘front wheel drive animals’” ([Shubin et al. 2014](shubin2014), Introduction, Discussion).',
      sources: ['daeschler2006', 'stewart2020', 'shubin2014'],
    },
  },
  {
    id: 'eusthenopteron',
    name: 'Eusthenopteron of Miguasha',
    animal: 'Eusthenopteron foordi, a tristichopterid fish',
    stage: 'lobe-fin',
    row: 'lobe-fins',
    limbs: {
      text: 'A lobe fin: its “endoskeleton includes slightly fewer segments proximodistally (4)” than the fins of lungfishes, porolepiforms and coelacanths ([Coates et al. 2002](coates2002), p. 393), with rays beyond. Its fins were used “primarily for swimming […] and perhaps, also to prop the animal up while resting on benthic substrate” ([Stewart et al. 2020](stewart2020), p. 1612).',
      sources: ['coates2002', 'stewart2020'],
    },
    when: {
      text: 'Late Devonian: the Escuminac Formation “is considered to be middle Frasnian in age, or 385 to 374 Ma” (p. 151). 379.5 Ma here, the middle of that range.',
      sources: ['cloutier2013'],
    },
    what: {
      text: 'One of Miguasha’s commonest fossils, “known from thousands of specimens” (p. 153), on the Gaspé Peninsula, Québec. [Stewart et al. (2020)](stewart2020) scanned two: a pair of pectoral fins, CMNH 8153, and CMNH 10926, “an entire fish” with “the skull, trunk, and pectoral fins” (p. 1613).',
      sources: ['cloutier2013', 'stewart2020'],
    },
    size: {
      text: 'CMNH 10926 is 18.8 cm long; CMNH 8153 is estimated at 76.9 cm, “near to the upper range of described specimens” ([Stewart et al. 2020](stewart2020), p. 1616).',
      sources: ['stewart2020'],
    },
    argued: {
      text: 'Long the fish ancestor: in 1892 E. D. Cope saw that its fin anatomy was “similar to that of the limbs of stegocephalians”, and it “for nearly one hundred years was considered transitional between fishes and the first tetrapods” ([Cloutier 2013](cloutier2013), pp. 150, 154). Against that, the new tree of [Swartz (2012)](swartz2012) “helps to displace Eusthenopteron as our iconic surrogate piscine ‘ancestor’”: it nests “well within tristichopterids and not immediately along the tetrapod stem” (p. 8).',
      sources: ['cloutier2013', 'swartz2012'],
    },
    unread: {
      text: 'Its first descriptions, of 1881 and 1970, could not be read here: this card rests on a review of the site and a CT study of two of its fishes.',
      sources: ['cloutier2013', 'stewart2020'],
    },
    where: PBDB,
  },
  {
    id: 'rhizodus',
    name: 'Rhizodus, a giant that lived on',
    animal:
      'Rhizodus hibberti, a rhizodont: a lobe-finned line that carried on after limbs appeared',
    stage: 'lobe-fin',
    row: 'lobe-fins',
    limbs: {
      text: 'A lobe fin with a great web of rays: “The basal segments of the lepidotrichia are very long and overlap the whole endoskeleton distal to the femur” (p. 12008). In its pelvic fin, “three parallel radials, each robust with a distinct morphology, articulate with the femur” (p. 12005). The pectoral fin, known from other specimens, not this one, “shows the general tetrapod pattern of a humerus articulating with a radius and ulna, with the ulna articulating distally with an ulnare and intermedium” (p. 12008).',
      sources: ['jeffery2018'],
    },
    when: {
      text: 'Early Carboniferous, after the first limbed animals: “the Asbian Wardie Shales (Viséan, Early Carboniferous, 339.4–336 Mya)” (p. 12005). 337.7 Ma here, the middle of that range.',
      sources: ['jeffery2018'],
    },
    what: {
      text: 'MCZ 11916, “a near-complete skeleton” in an oil shale nodule from Wardie Beach, Edinburgh, its pelvic fins “articulated and … preserved in natural association with the spine” (p. 12005). Its pelvic fin “is unique and unexpected”, and “may offer a glimpse of an early stage of zeugopod evolution, before the bifurcating process seen in living tetrapods became canalized” (p. 12009).',
      sources: ['jeffery2018'],
    },
    size: {
      text: '“Rhizodus is the largest known sarcopterygian fish”; this one “was a medium-sized individual, ~3.5 m long” (p. 12005).',
      sources: ['jeffery2018'],
    },
  },
] as const satisfies readonly TetrapodFind[];
