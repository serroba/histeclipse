/**
 * Back to the water's other mammals and the penguins (#1753): the first sea cow, the seals' line,
 * a desmostylian, a sloth that went to sea, and a giant early penguin. The last part of
 * `SEA_FINDS`, kept in a file of its own for length: see `finds.ts`. Pure.
 */

import type { SeaFind } from './finds';
import { pbdb } from './places';

export const OTHER_FINDS = [
  {
    id: 'kumimanu',
    name: 'Kumimanu, a giant early penguin',
    animal: 'Kumimanu biceae, a Paleocene penguin',
    stage: 'shore',
    inferred: true,
    row: 'penguins',
    sea: {
      text: 'Inferred: its paper says nothing of where it bred, and its wing is incomplete, the humerus lacking “most of the caput humeri and the distal end” (p. 4). To its authors, “gigantism in penguins arose shortly after these birds became flightless divers” (p. 1).',
      sources: ['mayr2017'],
    },
    when: {
      text: 'Late Paleocene: “Moeraki Formation, late Paleocene (late Teurian, local stratigraphic level NZP522, which has an absolute age of 55.5.-59.5 million years [sic]” (p. 3). 57.5 Ma here, the middle of that span.',
      sources: ['mayr2017'],
    },
    what: {
      text: 'The holotype NMNZ S.45877, a “partial skeleton of a single individual including cranial end of left scapula, incomplete right coracoid, cranialmost portion of sternum, partial left humerus, incomplete proximal end of left ulna, right femur, right tibiotarsus lacking proximal end, partial synsacrum, three vertebrae, and various bone fragments”, from “Hampden Beach, Otago, New Zealand” (p. 3).',
      sources: ['mayr2017'],
    },
    size: {
      text: 'From “a femur length of 161 mm, we calculate a weight of 101 kg and a body length of 1.77 m for K. biceae” (p. 6).',
      sources: ['mayr2017'],
    },
    argued: {
      text: 'Giants once or many times: “it was therefore considered more likely that extremely large size evolved only once” (p. 3), but “a giant size must have evolved independently several times in penguin evolution” (p. 6). It is not the oldest penguin: “Waimanu manneringi and W. tuatahi, are the oldest and phylogenetically most basal Sphenisciformes reported so far” (p. 2), left out here because their paper could not be read.',
      sources: ['mayr2017'],
    },
    where: pbdb('for Hampden Beach, in the Moeraki Formation'),
  },
  {
    id: 'pezosiren',
    name: 'Pezosiren, the sea cow with four legs',
    animal: 'Pezosiren portelli, a stem sirenian (a prorastomid), on the sea cows’ line',
    stage: 'both',
    row: 'sea-cows',
    sea: {
      text: 'Argued: legs, and swimming with them, as its describer had it, shown beside the other view. It “exhibits fully-developed limbs capable of terrestrial locomotion, a sacrum composed of several vertebrae with a well-developed sacroiliac joint capable of bearing body weight on land”, and “although its aquatic adaptations suggest it likely spent most of its time in the water …, it probably locomoted in water using spinal extension combined with pelvic paddling” (p. 3, reporting its first description). The 2026 study reads it instead as “a predominantly terrestrial quadruped capable of moving through shallow water by substrate-walking rather than active swimming” (p. 27).',
      sources: ['perezRamos2026'],
    },
    when: {
      text: '“dating to the late Early or early Middle Eocene” (p. 2); the paper gives no age in millions of years. 48 Ma here, near the boundary of the Early and Middle Eocene; the Paleobiology Database files the site in the Lutetian, 48.07–41.03 Ma.',
      sources: ['perezRamos2026', 'pbdb'],
    },
    what: {
      text: '“The holotype of P. portelli consists of a pair of incomplete mandibles (USNM 511925), and the referred material includes: a sacrum (associated with 7 thoracic, 4 lumbar, and 1 caudal vertebrae), USNM 517463 … left and right innominate bones, USNM 517464 … a left femur …, USNM 517465 … a left tibia, USNM 517466 … and an intermediate phalanx” (p. 3), from “the fossil site of Seven Rivers (St. James, western Jamaica) from the Chapelton Formation” (p. 2). The new study repaired “at least 12 different individuals” and analysed “only the 10 individuals that unambiguously belong to P. portelli” (p. 20).',
      sources: ['perezRamos2026'],
    },
    argued: {
      text: 'Its marks of the water are “the retracted nasal opening, the absence of paranasal air sinuses, and the presence of heavily built, pachyosteosclerotic ribs that likely functioned as hydrostatic ballast” (p. 26); yet “Pezosiren remained a primarily terrestrial quadruped with shallow-water capabilities, whereas Protosiren marks the advent of a locomotor regime based on axial-driven swimming” (p. 27). More than one species may be at the site, “with the formal description of a new species currently underway” (p. 20).',
      sources: ['perezRamos2026'],
    },
    unread: {
      text: 'Its describing paper, [Domning (2001)](doi:10.1038/35098072), could not be read here; a 2026 study, with Domning among its authors, stands in.',
      sources: ['perezRamos2026'],
    },
    where: pbdb('for Seven Rivers, in the Chapelton Formation'),
  },
  {
    id: 'puijila',
    name: 'Puijila, the walking seal of a lake',
    animal: 'Puijila darwini, a stem pinniped, found in a lake’s beds, not the sea’s',
    stage: 'both',
    row: 'pinnipeds',
    sea: {
      text: '“Puijila darwini displays an osteological morphology suggestive of a semi-aquatic existence” ([Paterson 2017](paterson2017), p. 7); “Superficially, the postcranial skeleton of Puijila is most similar to that of the extant river otters” (p. 106). It lived by a lake: it was found in “lacustrine deposits in the High Arctic” ([Paterson et al. 2020](paterson2020), p. 3). It is kept here as a step on the seals’ way back to the sea.',
      sources: ['paterson2017', 'paterson2020'],
    },
    when: {
      text: 'The Haughton crater is “dated at 23.4±1 million years ago”, though another date has been proposed (p. 17); Puijila is “known from the Early Miocene” (p. 6). 23.4 Ma here.',
      sources: ['paterson2017'],
    },
    what: {
      text: 'NUFV 405: “Puijila darwini is represented by a single individual – an adult male” (p. 6), with “left and right humerii, radii, ulnae, carpals, metacarpals, fore phalanges, femora, tibiae, fibulae, tarsals, metatarsals, and hind phalanges” (p. 16), though “Most of the dorsal portion of the skull is not preserved” (p. 19). Like otters and minks, it had “features related to swimming and aquatic feeding, including webbed digits” (p. 169).',
      sources: ['paterson2017'],
    },
    argued: {
      text: 'Ancestor, or a later cousin: it “is geologically younger than other marine stem pinnipeds … and is thus not likely a direct ancestor of modern pinnipeds” ([Kelley & Pyenson 2015](kelleyPyenson2015), p. aaa3716-1); still, “Puijila and Potamotherium may confidently be identified as stem pinnipeds” ([Paterson et al. 2020](paterson2020), p. 7). How it swam is unsettled: the thesis’s abstract “identifies it as a forelimb-dominated swimmer”, while “the present analyses disagree on the precise locomotory specialization likely employed by Puijila” ([Paterson 2017](paterson2017), p. 110).',
      sources: ['kelleyPyenson2015', 'paterson2020', 'paterson2017'],
    },
    unread: {
      text: 'Its describing paper, [Rybczynski et al. (2009)](doi:10.1038/nature07985), could not be read here; a 2017 thesis that describes the holotype again stands in.',
      sources: ['paterson2017'],
    },
    where: {
      text: '“The holotype was collected from the Haughton Crater, on Devon Island, in the Canadian territory of Nunavut (75°22′ N, 89° 40′ W)” (p. 17).',
      sources: ['paterson2017'],
    },
  },
  {
    id: 'enaliarctos',
    name: 'Enaliarctos, an early seal with flippers',
    animal: 'Enaliarctos emlongi, a pinnipedimorph, on the seals’ line',
    stage: 'shore',
    inferred: true,
    row: 'pinnipeds',
    sea: {
      text: 'Inferred: it was “the fully-flippered Enaliarctos” ([Paterson et al. 2020](paterson2020), p. 3), but no paper read says it hauled out or bred ashore. It is placed with living seals and sea lions, “lineages with limited locomotion on land but still can be seen onshore regularly” ([Farina et al. 2023](farina2023), p. 2).',
      sources: ['paterson2020', 'farina2023'],
    },
    when: {
      text: 'From “the late Oligocene to early Miocene Nye Mudstone” ([Berta 1991](berta1991), abstract), “approximately 25-18 Ma” (p. 3); the Paleobiology Database files the site in the Burdigalian, 20.45–15.98 Ma. 21.5 Ma here, the middle of the paper’s range.',
      sources: ['berta1991', 'pbdb'],
    },
    what: {
      text: 'The holotype USNM 250345, “a nearly complete cranium and jaws. Probably from the same individual, there is a left femur and right patella, tibia, and fibula” (p. 5); the leg bones “compare very favorably with USNM 374272, a nearly complete skeleton of E. mealsi” (p. 11).',
      sources: ['berta1991'],
    },
    argued: {
      text: 'Which beds it came from: by its finder’s notes the Astoria Formation, though “it may in fact be from the Nye Mudstone” ([Berta 1991](berta1991), p. 5). How it swam: reconstructed as “a forelimb-dominated swimmer”, as “a hindlimb-dominated swimmer”, and as “a combination swimmer” ([Paterson 2017](paterson2017), p. 8).',
      sources: ['berta1991', 'paterson2017'],
    },
    where: {
      text: 'South of Big Creek, Lincoln County, Oregon, at “44°39\'17"N, 124°04\'42"W” ([Berta 1991](berta1991), p. 5).',
      sources: ['berta1991'],
    },
  },
  {
    id: 'desmostylus',
    name: 'Desmostylus of Utanobori',
    animal: 'Desmostylus hesperus, a desmostylian',
    stage: 'both',
    inferred: true,
    row: 'desmostylians',
    sea: {
      text: 'Inferred from bone structure, and argued. “Our study suggests that all desmostylians had achieved an essentially, if not exclusively, aquatic lifestyle … Desmostylus as a more active swimmer” (p. 1). Others, as the paper reports them, “regarded desmostylians as slow, heavy, quadrupedal terrestrial or semi-aquatic animals like polar bears” (p. 17). It kept its legs, so it is not given a stage with flippers.',
      sources: ['hayashi2013'],
    },
    when: {
      text: 'The paper gives no age for the Utanobori beds; desmostylians are “known from the Lower Oligocene to the Upper Miocene marine strata of the northern Pacific Rim” (p. 1). 12.7 Ma here, the middle of the Serravallian, 13.82–11.63 Ma, as the Paleobiology Database gives it for the site.',
      sources: ['hayashi2013', 'pbdb'],
    },
    what: {
      text: 'GSJ F07743, one of “two nearly complete skeletons of Desmostylus hesperus (UHR 18466 and GSJ F07743)”, among “the best-preserved desmostylid fossils in the world”, “discovered in the Tachikaraushinai Formation, Kamitokushibetsu, Utanobori, Esashi, Hokkaido”; most of the bones sampled came “from an incomplete skeleton (GSJ F07745 …)” and from those two (p. 2).',
      sources: ['hayashi2013'],
    },
    size: {
      text: '“The middle-sized Desmostylus (EBL = 271 cm …)” (p. 2): an estimated body length for the genus, from an earlier paper, not for this skeleton.',
      sources: ['hayashi2013'],
    },
    argued: {
      text: 'Desmostylians “are, with cetaceans, the second mammal group showing a shift from bone mass increase to a spongy inner organization of bones” (p. 1); the result “contradicts a previous study, which, based on morphological data, suggested that Desmostylus was a forelimb-dominated swimmer” (p. 16). Where they sit on the tree is unsure: “The phylogenetic position of Desmotylia [sic] is uncertain” ([Pérez-Ramos et al. 2026](perezRamos2026), p. 2).',
      sources: ['hayashi2013', 'perezRamos2026'],
    },
    unread: {
      text: 'The first descriptions of the Utanobori skeletons could not be read here; a later study of their bones stands in.',
      sources: ['hayashi2013'],
    },
    where: pbdb('for the Utanobori site'),
  },
  {
    id: 'thalassocnus',
    name: 'Thalassocnus, the sloth that went to sea',
    animal:
      'Thalassocnus, a sloth of the Peruvian coast: T. natans, T. littoralis and T. carolomartini',
    stage: 'both',
    inferred: true,
    row: 'aquatic-sloth',
    sea: {
      text: 'Inferred from bone structure, as the papers on its limbs could not be read: “The postcranial bone structure of this genus revealed the acquisition of an increasingly pronounced BMI from the earliest to the latest of its species, suggesting a progressive adoption of aquatic habits” (p. 2), BMI being bone mass increase; sirenians and aquatic sloths “are/were likely shallow divers, as shown for the latter by their strong osteosclerosis and pachyostosis” (p. 6).',
      sources: ['amson2018'],
    },
    when: {
      text: '“T. natans (7 Ma, n = 1), T. littoralis (6 Ma, n = 3) and T. carolomartini (5 Ma, n = 2)” (p. 2). 7 Ma here, for the earliest.',
      sources: ['amson2018'],
    },
    what: {
      text: '“All sampled specimens of Thalassocnus are from the Pisco Formation, Peru” (p. 2). The skull changed: “In both later species …, the frontal sinus is partly filled with compact bone”, the skull roof’s compactness “reaching an average of 96% for T. carolomartini”; “at the regions of the bregma and at the middle of the frontal, skull thickness approaches 15 mm in the latest species of Thalassocnus, which is over five times thicker than that of the elephant-sized terrestrial sloth Megatherium at the same locations” (p. 3).',
      sources: ['amson2018'],
    },
    argued: {
      text: 'T. natans is “supposedly less aquatic” (p. 5), and its likeness to sea cows partial: “their convergence is incomplete” (p. 6).',
      sources: ['amson2018'],
    },
    unread: {
      text: 'The papers on its limbs, [Amson et al. (2015)](doi:10.1007/s10914-014-9268-3) among them, and its first description, could not be read here; this card rests on its skulls and the structure of its bones.',
      sources: ['amson2018'],
    },
    where: pbdb('for Sud Sacaco, in the Pisco Formation'),
  },
] as const satisfies readonly SeaFind[];
