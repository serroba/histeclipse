/**
 * First animals' Ediacaran finds (#1757): the Weng'an embryo-like fossils, the fronds and polyps
 * of Newfoundland and Charnwood, and the White Sea and Ediacara Member's Dickinsonia, Kimberella
 * and Spriggina. The first part of `ANIMAL_FINDS`, kept in a file of its own for length: see
 * `finds.ts`. Pure.
 */

import type { AnimalFind } from './finds';
import { EDIACARA_MEMBER, pbdb } from './places';

export const EDIACARAN_FINDS = [
  {
    id: 'weng-an-embryos',
    name: 'The Weng’an embryo-like fossils',
    animal: 'Embryo-like fossils (EELFs): microscopic balls of cells, turned to phosphate',
    stage: 'argued',
    row: 'outside',
    body: {
      text: 'Argued, outside the key: balls of dividing cells, not a body plan, and whether they are animals at all is the dispute. Their paper reads some as animals, its data “constrain some, if not all, EELFs as total-group metazoans” ([Yin et al. 2022](yin2022), p. 1); the other readings it lists are “giant bacteria [21], nonmetazoan holozoans (mesomycetozoan-like protists) [22], stem metazoans [23,24] or multicellular algae [24,25]” (p. 2).',
      sources: ['yin2022'],
    },
    when: {
      text: 'Early Ediacaran: “the Weng’an Biota (approx. 609 Myr old, Doushantuo Formation, South China)” ([Yin et al. 2022](yin2022), p. 1), “roughly around 610 Myr old … much earlier than the celebrated, megascopic Ediacaran Biota” (p. 2). 609 Ma here, the oldest find of the story.',
      sources: ['yin2022'],
    },
    what: {
      text: 'Cells dividing inside a ball that does not grow: “During cell division, their total volumes remain unchanged while the daughter cells increase in number and decrease in volume” (p. 2), the large structures in the cells “have been shown to be cell nuclei” (p. 3), and one “displays obvious bilateral symmetry, which is different from that of any EELFs reported previously” (p. 4).',
      sources: ['yin2022'],
    },
    size: {
      text: '“spherical with diameter around 450–800 µm” (p. 2); the elongate ones “around 1 mm long and 0.4–0.5 mm wide” (p. 5).',
      sources: ['yin2022'],
    },
    argued: {
      text: 'Whether they are embryos of animals: “palintomic cleavage is not an exclusive characteristic of animal embryos, and it can also be found within some nonmetazoan holozoans … and green algae” (p. 2); earlier claims of adult animals in these rocks “are not widely accepted” (p. 2).',
      sources: ['yin2022'],
    },
    where: pbdb(
      'collection 10710, “Lower Ore, Wangjiayuan West Sect., Weng’an, Doushantuo Fm.”: the paper gives no coordinates',
    ),
  },
  {
    id: 'mistaken-point-e-surface',
    name: 'Fractofusus on the E Surface, Mistaken Point',
    animal: 'Fractofusus misrai, a rangeomorph frond that lay on the sea floor',
    stage: 'fixed',
    row: 'stem-eumetazoans',
    body: {
      text: 'A frond, fixed to the sea floor and lying on it: “the mode of life of Fractofusus as a sessile epibenthic recliner is widely accepted”, its “frondose body plans, pseudo-fractal branching architecture consisting of similar orders of self-repeating branches” ([Pérez-Pinedo et al. 2024](perezPinedo2024), p. 2), a later paper standing in for its first description.',
      sources: ['perezPinedo2024'],
    },
    when: {
      text: '“Fossils of the famous ‘E’ Surface are confirmed to be 565.00 ± 0.64 Ma” ([Matthews et al. 2021](matthews2021), MS p. 2); the reserve’s fossils span “at least the interval ~574–564 Ma” (MS p. 21). 565 Ma here.',
      sources: ['matthews2021'],
    },
    what: {
      text: 'Impressions only: “Fossils are preserved as impressions of external morphology beneath tuffites” ([Matthews et al. 2021](matthews2021), MS p. 3), and “Fractofusus misrai dominates the D and E surfaces at Mistaken Point” ([Pérez-Pinedo et al. 2024](perezPinedo2024), p. 2). Beside them lie the oldest candidate trails of animals: their horizon’s age, “~564.8 Ma, confirming these traces as the oldest known candidate metazoan surface traces in the rock record” ([Matthews et al. 2021](matthews2021), MS pp. 22–23).',
      sources: ['matthews2021', 'perezPinedo2024'],
    },
    argued: {
      text: 'Its date, both ways: an earlier study, read here only as [Matthews et al. (2021)](matthews2021) quote it, put the E Surface at 566.25 ± 0.35 Ma; they prefer their own, as its “U-Pb data are discordant” (MS p. 15), and for the oldest fossil beds the two disagree, 570.94 ± 0.38 Ma against 574.17 ± 0.66 Ma: “This disagreement requires further investigation” (MS p. 23). How it fed: suspension feeding and taking up dissolved matter “have been contested” ([Pérez-Pinedo et al. 2024](perezPinedo2024), p. 2). How it bred: its clusters are “inferred to arise from stoloniferous reproduction”, though the stolons themselves are not preserved ([Delahooke et al. 2024](delahooke2024), pp. 2, 12).',
      sources: ['matthews2021', 'perezPinedo2024', 'delahooke2024'],
    },
    unread: {
      text: 'Its first description, and the paper on the trails, could not be read; [Pérez-Pinedo et al. (2024)](perezPinedo2024) and [Matthews et al. (2021)](matthews2021) stand in.',
      sources: ['perezPinedo2024', 'matthews2021'],
    },
    where: pbdb('collection 89095, “Mistaken Point E”: the paper gives no coordinates'),
  },
  {
    id: 'haootia',
    name: 'Haootia, a muscular polyp',
    animal: 'Haootia quadriformis, a cnidarian polyp tethered by a disc',
    stage: 'fixed',
    row: 'cnidarians',
    body: {
      text: 'Fixed, not a frond: “we infer that the disc was a tethering structure similar to those of associated frondose taxa … and that Haootia was epibenthic” ([Liu et al. 2014](liu2014), p. 3). Its branch is shown by its row, among the cnidarians: “occupied a position within the Cnidaria, and potentially within the stem-group Medusozoa” (p. 6).',
      sources: ['liu2014'],
    },
    when: {
      text: 'Late Ediacaran, “approximately 560 Ma” ([Liu et al. 2014](liu2014), p. 1), or “circa 565 Ma” ([McIlroy et al. 2024](mcilroy2024), p. 1), who add that these rocks cannot be matched reliably with the dated ones of the Avalon Peninsula, “owing to the unreliability of lithostratigraphy” (p. 1). 560 Ma here, its describing paper’s.',
      sources: ['liu2014', 'mcilroy2024'],
    },
    what: {
      text: '“sediment moulds of twisted, superimposed fibrous bundles arranged quadrilaterally, extending into four prominent bifurcating corner branches”, claimed as “the earliest body fossil evidence for both metazoan musculature, and for Eumetazoa” ([Liu et al. 2014](liu2014), p. 1).',
      sources: ['liu2014'],
    },
    size: {
      text: 'The holotype’s disc “56 × 37 mm”, its stalk “32 mm in length”, its body “49 × 72 mm” (p. 2).',
      sources: ['liu2014'],
    },
    argued: {
      text: 'Four arms or eight, and where on the tree: [McIlroy et al. (2024)](mcilroy2024) read “the eight-armed Haootia” (p. 1), “a crown staurozoan” (p. 1), and moved the paratype to a new genus, Mamsetia (p. 12); [Dunn et al. (2022)](dunn2022) left it out of their analysis, as “the arrangement of muscle fibres is contested” (p. 3). The holotype “remains uncollected in the field” ([Liu et al. 2014](liu2014), p. 2), but was “later removed from the field … now housed in The Rooms in St. John’s Newfoundland (NFM F-994)” ([McIlroy et al. 2024](mcilroy2024), p. 1).',
      sources: ['mcilroy2024', 'dunn2022', 'liu2014'],
    },
    where: pbdb('collection 160728, “Back Cove”, on the shore its paper describes'),
  },
  {
    id: 'charnia-masoni',
    name: 'Charnia, Charnwood Forest',
    animal: 'Charnia masoni, a rangeomorph frond',
    stage: 'fixed',
    row: 'stem-eumetazoans',
    body: {
      text: 'A frond with a holdfast: on Charnwood’s beds, “Complete fronds (i.e., with holdfast attached) dominate and most taxa are represented by a range of specimen sizes. Charnia masoni … is the most abundant frond” ([Wilby et al. 2011](wilby2011), MS p. 5). “Charnia was constructed of repeated branches that derived successively from pre-existing branches” ([Dunn et al. 2021](dunn2021), p. 1).',
      sources: ['wilby2011', 'dunn2021'],
    },
    when: {
      text: 'Bed B, “Ediacaran period, 557–562 million years ago (Ma)” ([Dunn et al. 2022](dunn2022), p. 1). Others give Charnwood’s beds as “bracketed to 569–556 Ma” ([Matthews et al. 2021](matthews2021), MS p. 22), and a date of “563 ± 1.9 Ma … from between the lowest two fossil levels, but the assemblage’s upper age remains poorly constrained” ([Wilby et al. 2011](wilby2011), MS p. 4). 559.5 Ma here, the middle of Bed B’s.',
      sources: ['dunn2022', 'matthews2021', 'wilby2011'],
    },
    what: {
      text: '“Charnia does not have a stalk” (p. 6), it has “a highly compartmentalized internal anatomy” (p. 5), and no mouth, “the absence of any macroscopic openings that could function as a mouth” ([Dunn et al. 2021](dunn2021), p. 8). Charnwood’s fossils are “preserved on top of fine-grained beds as high-fidelity, low-epirelief impressions”, and Charnwood “yielded the holotype of the Ediacaran index species Charnia masoni” ([Wilby et al. 2011](wilby2011), MS p. 4).',
      sources: ['dunn2021', 'wilby2011'],
    },
    size: {
      text: 'The specimens studied run “from 2.7 to >45 cm in length”, and “the largest described specimens of C. masoni are >65 cm in length” ([Dunn et al. 2021](dunn2021), pp. 4, 7).',
      sources: ['dunn2021'],
    },
    argued: {
      text: 'An animal: “there is no justification for considering an affinity for Charnia outside the animal total group”, “we resolve C. masoni as a stem-eumetazoan with 82% support” ([Dunn et al. 2021](dunn2021), pp. 7, 8); yet “the precise phylogenetic positions of many Newfoundland taxa … remain to be resolved” ([Matthews et al. 2021](matthews2021), MS p. 3). Whether a bed is one moment: to some it is a time-averaged record, but “We disagree, and interpret each surface as a near census of the standing crop at the time of obrution” ([Wilby et al. 2011](wilby2011), MS p. 6).',
      sources: ['dunn2021', 'matthews2021', 'wilby2011'],
    },
    unread: {
      text: 'Its first description, of 1958, was not read: later papers stand in. Its 3D specimens from the White Sea ([Dunn et al. 2021](dunn2021), p. 2) are not a find of their own here.',
      sources: ['dunn2021'],
    },
    where: pbdb(
      'collection 228457, “Bed B surface, North Quarry, Charnwood Forest”: the papers give no coordinates',
    ),
  },
  {
    id: 'auroralumina',
    name: 'Auroralumina, the oldest crown-group cnidarian',
    animal: 'Auroralumina attenboroughii, a pair of polyps in an organic skeleton',
    stage: 'fixed',
    row: 'cnidarians',
    body: {
      text: 'Fixed, not a frond: “two bifurcating polyps enclosed in a rigid, polyhedral, organic skeleton with evidence of simple, densely packed tentacles” ([Dunn et al. 2022](dunn2022), p. 1). Its branch is its row’s: “Phylogenetic analyses recover Auroralumina as a stem-group medusozoan and, therefore, the oldest crown-group cnidarian” (p. 1).',
      sources: ['dunn2022'],
    },
    when: {
      text: '“Bed B (ref. 1), Bradgate Formation, Maplewell Group, Charnian Supergroup, Leicestershire, UK”, “Ediacaran period, 557–562 million years ago (Ma)” ([Dunn et al. 2022](dunn2022), p. 1). 559.5 Ma here, the middle.',
      sources: ['dunn2022'],
    },
    what: {
      text: 'A crown of tentacles, “a dense crown of short (~2.75 cm), apparently uniform and simple projections”, and no mineral: “There is no evidence for the former presence of biominerals … the goblets were originally organic-walled” ([Dunn et al. 2022](dunn2022), pp. 1, 2). The holotype “remains in situ in the field; the plastotype is housed at the British Geological Survey, Nottingham (GSM 106119)” (p. 1).',
      sources: ['dunn2022'],
    },
    size: {
      text: '“The holotype … is ~20 cm in total length … each constructed of a stalk (~12 cm in length) which abruptly expands into a distinct cup (~6 cm in length)” (p. 1).',
      sources: ['dunn2022'],
    },
    argued: {
      text: 'One specimen, “a single specimen” (p. 1), and its symmetry: “We view tetraradial symmetry as most plausible … However, we acknowledge uncertainty that might be resolved by discovery of additional specimens” (pp. 2–3).',
      sources: ['dunn2022'],
    },
    where: pbdb('collection 228457, Charnwood’s Bed B, as for Charnia'),
  },
  {
    id: 'dickinsonia-white-sea-steroids',
    name: 'Dickinsonia and its cholesterol, White Sea',
    animal: 'Dickinsonia, a flat, segmented oval, its organic film kept',
    stage: 'quilted',
    row: 'stem-eumetazoans',
    body: {
      text: 'Segmented, with no clear head: dickinsoniids are “flattened Ediacaran organisms with segmented metameric bodies and a median line along the body axes, separating the ‘segments’” ([Bobrovskiy et al. 2018](bobrovskiy2018), MS pp. 2–3). The stage is its body plan, not whether it moved.',
      sources: ['bobrovskiy2018'],
    },
    when: {
      text: '“the oldest confirmed macroscopic animals in the fossil record (558 Ma)” ([Bobrovskiy et al. 2018](bobrovskiy2018), MS p. 4). 558 Ma here.',
      sources: ['bobrovskiy2018'],
    },
    what: {
      text: 'A film of its own matter, “a thin (up to around 3 µm) film of organic matter”, whose molecules “had a monoaromatic steroid distribution of 93% cholesteroids, 1.8% ergosteroids and 5.2% stigmasteroids” (MS p. 3), from “two surfaces in the Lyamtsa (Dickinsonia) and Zimnie Gory (Andiva) localities” (MS p. 3).',
      sources: ['bobrovskiy2018'],
    },
    size: {
      text: 'The specimen figured is “Dickinsonia-2; 5.5 cm width” (MS p. 9); the group includes “large dickinsoniid animals, reaching 1.4 m in size” (MS p. 4).',
      sources: ['bobrovskiy2018'],
    },
    argued: {
      text: 'Whether it was an animal, both ways. For: the steroids “conclusively refuting the lichen hypothesis”, “rendering a protozoan affinity of these fossils extremely unlikely” ([Bobrovskiy et al. 2018](bobrovskiy2018), MS p. 4). Against: “Cholestanes (C27) in Dickinsonia … are found in animals, but also in fungi and red algae … Glomeromycotan fungi also produce comparable C27 cholesterol” ([Retallack 2022](retallack2022), p. 13), so it was “more likely Glomeromycota or Mucoromycotina” (p. 1). A later paper accepts the animal but reads its coprostane as gut work, “the elevated level of coprostanol comes from digestion of the microbial mat” ([Mulligan & Gold 2025](mulliganGold2025), p. 1), where the first saw decay, “such as during the decay of carcasses” ([Bobrovskiy et al. 2018](bobrovskiy2018), MS p. 3). See the dispute below the figure.',
      sources: ['bobrovskiy2018', 'retallack2022', 'mulliganGold2025'],
    },
    where: pbdb('collection 91641, “Lamtsa”: the paper gives no coordinates'),
  },
  {
    id: 'dickinsonia-nilpena',
    name: 'Dickinsonia costata, Nilpena',
    animal: 'Dickinsonia costata, a flat oval of modules, which moved',
    stage: 'quilted',
    row: 'stem-eumetazoans',
    body: {
      text: 'Quilted, with no clear head: “Modules are smallest at the posterior end … The anterior most unit is distinct from other modules in that it is not divided by the midline”, and “No such polarity within units has been recognized for Dickinsonia, so we refer to them as modules” ([Evans et al. 2017](evans2017), p. 2). It moved all the same: “Dickinsonia is an abundant member of the Ediacara Biota that was mobile” (p. 1).',
      sources: ['evans2017'],
    },
    when: {
      text: `${EDIACARA_MEMBER.text} [Hoekzema et al. (2017)](hoekzema2017) give Dickinsonia an “age range ~560–550Ma” (MS p. 2).`,
      sources: [...EDIACARA_MEMBER.sources, 'hoekzema2017'],
    },
    what: {
      text: '“external molds in negative relief on the bases of beds”, at Nilpena’s “28 beds and over 300 m² of in situ fossiliferous material”; “No evidence for internal structures was observed in any specimens analyzed herein” ([Evans et al. 2017](evans2017), pp. 2, 3, 5).',
      sources: ['evans2017'],
    },
    size: {
      text: '“total length for D. costata range from 4.15 to 140.55 mm with a mean value of 24.31 mm”, its “preserved height … less than 1 to 2 mm” (p. 5).',
      sources: ['evans2017'],
    },
    argued: {
      text: 'How it grew: “modules … were added at the posterior end” ([Evans et al. 2017](evans2017), p. 8), or “via pre-terminal ‘deltoidal’ insertion … contrary to the widely-held assumption that Dickinsonia grew via terminal addition” ([Hoekzema et al. 2017](hoekzema2017), MS p. 2). Where it sits: “between sponges and the last common ancestor of Protostomes and Deuterostomes, and likely belongs within the Eumetazoa” ([Evans et al. 2017](evans2017), p. 1), or “the Eumetazoa plus Placozoa total group” ([Hoekzema et al. 2017](hoekzema2017), MS p. 2).',
      sources: ['evans2017', 'hoekzema2017'],
    },
    where: pbdb('collection 89838, “Nilpena”'),
  },
  {
    id: 'kimberella',
    name: 'Kimberella and its feeding scratches',
    animal: 'Kimberella quadrata, a bilaterian that grazed the microbial mat',
    stage: 'moved',
    row: 'bilaterians',
    body: {
      text: 'A bilaterian that moved: its trace “was defined as Kimberichnus teruzzii Ivantsov, 2013 and serves as evidence that Kimberella possessed the ability to move”, “scratching traces left by Kimberella as it fed on the organic mat” ([McCandless et al. 2026](mccandless2026), p. 4).',
      sources: ['mccandless2026'],
    },
    when: {
      text: `${EDIACARA_MEMBER.text} Its paper gives no number; the White Sea’s Kimberella are “marginally younger … (555 Ma)” ([Bobrovskiy et al. 2018](bobrovskiy2018), MS p. 4).`,
      sources: [...EDIACARA_MEMBER.sources, 'mccandless2026', 'bobrovskiy2018'],
    },
    what: {
      text: '“a smooth inner main body with a convex, median dorsal keel … Surrounding the main body is a serrate, serially patterned outer flange” (pp. 3–4). One bed at Nilpena, LV-Fun, “measures 54 m² and preserves 45 in situ specimens of Kimberella” (p. 3); “over 1000 Kimberella specimens have been identified from the White Sea region” (p. 3).',
      sources: ['mccandless2026'],
    },
    size: {
      text: '“all specimens over two centimetres in length possess negligible vertical relief” (p. 9); the arrow-like part is seen in “rare specimens … all of which are over three centimetres in length” (p. 14).',
      sources: ['mccandless2026'],
    },
    argued: {
      text: 'A mollusc, or not: “All data are consistent with a Lophotrochozoan affinity for Kimberella and the possibility of this taxon representing a stem-group mollusc” ([McCandless et al. 2026](mccandless2026), p. 2), the radula-like part “not preserved in these mouldic settings” (p. 4); against, “there seems to be no good reason to regard it as a mollusc; its most likely placement is in the stem-group of the Bilateria” ([Budd & Jensen 2017](buddJensen2017), p. 467). Which end is the front is argued too (p. 4).',
      sources: ['mccandless2026', 'buddJensen2017'],
    },
    unread: {
      text: 'Its first descriptions and the White Sea papers could not be read; the White Sea specimens are known here only through [McCandless et al. (2026)](mccandless2026).',
      sources: ['mccandless2026'],
    },
    where: pbdb('collection 89842, “Ediacara Range”, where the holotype was found'),
  },
  {
    id: 'spriggina',
    name: 'Spriggina, left-bent and right-bent',
    animal: 'Spriggina floundersi, a motile bilaterian, perhaps segmented',
    stage: 'moved',
    row: 'bilaterians',
    body: {
      text: 'A bilaterian that moved, from its body, as it left no trails: “Our results support motility in Spriggina, which involved bending about the long axis, propagation of pedal waves, vertical adjustment of the anterior region” ([Evans et al. 2026](evans2026), p. 1), and “the lack of trace fossils associated with Spriggina does not negate movement across the seafloor” (p. 9).',
      sources: ['evans2026'],
    },
    when: EDIACARA_MEMBER,
    what: {
      text: '“All conclusive fossil specimens are preserved in negative hyporelief, representing casts of the top of the living animal”, “an elongate ovoid, with one end of the long axis undivided and wider” (p. 2); “roughly twice as many specimens are bent to the left (right in life)” (p. 4), “the oldest described evidence of behavioural handedness” (p. 1).',
      sources: ['evans2026'],
    },
    size: {
      text: '“The mean total length of bent specimens is 23 ± 12 mm … than the 17 ± 8 mm observed for straight specimens” (pp. 4–5).',
      sources: ['evans2026'],
    },
    argued: {
      text: 'Segmented, perhaps: “This would represent the oldest evidence of segmentation (~ 559–550 Ma compared with Yilingia < 551 Ma)”, if its units show front and back, but “A-P differences within units cannot be resolved in all specimens” (p. 9). Arthropod or annelid: “most subsequent contributions focused on the validity of interpretations as an arthropod and/or annelid” (p. 2).',
      sources: ['evans2026'],
    },
    unread: {
      text: 'Its first description, of 1958, was not read; [Evans et al. (2026)](evans2026) stand in.',
      sources: ['evans2026'],
    },
    where: pbdb('collection 278318, “MM-3”, the Nilpena bed TC-MM3 its paper studies'),
  },
] as const satisfies readonly AnimalFind[];
