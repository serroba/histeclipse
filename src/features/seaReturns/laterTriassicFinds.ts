/**
 * Back to the water's Middle and Late Triassic finds (#1753): a giant ichthyosaur, the mothers of
 * Luoping and Panzhou, Atopodentatus and the Shonisaurus of Nevada. The second part of
 * `SEA_FINDS`, kept in a file of its own for length: see `finds.ts`. Pure.
 */

import type { SeaFind } from './finds';
import { ANISIAN, pbdb } from './places';

export const LATER_TRIASSIC_FINDS = [
  {
    id: 'cymbospondylus',
    name: 'Cymbospondylus youngorum',
    animal: 'Cymbospondylus youngorum, an early giant ichthyosaur',
    stage: 'sea',
    row: 'ichthyosaurs',
    sea: {
      text: 'Its authors place it among “tail-propelled pelagic tetrapods” (p. 1), its fauna “a pelagic ecosystem and food web” (p. 8). Of its limbs, only the right humerus is prepared (p. 2).',
      sources: ['sander2021'],
    },
    when: {
      text: 'Middle Triassic: “the middle Anisian Taylori Zone” (p. 2), “a geologic age of 246 Ma” (p. 9). 246 Ma here.',
      sources: ['sander2021'],
    },
    what: {
      text: 'The holotype: “LACM DI 157871 is largely articulated and complete from the anterior of the trunk region to the skull, preserved ventral side up … At present, the skull …, the right humerus …, parts of the shoulder girdle …, and some vertebrae are prepared”, from “the Anisian age Fossil Hill Member of the Favret Formation at Favret Canyon, Augusta Mountains, Pershing County, Nevada” (p. 2).',
      sources: ['sander2021'],
    },
    size: {
      text: '“At a total length of 1890 mm …, the skull of LACM DI 15787 [sic] is one of the largest complete ichthyosaur skulls known” (p. 2); “At 453 mm, the humerus … translating into a total length of 17.65 m”, with a 95% prediction interval from 12.48 m to 24.96 m, and a mass of 44,699 kg (p. 3).',
      sources: ['sander2021'],
    },
    argued: {
      text: 'How fast ichthyosaurs grew big: “a rapid size increase in ichthyosaurs from Cartorhynchus (55-mm skull length) in the Olenekian at 248.5 Ma ago to C. youngorum sp. nov. (1890-mm skull length) a mere 2.5 Ma later” (p. 4). Its length rests on one humerus, and its interval is wide.',
      sources: ['sander2021'],
    },
    where: {
      text: 'Its paper keeps the exact place with the museum, “Exact coordinates are on file at the repository” (p. 2); its point is the Paleobiology Database’s for Favret Canyon, based on a nearby landmark.',
      sources: ['sander2021', 'pbdb'],
    },
  },
  {
    id: 'dinocephalosaurus',
    name: 'Dinocephalosaurus with an embryo',
    animal: 'Dinocephalosaurus, a long-necked archosauromorph reptile',
    stage: 'born-at-sea',
    row: 'dinocephalosaurs',
    sea: {
      text: '“The anatomy of Dinocephalosaurus demonstrates that it was a fully marine reptile”, with “the large paddle-like limbs and extremely elongated neck, both of which make it unlikely that Dinocephalosaurus could function comfortably on land or easily build terrestrial nests”; and “the embryo is completely enclosed within the body of the maternal specimen” (p. 5).',
      sources: ['liu2017'],
    },
    when: {
      text: '“Conodont analysis dates the biota to the Pelsonian substage of the Anisian in the Middle Triassic, corresponding to an age of ~244–245 million years ago (Ma)” (p. 3). 244.5 Ma here.',
      sources: ['liu2017'],
    },
    what: {
      text: 'LPV 30280, “collected in 2008 from Bed 74 of the Dawazi section … in Luoping County, Yunnan Province”, which “had already been weathered into three blocks in the field” (p. 3). “The embryo preserved in specimen LPV 30280 contains several pieces of mostly articulated cervical vertebrae associated with cervical ribs, part of the forelimbs and pieces of other unidentifiable elements” (p. 3).',
      sources: ['liu2017'],
    },
    size: {
      text: '“The humerus of the embryo is 15 mm long”; “by extrapolation the embryo is 12% of the body size of its mother” (p. 5).',
      sources: ['liu2017'],
    },
    argued: {
      text: 'Embryo or meal: “the neck-forward position of the embryonic skeleton suggests that the included skeleton was not ingested prey, but was an embryo”, where a swallowed fish lies the other way (p. 5); no eggshell is seen, but “the taphonomic absence of a calcified shell cannot be excluded” (p. 5). It “pushes back evidence of reproductive biology in the clade by roughly 50 million years” (p. 1).',
      sources: ['liu2017'],
    },
    where: pbdb('for Bed 74 of the Dawazi section, Luoping'),
  },
  {
    id: 'mixosaurus',
    name: 'Mixosaurus with eleven fetuses',
    animal: 'Mixosaurus panxianensis, a small Middle Triassic ichthyosaur',
    stage: 'born-at-sea',
    row: 'ichthyosaurs',
    sea: {
      text: '“an exceptionally preserved gravid specimen of the Middle Triassic ichthyosaur Mixosaurus from southwestern China, containing at least eleven fetuses” (p. 1); “fetuses 1 to 5 and even 6 seem to have remained almost fully within the uterus” (p. 12).',
      sources: ['gu2026'],
    },
    when: {
      text: `Middle Triassic, from “the Guanling Formation of the early Middle Triassic (Anisian)” (p. 3). ${ANISIAN}`,
      sources: ['gu2026', 'ics'],
    },
    what: {
      text: 'ZMNH M8769, “a nearly complete skeleton (only the tail tip lost) preserved in dorsal view”, “a well-preserved adult ichthyosaur alongside eleven ichthyosaurian fetuses and some clusters of vertebral elements” (p. 3).',
      sources: ['gu2026'],
    },
    size: {
      text: '“total body length of 112.2 cm and the skull length of 21.6 cm” (p. 3).',
      sources: ['gu2026'],
    },
    argued: {
      text: 'How its young lay: “both head- (fetuses 1 and 2) and tail-first (fetuses 3 to 6) presentations”, so “neither a strict tail-first or head-first orientation was maintained” (p. 12). Its litter is among “the largest litter sizes ever recorded in a Triassic ichthyosaur” (p. 1): other Triassic mothers “were previously reported to carry no more than three fetuses”, though a Stenopterygius “with eleven fetuses” is reported too (p. 13).',
      sources: ['gu2026'],
    },
    where: {
      text: 'The paper names Panzhou County, Guizhou (p. 3), and gives no coordinates. Its point is the Paleobiology Database’s for Xinmin in the same county and formation, set at the county seat: not this specimen’s site.',
      sources: ['gu2026', 'pbdb'],
    },
  },
  {
    id: 'atopodentatus',
    name: 'Atopodentatus, the hammerhead grazer',
    animal: 'Atopodentatus unicus, an aberrant sauropterygian',
    stage: 'unknown',
    row: 'sauropterygians',
    sea: {
      text: 'Not known: the paper gives it “a moderately elongate neck, and large and robust forelimbs” (p. 1), and says how it fed, but nothing of flippers or of time spent on land.',
      sources: ['liChun2016'],
    },
    when: {
      text: `Middle Triassic: “two new specimens of Atopodentatus from the Guanling Formation (Member II, Anisian) of Luoping County, Yunnan Province” (p. 1). ${ANISIAN}`,
      sources: ['liChun2016', 'ics'],
    },
    what: {
      text: 'IVPP V20291, its skull “exposed in dorsal view”, and IVPP V20292, “the only one that displays the skull in ventral view”: “The skull displays a pronounced hammerhead shape that was hitherto unknown” (p. 1).',
      sources: ['liChun2016'],
    },
    size: {
      text: 'Its “skull length is approximately 18% of trunk length” (p. 1); no body length is given.',
      sources: ['liChun2016'],
    },
    argued: {
      text: 'How it fed. First described as “a putative sauropterygian filter feeder with a downturned rostrum, supposedly used to stir up invertebrates in soft sediment in a flamingo-like manner”, it is read here otherwise: “the chisel-shaped teeth were used to scrape algae off the substrate, and the plant matter … was filtered”, “the oldest record of herbivory within marine reptiles” (p. 1).',
      sources: ['liChun2016'],
    },
    unread: {
      text: 'Its first description, in Naturwissenschaften in 2014, could not be read here.',
      sources: ['liChun2016'],
    },
    where: pbdb(
      'for the upper vertebrate horizon at Dawazi, Luoping, which holds Atopodentatus; not tied to these two specimens',
    ),
  },
  {
    id: 'shonisaurus',
    name: 'Shonisaurus of West Union Canyon',
    animal: 'Shonisaurus popularis, a giant Late Triassic ichthyosaur',
    stage: 'born-at-sea',
    row: 'ichthyosaurs',
    sea: {
      text: 'Its authors “identified three discrete occurrences representing embryonic or neonatal individuals. One specimen (NSMLV VM-2014-057-FS-001) consists of a mass of small bones from the pelvic region of the type Shonisaurus specimen” (MS ll. 165–167), small centra “found in situ within the type specimen” (ll. 174–175): “the size distribution of the WUC Shonisaurus assemblage is markedly bimodal, with large individuals and embryos/neonates” (ll. 178–180). Embryonic or newborn, the paper leaves open.',
      sources: ['kelley2022'],
    },
    when: {
      text: 'Late Triassic: “the latest Carnian stage of the Late Triassic (237–227 Ma)” (MS ll. 42–43); most of the fossils “are from the latest Carnian Klamathites macrolobatus zone, including Quarry 5 and the bonebed at Quarry 2” (ll. 76–77). 228.9 Ma here, the middle of the Carnian’s last third on the ICS chart.',
      sources: ['kelley2022', 'ics'],
    },
    what: {
      text: '“dozens of associated skeletons and fragmentary specimens”, Quarry 2 “a high concentration of articulated skeletons left in situ on a single bedding plane” (MS ll. 60–63), “112 vertebrate specimens from 50 distinct localities” (ll. 72–73), in “The Luning Formation at Berlin-Ichthyosaur State Park (BISP) in West Union Canyon (WUC), central Nevada” (ll. 58–60).',
      sources: ['kelley2022'],
    },
    size: {
      text: '“total estimated body lengths of WUC Shonisaurus ranging from 11-16 m, consistent with earlier estimates” (MS ll. 158–160); “Large individuals are disproportionately abundant” (ll. 37–38).',
      sources: ['kelley2022'],
    },
    argued: {
      text: 'Why so many lie together: “Hypotheses ranging from stranding to mass mortality have been proposed for the skeletal concentration at Quarry 2, but none of them are well-supported by geologic or taphonomic evidence” (MS ll. 64–66); its authors propose “a scenario tied to reproductive aggregation and/or seasonal migration” (l. 207), “sexually mature, in some cases gravid, individuals aggregating together” (l. 208). The idea of a giant cephalopod’s midden, the “Kraken”, was put forward only in a 2011 conference abstract, not in a paper; see below the figure.',
      sources: ['kelley2022'],
    },
    where: {
      text: 'The paper keeps the coordinates with the museum, “GPS coordinates of all localities on file with UMNH” (MS l. 73); its point is the Paleobiology Database’s for West Union Canyon.',
      sources: ['kelley2022', 'pbdb'],
    },
  },
] as const satisfies readonly SeaFind[];
