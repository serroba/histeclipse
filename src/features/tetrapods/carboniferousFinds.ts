/**
 * The four-limbed animals' Carboniferous finds (#1728): Romer's gap filled, at Blue Beach and in
 * the Tweed basin, the Scottish finds after it, and Hylonomus, an early egg-layer, where the story
 * ends. The last part of `TETRAPOD_FINDS`, kept in a file of its own for length: see `finds.ts`.
 * Pure.
 */

import type { TetrapodFind } from './finds';
import { BURNMOUTH, CM_ZONE, PBDB } from './places';

export const CARBONIFEROUS_FINDS = [
  {
    id: 'blue-beach',
    name: 'Blue Beach, at the start of Romer’s gap',
    animal:
      'Several tetrapods, from isolated bones: a whatcheeriid, an embolomere-like animal, and forms like Devonian ones',
    stage: 'digits-unknown',
    row: 'carboniferous-stem',
    limbs: {
      text: 'Limb bones, but no digits counted: humeri, femora, tibiae, pelves and girdles, “almost always disarticulated” ([Anderson et al. 2015](anderson2015), pp. 1, 5); “Humerus Type 1 is nearly identical to that described for Pederpes” (p. 20). The site’s footprints are another matter: “many horizons yield subaerially produced pentadactyl and tetradactyl tetrapod trackways” ([Smithson et al. 2012](smithson2012), Blue Beach, Nova Scotia), but their own papers could not be read here.',
      sources: ['anderson2015', 'smithson2012'],
    },
    when: {
      text: 'Early Carboniferous, Tournaisian; the papers differ on where in it: from the “late Tn2” to the “early Tn3” palynomorph stage ([Anderson et al. 2015](anderson2015), p. 5), “late Tournaisian” ([Smithson et al. 2012](smithson2012), Results), “early-mid to mid-Tournaisian” ([Lennie et al. 2021](lennie2021), p. 3). 352.8 Ma here, the middle of the Tournaisian on the ICS chart.',
      sources: ['anderson2015', 'smithson2012', 'lennie2021', 'ics'],
    },
    what: {
      text: 'Bones from “Blue Beach exposed in the Tournaisian deposits at Horton Bluff lying along the Avon River near Hantsport, Nova Scotia” (p. 1); “Many of the tetrapod fossils were collected around Lighthouse Point” (p. 5). Of the femora measured, from 37.65 to 76 mm long (Table 2). The fauna spans the end-Devonian extinction: “Specimens consistent with ichthyostegids, acanthostegids, and Tulerpeton represent the Devonian forms” (p. 24).',
      sources: ['anderson2015'],
    },
    argued: {
      text: 'Whether they walked. Some were “at least occasionally terrestrial from the footprint data” ([Anderson et al. 2015](anderson2015), p. 23), the tracks’ “clarity and depth indicate that the animals could walk unsupported by water” ([Smithson et al. 2012](smithson2012)). Against: “The Blue Beach femora overlap with other aquatic femora, but not those of semi-aquatic or terrestrial taxa” (p. 9), and “early tetrapods retained an aquatic lifestyle despite varied limb morphologies, prior to their emergence onto land” ([Lennie et al. 2021](lennie2021), p. 1).',
      sources: ['anderson2015', 'smithson2012', 'lennie2021'],
    },
    where: PBDB,
  },
  {
    id: 'burnmouth-foot',
    name: 'The Burnmouth five-toed foot',
    animal: 'A tetrapod with no name, known from one foot',
    stage: 'five-digits',
    row: 'unplaced',
    limbs: {
      text: 'Five digits: “a small (10 mm across the metapodial series) pentadactylous autopod (identity as manus or pes cannot yet be determined)” (Burnmouth). “We have established that pentadactyly arose about 20 million years earlier than previously documented” (Discussion).',
      sources: ['smithson2012'],
    },
    when: {
      text: 'Early Carboniferous: from “a horizon a few meters above one that has been dated as CM palynozone” (Burnmouth), the zone “dated as 348 to 347.6 Ma” (Results). 347.8 Ma here, the middle of that.',
      sources: ['smithson2012'],
    },
    what: {
      text: 'One foot or hand, UMZC 2011.8, from “the coastal section at Burnmouth north of Berwick on Tweed” (Results), its bones “most similar to those of the Viséan forms Silvanerpeton, Eldeceeon, and Balanerpeton” (Burnmouth).',
      sources: ['smithson2012'],
    },
    size: { text: '“10 mm across the metapodial series” (Burnmouth).', sources: ['smithson2012'] },
    argued: {
      text: '“Its morphology strongly suggests that its owner was a terrestrial tetrapod” (Burnmouth), but its authors put it on no branch: “the Burnmouth foot is placed outside the tree” (Fig. 6).',
      sources: ['smithson2012'],
    },
    where: BURNMOUTH,
  },
  {
    id: 'ossirarus',
    name: 'Ossirarus',
    animal: 'Ossirarus kierani, a stem tetrapod',
    stage: 'digits-unknown',
    row: 'carboniferous-stem',
    limbs: {
      text: 'Forelimbs without their hands: “parts of the pectoral girdle and forelimbs” (p. 333); “Each humerus is c. 17 mm long” (p. 343), the radius “approximately 60% the length of the left humerus” (p. 344).',
      sources: ['smithson2024'],
    },
    when: {
      text: `“CM palynozone, mid-Tournaisian, Mississippian”, 340.5 m above the base of the Ballagan Formation (p. 335). ${CM_ZONE}`,
      sources: ['smithson2024', 'smithson2012'],
    },
    what: {
      text: 'The holotype UMZC 2016.3, from the Ross cliffs at Burnmouth: “the disarticulated bones of the posterior half of the skull, the anterior portion of the axial skeleton, and parts of the pectoral girdle and forelimbs” (p. 333). It lies “on the uneven surface of a palaeosol … that had developed on a flood plain”, which “may be evidence that the skeleton was exposed on a dry surface prior to burial” (p. 348).',
      sources: ['smithson2024'],
    },
    size: {
      text: '“We estimate that the skull was 54 mm long” (p. 335); its first description estimated 50 mm ([Clack et al. 2016](clack2016), MS p. 7).',
      sources: ['smithson2024', 'clack2016'],
    },
    argued: {
      text: 'Its place, “provisional” (p. 335): “on the tetrapod stem, crownward of some – but not all – Devonian taxa” (p. 333); “In both the equal-weights and the re-weighted analyses, Ossirarus forms the sister taxon of Ossinodus” (pp. 347–348). In the Bayesian analysis of its first description it “appears as a stem amniote” ([Clack et al. 2016](clack2016), MS p. 11).',
      sources: ['smithson2024', 'clack2016'],
    },
    where: BURNMOUTH,
  },
  {
    id: 'aytonerpeton',
    name: 'Aytonerpeton',
    animal: 'Aytonerpeton microps, its branch argued',
    stage: 'digits-unknown',
    row: 'carboniferous-stem',
    limbs: {
      text: 'A hind limb with metapodials and phalanges, but no count of digits: “In its gracile limb, metapodial bones and phalanges it resembles Colosteus rather than Greererpeton” (MS p. 10).',
      sources: ['clack2016'],
    },
    when: {
      text: `“Mid Tournaisian”, 340.6 m above the base of the Ballagan Formation at Burnmouth (MS p. 9). ${CM_ZONE}`,
      sources: ['clack2016', 'smithson2012'],
    },
    what: {
      text: 'The holotype UMZC 2015.55.8, “Partial skull and scattered postcrania visible only in micro-CT scan”, named for “Ayton, the parish in the Scottish Borders from which the specimen came” (MS p. 9). “The single iliac process is shared with other colosteids, but also with temnospondyls, and is the earliest known occurrence of this feature” (MS p. 10).',
      sources: ['clack2016'],
    },
    size: { text: '“Reconstructed skull length about 50 mm” (MS p. 9).', sources: ['clack2016'] },
    argued: {
      text: 'Its branch. In its first description, a stem amphibian: “Except in the analysis with K=10, Koilops and Aytonerpeton emerge as stem amphibians” (MS p. 11). Later papers put it among the stem tetrapods: “Acherontiscus is consistently retrieved as the sister taxon to the recently described Tournaisian tetrapod Aytonerpeton” ([Clack et al. 2019a](clack2019), p. 4), and “the (Aytonerpeton + Acherontiscus) clade forms the sister group to adelospondyls … In turn, this broader clade is the sister group to colosteids” ([Smithson et al. 2024](smithson2024), p. 348).',
      sources: ['clack2016', 'clack2019', 'smithson2024'],
    },
    where: BURNMOUTH,
  },
  {
    id: 'diploradus',
    name: 'Diploradus',
    animal: 'Diploradus austiumensis, a stem tetrapod',
    stage: 'not-preserved',
    row: 'carboniferous-stem',
    limbs: {
      text: 'None preserved: “Small disrupted skull with lower jaw, palate and skull roofing bones” (MS p. 8).',
      sources: ['clack2016'],
    },
    when: {
      text: `“Mid Tournaisian”, 373.95 m above the base of the Ballagan Formation at Burnmouth (MS p. 8). ${CM_ZONE}`,
      sources: ['clack2016', 'smithson2012'],
    },
    what: {
      text: 'The holotype UMZC 2015.55.4, from the Ross cliffs at Burnmouth: “The thinness of the bones and their distribution suggest a juvenile” (MS p. 9). It lay in a black sandy siltstone with “fish scales, abundant plant fragments, megaspores, and shrimp and scorpion cuticle” (MS p. 12).',
      sources: ['clack2016'],
    },
    size: { text: 'Its lower jaw is 30 mm long (MS p. 9).', sources: ['clack2016'] },
    argued: {
      text: 'Its branch: “crownward of Whatcheeria and Ossinodus, but below Crassigyrinus, baphetids” in its first description (MS p. 11); later, “In the equal-weights and re-weighted analyses, Diploradus is nested within baphetids (as sister taxon to Baphetes)” ([Smithson et al. 2024](smithson2024), p. 348).',
      sources: ['clack2016', 'smithson2024'],
    },
    where: BURNMOUTH,
  },
  {
    id: 'perittodus',
    name: 'Perittodus',
    animal: 'Perittodus apsconditus, a stem tetrapod: the “new tetrapod taxon A” of 2012',
    stage: 'five-digits',
    probable: true,
    row: 'carboniferous-stem',
    limbs: {
      text: 'Probably five digits: [Smithson et al. (2012)](smithson2012) found “a disrupted but probably pentadactyl manus” (Willie’s Hole Near Chirnside). Its description of 2016 gives no count, only “short broad phalanges, rounded unguals longer than wide with ventral ridge”, and “Radius and ulna are of approximately equal length” ([Clack et al. 2016](clack2016), MS p. 5).',
      sources: ['smithson2012', 'clack2016'],
    },
    when: {
      text: `“Early mid Tournaisian” ([Clack et al. 2016](clack2016), MS p. 4), in “the lower part of the CM zone” ([Smithson et al. 2012](smithson2012), Willie’s Hole Near Chirnside). ${CM_ZONE}`,
      sources: ['clack2016', 'smithson2012'],
    },
    what: {
      text: 'The holotype UMZC 2011.7.2, “Cheek region of skull, lower jaw, and postcranial elements in part and counterpart” (MS p. 4), from Willie’s Hole on the Whiteadder Water near Chirnside, where the banks yielded “about 100 samples of large and small semiarticulated tetrapod skeletons and isolated bones”, with “myriapods, crustaceans, scorpions, and eurypterids” ([Smithson et al. 2012](smithson2012)). Another skeleton found there, nicknamed ‘Ribbo’, NMS G.2012.39.22, is still undescribed ([Clack et al. 2016](clack2016), MS p. 26).',
      sources: ['clack2016', 'smithson2012'],
    },
    size: {
      text: 'A lower jaw 68 mm long ([Clack et al. 2016](clack2016), MS p. 5); a skull “about 75 mm long” in 2012 ([Smithson et al. 2012](smithson2012)).',
      sources: ['clack2016', 'smithson2012'],
    },
    argued: {
      text: 'Its place: “close to the Devonian Ymeria” in the implied-weights analyses, a stem tetrapod with characters reweighted and in the Bayesian analysis (MS p. 11). It may record “an autochthonous lake dweller” (MS p. 12).',
      sources: ['clack2016'],
    },
    where: PBDB,
  },
  {
    id: 'koilops',
    name: 'Koilops',
    animal: 'Koilops herma, a stem amphibian in some analyses',
    stage: 'not-preserved',
    row: 'amphibian-side',
    limbs: {
      text: 'None preserved: “Isolated skull mainly as a natural mould” (MS p. 5).',
      sources: ['clack2016'],
    },
    when: {
      text: `“Early mid Tournaisian”, at Willie’s Hole (MS p. 6). ${CM_ZONE}`,
      sources: ['clack2016', 'smithson2012'],
    },
    what: {
      text: 'The holotype NMS G. 2013.39/14, from Willie’s Hole on the Whiteadder Water near Chirnside, a skull with “transitional morphology between Devonian and Carboniferous tetrapods” (MS p. 5).',
      sources: ['clack2016'],
    },
    size: {
      text: '“Skull length 80 mm”; “the individual was almost certainly not a juvenile” (MS p. 6).',
      sources: ['clack2016'],
    },
    argued: {
      text: 'Its branch: “Except in the analysis with K=10, Koilops and Aytonerpeton emerge as stem amphibians”, but “With characters reweighted by their rescaled consistency index, all new taxa emerge as stem tetrapods”, as they are in the Bayesian analysis (MS p. 11). If it is a stem amphibian, the amphibian and amniote lines had parted by the Tournaisian, a reading its authors hold “If corroborated by further evidence” (MS p. 11).',
      sources: ['clack2016'],
    },
    where: PBDB,
  },
  {
    id: 'termonerpeton',
    name: 'Termonerpeton, a foot like an amniote’s',
    animal: 'Termonerpeton makrydactylus, on the amniote line in most analyses',
    stage: 'five-digits',
    row: 'amniote-side',
    limbs: {
      text: 'Five digits: “a 5-digit pes with a long, stout metatarsal IV and a greatly elongate digit IV” (p. 1), its “presumed pedal phalangeal formula 23454” (p. 2). “Except for Ophiderpeton, all other East Kirkton tetrapods exhibit a five-digit pes”, and “There is no evidence of polydactyly in any other known Carboniferous tetrapod, unlike in late Devonian taxa” (p. 8).',
      sources: ['clack2022'],
    },
    when: {
      text: '“Brigantian, Viséan”, “~336 Ma” (p. 2): 336 Ma here, the paper’s figure. East Kirkton’s age is argued: “332.9–330.9 Ma” ([Pardo et al. 2017](pardo2017), MS p. 6), or older, “a maximum depositional age (MDA) of 341 ± 3 Ma …, placing them in the middle-lower Visean (Holkerian-Arundian) rather than the previous assigned upper Visean (Brigantian)” ([Garza et al. 2025](garza2025), p. 1).',
      sources: ['clack2022', 'pardo2017', 'garza2025'],
    },
    what: {
      text: 'UMZC 2019.1, “A partial tetrapod postcranium, preserving both pelves, a femur, fibula, tibia, and an almost complete but disarticulated pes”, from East Kirkton quarry near Bathgate; “Exact horizon is unknown” (p. 2).',
      sources: ['clack2022'],
    },
    size: {
      text: 'Its thigh and shin bones together “about 65 mm” (p. 4); its body before the hips “~75 cm” or “~48 cm” long, scaled on two other animals (p. 8).',
      sources: ['clack2022'],
    },
    argued: {
      text: '“Termonerpeton is the earliest known tetrapod to exhibit a fundamentally amniote-like pes” (p. 8). “In all other analyses—implied weights, reweighted characters, and Bayesian—Termonerpeton is placed on the amniote stem group” (p. 6), but “An unweighted character parsimony analysis places the new taxon in a polytomy alongside some other Carboniferous groups” (p. 1). Of footprints, “we would advise caution when ascribing particular footprints to specific clades” (p. 8).',
      sources: ['clack2022'],
    },
    where: PBDB,
  },
  {
    id: 'crassigyrinus',
    name: 'Crassigyrinus',
    animal: 'Crassigyrinus scoticus, a stem tetrapod',
    stage: 'not-preserved',
    row: 'carboniferous-stem',
    limbs: {
      text: 'Not in the paper read, which is of the skull: “No single specimen of C. scoticus preserves a complete skull; however, the four specimens scanned in this study collectively preserve all skull bones” (p. e2183134-3). Elsewhere it is called, in passing, “a basal stem-tetrapod with reduced limbs” ([Pardo et al. 2017](pardo2017), MS p. 6).',
      sources: ['porro2023', 'pardo2017'],
    },
    when: {
      text: 'Its holotype is from the “Lower Carboniferous (uppermost Visean to lowest Serpukovian) of Scotland” (p. e2183134-1): 330.3 Ma here, where those two stages meet on the ICS chart. The genus is known from the “upper Tournasian to upper Visean/lower Serpukovian, approximately 350–330 Ma” (p. e2183134-1).',
      sources: ['porro2023', 'ics'],
    },
    what: {
      text: 'The holotype is from “the Gilmerton Ironstone near Edinburgh”; ‘Dora’, NHMUK VP R10000, from the Dora Bonebed of Cowdenbeath, Fife, keeps “a nearly complete skull that is dorsoventrally crushed … and most of the presacral skeleton” (p. e2183134-2).',
      sources: ['porro2023'],
    },
    size: {
      text: '“a large aquatic predator using its powerful, fast bite to capture large prey” (p. e2183134-28).',
      sources: ['porro2023'],
    },
    argued: {
      text: 'Its place: “A combination of primitive characters and bizarre specializations has resulted in an uncertain phylogenetic position” (p. e2183134-2). How long it lived: of bones from West Virginia “possibly pertaining to Crassigyrinus”, “If these specimens do belong to Crassigyrinus, they suggest, along with the presence of various primitive characters, that by the middle Carboniferous Crassigyrinus was a long-lived relic taxon” (p. e2183134-2). A Crassigyrinus-like jaw from Burnmouth “is about 20 Myr older than C. scoticus, and although attribution to the same genus is not unreasonable, it is unlikely to represent the same species”, from an animal “at least 50% larger” ([Clack et al. 2019b](clack2019b), p. 36).',
      sources: ['porro2023', 'clack2019b'],
    },
    where: {
      text: 'Its place is the Paleobiology Database’s point for the Gilmerton Ironstone, some 8 km south of Gilmerton village: approximate.',
      sources: ['pbdb'],
    },
  },
  {
    id: 'acherontiscus',
    name: 'Acherontiscus, limbs lost',
    animal: 'Acherontiscus caledoniae, a stem tetrapod',
    stage: 'lost',
    row: 'carboniferous-stem',
    limbs: {
      text: 'None: “very small with a skull length of about 15 mm, having an elongate vertebral column and being limbless” (p. 1); “the evolution of limbless tetrapods with elongate postcrania occurred three times in the late Viséan and early Serpukovian” (p. 8).',
      sources: ['clack2019'],
    },
    when: {
      text: '“recent work has refined the dating to the Pendleian (early Serpukhovian) stage” (p. 2). The paper gives no age in millions of years: 329.2 Ma here, the middle of the Serpukhovian’s first third on the ICS chart.',
      sources: ['clack2019', 'ics'],
    },
    what: {
      text: 'NMS G 1967.13.1, a skull “about 15 mm long” and “an elongate, diplospondylous vertebral column” (p. 2). “There are no field or locality data”; it most likely came “from a colliery in the region of Loanhead, Scotland, probably Burghlee” (p. 2). It is “the earliest documented example … of both heterodont and durophagous dental adaptations” (p. 2); “as an aquatic tetrapod”, it was unlikely to reach “fully terrestrial forms such as myriapods” (p. 7).',
      sources: ['clack2019'],
    },
    argued: {
      text: 'Once called a lepospondyl: “All analyses place colosteids, nectrideans plus aïstopods and a clade containing Acherontiscus, Aytonerpeton and the adelospondyls all as stem tetrapods, remote from stem amphibians, stem amniotes and microsaurs, further supporting the hypothesis of the polyphyly of ‘lepospondyls’” (p. 8).',
      sources: ['clack2019'],
    },
    where: {
      text: 'Its place is the Paleobiology Database’s point for the Burghlee Ironstone at Loanhead, the paper’s “probably”.',
      sources: ['pbdb', 'clack2019'],
    },
  },
  {
    id: 'hylonomus',
    name: 'Hylonomus, an early egg-layer',
    animal: 'Hylonomus lyelli, on the reptile line',
    stage: 'not-preserved',
    row: 'amniote-side',
    limbs: {
      text: 'Not described in the paper read, which speaks of “the relatively fragmentary fossils attributed to Hylonomus lyelli” (p. 8).',
      sources: ['pardo2020'],
    },
    when: {
      text: 'Late Carboniferous: “the Bashkirian stage of the Carboniferous (320–315.2 Ma) of Joggins, Nova Scotia” (p. 4). 317.6 Ma here, the middle of that range.',
      sources: ['pardo2020'],
    },
    what: {
      text: '“the earliest hypothesized member of the reptile stem group is Hylonomus lyelli … from the Bashkirian Joggins Formation of Nova Scotia” (p. 5). Its type specimen is pictured in Figure 3H (p. 7).',
      sources: ['pardo2020'],
    },
    argued: {
      text: 'What else at Joggins was an amniote is argued: that the recumbirostran ‘microsaurs’ were amniotes “remains controversial” (p. 8).',
      sources: ['pardo2020'],
    },
    unread: {
      text: 'Its first description ([Carroll 1964](doi:10.1111/j.1096-3642.1964.tb00488.x)) could not be read here: this card rests only on [Pardo et al. (2020)](pardo2020).',
      sources: ['pardo2020'],
    },
    where: PBDB,
  },
] as const satisfies readonly TetrapodFind[];
