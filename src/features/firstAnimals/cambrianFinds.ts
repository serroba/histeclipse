/**
 * First animals' Cambrian finds (#1757): the lagerstätten of the Cambrian explosion, Chengjiang
 * and Qingjiang, Sirius Passet, the Emu Bay Shale, the Burgess Shale and Marble Canyon, and Kaili.
 * The last part of `ANIMAL_FINDS`, kept in a file of its own for length: see `finds.ts`. Pure.
 */

import type { AnimalFind } from './finds';
import { CHENGJIANG_AGE, EMU_BAY_AGE, MARBLE_CANYON_AGE, pbdb } from './places';

export const CAMBRIAN_FINDS = [
  {
    id: 'chengjiang-fuxianhuia-brain',
    name: 'Fuxianhuia’s brain, Chengjiang',
    animal: 'Fuxianhuia protensa, an arthropod on the stem of today’s arthropods',
    stage: 'today',
    row: 'ecdysozoans',
    body: {
      text: 'Eyes and limbs, near today’s arthropods: its brain “throws symmetrical tracts into paired appendages, specifically the antennae and a specialized post-antennal appendage pair ... tracts that extend through the optic lobes, interpreted as the optic nerve”, and “The group has been resolved in the euarthropod stem group in numerous phylogenetic analyses” ([Edgecombe et al. 2015](edgecombe2015), p. 4).',
      sources: ['edgecombe2015'],
    },
    when: {
      text: `Cambrian Stage 3, “by Cambrian Stage 3 (ca 518 Ma)” ([Edgecombe et al. 2015](edgecombe2015), p. 1); “the 520-million-year-old Chengjiang arthropod Fuxianhuia protensa” ([Ma et al. 2014](ma2014), p. 1), before the site’s dating. ${CHENGJIANG_AGE.text} 518 Ma here.`,
      sources: ['edgecombe2015', 'ma2014', ...CHENGJIANG_AGE.sources],
    },
    what: {
      text: '“F. protensa is interpreted as having proto-, deuto- and tritocerebral neuromeres in its pre-stomodaeal brain”, “the iron in the brain and optic lobes is in the form of framboids of pyrite crystals”, and “The counterpart, however, shows carbon between the pyrite framboids” ([Edgecombe et al. 2015](edgecombe2015), p. 4). A heart too: “a broad dorsal vessel extending through the thorax to the brain ... The addition of its vascular system to documented digestive and nervous systems resolves the internal organization of F. protensa as the most completely understood of any Cambrian arthropod” ([Ma et al. 2014](ma2014), p. 1).',
      sources: ['edgecombe2015', 'ma2014'],
    },
    argued: {
      text: 'Whether it is brain: “It has been proposed that relocalization of iron in Chengjiang fossils occurred late in diagenesis [53], but the diagnostic pseudomorphs in the brain of F. protensa argue against pyrite not having played a role in fixation of these tissues” ([Edgecombe et al. 2015](edgecombe2015), p. 5). A decay study that challenges these organs ([Liu et al. 2018](doi:10.1098/rspb.2018.0051)) could not be read, so is named, not quoted. Its brain’s place on the tree: its “mandibulate-like characters … may resolve more deeply in the euarthropod total-group than conventionally assumed” (p. 6); compare Kerygmachela’s one-part brain.',
      sources: ['edgecombe2015'],
    },
    unread: {
      text: 'The paper that described its brain, in 2012, could not be read; a review by two of its authors, [Edgecombe et al. (2015)](edgecombe2015), and [Ma et al. (2014)](ma2014) stand in.',
      sources: ['edgecombe2015', 'ma2014'],
    },
    where: {
      text: 'Its point is the Paleobiology Database’s collection 68083, “Haikou [Yuanshan Fm]”, near where the specimens were found, “at Ercaicun village, Haikou, Yunnan Province, China” ([Ma et al. 2014](ma2014), Methods).',
      sources: ['pbdb', 'ma2014'],
    },
  },
  {
    id: 'chengjiang-myllokunmingiid',
    name: 'Fish-like chordates, Chengjiang',
    animal: 'A myllokunmingiid, one of the earliest fish-like chordates',
    stage: 'today',
    row: 'deuterostomes',
    body: {
      text: 'Of today’s chordates: “a fish-like animal with more-or-less fusiform body, a pair of anteriorly located large eyes, antero-dorsally located notochord, serially arranged myomeres” ([Zhao et al. 2019](zhaoLiSelden2019), p. 164), “to some extent considered to be representatives of early vertebrates” (p. 163).',
      sources: ['zhaoLiSelden2019'],
    },
    when: {
      text: `“Cambrian Series 2, Stage 3” ([Zhao et al. 2019](zhaoLiSelden2019), p. 164). ${CHENGJIANG_AGE.text} 518 Ma here.`,
      sources: ['zhaoLiSelden2019', ...CHENGJIANG_AGE.sources],
    },
    what: {
      text: '“The identified body parts in the specimens documented herein include the myomeres, eyes, notochord with arcualia, branchial arches and fin-fold” (p. 164); “These eyes, with an average diameter of 0.5 mm, are sub-circular or oval in shape and covered by black mineralized patches” (p. 166).',
      sources: ['zhaoLiSelden2019'],
    },
    size: {
      text: '“the most complete one (Fig. 3C) is ~12 mm in length and 1–2 mm in width” (p. 164), of these new, decayed specimens.',
      sources: ['zhaoLiSelden2019'],
    },
    argued: {
      text: 'Eyes or eyespots: “Lenses have not been found in any specimen of myllokunmingiid ever found, nor herein ... This might indicate that the eyes of these primitive fish-like animals from Chengjiang Lagerstätte are possibly not true eyes but visual organs close to the eye spots of amphioxus” ([Zhao et al. 2019](zhaoLiSelden2019), p. 170). A 2026 paper on camera-type eyes in the earliest vertebrates ([Lei et al. 2026](doi:10.1038/s41586-025-09966-0)) could not be read, so is named, not quoted.',
      sources: ['zhaoLiSelden2019'],
    },
    unread: {
      text: 'The first descriptions of Myllokunmingia and Haikouichthys, of 1999, could not be read; [Zhao et al. (2019)](zhaoLiSelden2019), from “~2 km from the locality where Haikouichthys was first discovered” (p. 164), stand in.',
      sources: ['zhaoLiSelden2019'],
    },
    where: {
      text: 'Its point is its paper’s, “the Jianshan section (24.77036°N, 102.57877°E)” ([Zhao et al. 2019](zhaoLiSelden2019), p. 164).',
      sources: ['zhaoLiSelden2019'],
    },
  },
  {
    id: 'qingjiang-isoxys-minor',
    name: 'Isoxys and its eggs, Qingjiang',
    animal: 'Isoxys minor, a small arthropod with a bivalved carapace, brooding its eggs',
    stage: 'today',
    row: 'ecdysozoans',
    body: {
      text: 'Eyes and limbs: “A pair of large spheroidal eyes projects anteroventrally” (p. 4), with “a pair of frontal appendages, paired compound eyes and the ocular segment” (Fig. 3B), “an early diverging deuteropod” ([Ma et al. 2023](ma2023), p. 2).',
      sources: ['ma2023'],
    },
    when: {
      text: '“the Cambrian Stage 3 (~518Ma) Qingjiang biota” ([Ma et al. 2023](ma2023), p. 1). 518 Ma here.',
      sources: ['ma2023'],
    },
    what: {
      text: '“51 specimens ... Among which, 20 specimens had the trunk appendages preserved, and 13 had eyes preserved” (p. 2), “preserved as dark organic carbon on fresh grey shale” (p. 2). Eggs: “two of the specimens document the evidence of brood care in †I. minor, and the egg cluster occupies almost the entire dorsal region under the carapace” (p. 1); “†I. minor also represents the earliest diverging arthropod from which brood care has been documented” (p. 8).',
      sources: ['ma2023'],
    },
    size: {
      text: '“The carapace length of specimens in the study ranges from 10.4 mm (JY1287) to 27.1 mm (JY1005)” (p. 3); eggs “~300 per clutch”, each about 0.5 mm across (p. 1).',
      sources: ['ma2023'],
    },
    argued: {
      text: 'How many eggs: the count is partly doubled from one side, “the total number of †I. minor eggs may reach 306 per female” (p. 4). One species in two biotas: the Guanshan specimens differ slightly, but “These differences are very slight … Such differences are, therefore, considered as intraspecific variation” (p. 5).',
      sources: ['ma2023'],
    },
    unread: {
      text: 'The paper describing the Qingjiang biota, of 2019, could not be read; [Ma et al. (2023)](ma2023) give its place and age.',
      sources: ['ma2023'],
    },
    where: {
      text: 'Its point is the Paleobiology Database’s collection 219687, the Qingjiang biota at the section its paper names: “the Jinyangkou (prefix JY) section, Changyang County, Hubei Province, South China” ([Ma et al. 2023](ma2023), p. 2).',
      sources: ['pbdb', 'ma2023'],
    },
  },
  {
    id: 'qingjiang-sanshapentella',
    name: 'Sanshapentella, a glass sponge, Qingjiang',
    animal: 'Sanshapentella tentoriformis, a hexactinellid sponge',
    stage: 'skeletons',
    row: 'sponges',
    body: {
      text: 'A skeleton of spicules: “The spicules include characteristic quadripod-shaped dermal pentactines and a dense mesh of hexactines, stauractines, diactines” ([Yun et al. 2022](yun2022), p. 3); “the new sponge is originally preserved as pyritized spicules without soft parts” (p. 4).',
      sources: ['yun2022'],
    },
    when: {
      text: '“the Qingjiang biota (black shale of the Cambrian Stage 3 Shuijingtuo Formation, ca 518 Ma)” ([Yun et al. 2022](yun2022), p. 1). 518 Ma here.',
      sources: ['yun2022'],
    },
    what: {
      text: '“a columnar trunk with multiple conical high peaks and distinctive quadripod-shaped dermal spicules that frame each high peak” (p. 1); “A total of 63 specimens ... 15 of them are preserved with relatively complete bodies” (p. 2).',
      sources: ['yun2022'],
    },
    size: {
      text: '“The total height of the holotype is 70 mm, in which the trunk is 42.5 mm high. The trunk is 28 mm in width while the crown is 50 mm wide at the widest region” (p. 3).',
      sources: ['yun2022'],
    },
    argued: {
      text: 'Its shape read as a fit to little oxygen, the authors’ inference: “the unique body shape represents a consequence of adaptation that helps maintain an effective use of oxygen and a low energy cost in hypoxic conditions” (p. 1). Sponges are older than their fossils, by clocks and biomarkers, but “the oldest conclusive sponge fossils were much younger in age, near the Precambrian–Cambrian transition (ca 540 Ma)” (p. 1).',
      sources: ['yun2022'],
    },
    where: {
      text: 'Its holotype is “from the Tianzhushan section of the Qingjiang biota in Changyang” ([Yun et al. 2022](yun2022), p. 2), which neither the paper nor the Paleobiology Database places; its point is the database’s collection 219687, the same biota’s in the same county, so approximate.',
      sources: ['yun2022', 'pbdb'],
    },
  },
  {
    id: 'sirius-passet-kerygmachela',
    name: 'Kerygmachela’s eyes and brain, Sirius Passet',
    animal: 'Kerygmachela kierkegaardi, a gilled lobopodian on the stem of the arthropods',
    stage: 'today',
    row: 'ecdysozoans',
    body: {
      text: 'Eyes: “the visual structures seen in K. kierkegaardi represent primitive compound eyes, further corroborated by their large size” ([Park et al. 2018](park2018), p. 3), on a body “lacking clear arthrodization/arthropodization and instead exhibiting a softer, annulated external cuticula comparable to onychophorans and tardigrades” (p. 2): “a primitive stem-group euarthropod” (p. 1).',
      sources: ['park2018'],
    },
    when: {
      text: '“middle to upper Cambrian Stage 3 (Atdabanian; 515–518 Ma)”, “of closely similar age to the more fully explored Chengjiang fauna” ([Harper et al. 2019](harper2019), p. 1026). 516.5 Ma here, the middle.',
      sources: ['harper2019'],
    },
    what: {
      text: '“these specimens include structures preserved as carbonaceous reflective films in the head. These structures conform to eyes and nervous tissue” (p. 2); “it can be concluded that the brain of Kerygmachela is unipartite”; “The trunk had 11 pairs of flaps giving it an oval outline with a single, unsegmented tail spine” (p. 4), from “Fifteen specimens of K. kierkegaardi … collected in situ from the Buen Formation at the main locality in Sirius Passet” ([Park et al. 2018](park2018), p. 5).',
      sources: ['park2018'],
    },
    size: {
      text: 'No length is given; “The tail spine is almost as long as the body, excluding the frontal appendages” (pp. 4–5).',
      sources: ['park2018'],
    },
    argued: {
      text: 'A one-part brain at the root: “It has been surmised, based on developmental evidence, that the ancestor of vertebrates and arthropods had a tripartite brain, which is refuted by the fossil evidence presented here” ([Park et al. 2018](park2018), p. 1); Fuxianhuia, higher on the stem, is read with three parts ([Edgecombe et al. 2015](edgecombe2015), p. 4). Where its eyes are: “Recognition of rather large-sickle-shaped eyes in Kerygmachela contradicts the suggestion that the small, circular structures at the root of the rostral spines represent eyes” (p. 5).',
      sources: ['park2018', 'edgecombe2015'],
    },
    where: {
      text: 'Its point is “North Greenland, at 82° 47.59’ N, 42° 13.54’ W”, as [Harper et al. (2019)](harper2019) give Sirius Passet (p. 1023).',
      sources: ['harper2019'],
    },
  },
  {
    id: 'emu-bay-anomalocaris-eye',
    name: 'Anomalocaris’s stalked eyes, Emu Bay',
    animal: 'Anomalocaris aff. canadensis, a radiodont predator, from its compound eyes',
    stage: 'today',
    row: 'ecdysozoans',
    body: {
      text: 'Eyes of the arthropods’ kind: “Each stalked eye of Anomalocaris is pyriform, with a visual surface showing a huge number of ommatidial lenses arranged with the hexagonal packing typical of euarthropod compound eyes”, and “Radiodonts are nektonic stem-group euarthropods” ([Paterson et al. 2020](patersonEdgecombe2020), p. 1).',
      sources: ['patersonEdgecombe2020'],
    },
    when: EMU_BAY_AGE,
    what: {
      text: '“each eye could reach more than 4 cm in length and have >24,000 lenses” (p. 1). “Such vision would have allowed this macrophagous predator to detect potential prey in both the water column and on the illuminated seafloor” (p. 7).',
      sources: ['patersonEdgecombe2020'],
    },
    size: {
      text: 'SAM P49070, “preserving an extent of 38.6 mm along its long axis”, its lenses “c. 295 to 325 μm in diameter” (p. 2).',
      sources: ['patersonEdgecombe2020'],
    },
    argued: {
      text: 'How many lenses: “A previous estimate of c. 16,700 lenses in SAM P45920 was extrapolated from one area ... this was a conservative minimum and certainly an underestimate” (p. 2). Its name: “Anomalocaris aff. canadensis (formerly A. cf. canadensis)” (p. 2).',
      sources: ['patersonEdgecombe2020'],
    },
    unread: {
      text: 'The first descriptions of these eyes, of 2011, could not be read; [Paterson et al. (2020)](patersonEdgecombe2020) redescribe them with new specimens.',
      sources: ['patersonEdgecombe2020'],
    },
    where: {
      text: 'From “a 1.9-m interval of the Emu Bay Shale within Buck Quarry (levels 9.8 to 11.7 m), Kangaroo Island” ([Paterson et al. 2020](patersonEdgecombe2020), p. 8), which gives no coordinates: its point is the Paleobiology Database’s collection 187498, “Emu Bay Shale”.',
      sources: ['patersonEdgecombe2020', 'pbdb'],
    },
  },
  {
    id: 'emu-bay-briggsi-eye',
    name: '‘Anomalocaris’ briggsi’s eyes, Emu Bay',
    animal: '‘Anomalocaris’ briggsi, a radiodont that strained food from the water, from its eyes',
    stage: 'today',
    row: 'ecdysozoans',
    body: {
      text: 'Eyes: “This ≤4-cm sessile eye has >13,000 lenses and a dorsally oriented acute zone” ([Paterson et al. 2020](patersonEdgecombe2020), p. 1); “‘A.’ briggsi is united with Tamisiocaris, rather than with Anomalocarididae” (p. 5), among the radiodonts.',
      sources: ['patersonEdgecombe2020'],
    },
    when: EMU_BAY_AGE,
    what: {
      text: '“the number of lenses ranges from c. 5500 in SAM P55428 (total long-axis diameter of 12.2 mm; Fig. 2G) to an estimated c. 13,200 in SAM P57421”, and “the biggest lenses in the Emu Bay Shale acute zone–type eyes (at 335 μm in diameter) far exceed those of any other Cambrian compound eye” (p. 2). “‘A.’ briggsi is an inferred microphagous suspension feeder ... and so probably used its acute, light-sensitive eyes to detect mesoplanktonic organisms” (p. 7).',
      sources: ['patersonEdgecombe2020'],
    },
    size: {
      text: 'An estimate from an incomplete eye: “Although incomplete, SAM P54248 (Fig. 2, A to D) has an estimated long-axis diameter of 38 mm”, as “comparing the position of the largest lenses to that of complete specimens showing a medial acute zone, we estimate a diameter of 38 mm (after sediment compaction)” (p. 2).',
      sources: ['patersonEdgecombe2020'],
    },
    argued: {
      text: 'Whose eye: “These isolated eyes were first described (21) as that of an unknown arthropod ... Although Anomalocaris was considered as one of the possible taxa to have had these eyes, that assignment was regarded as inconsistent with the expected size of an Anomalocaris eye” (p. 1); “This inconsistency is now removed by the discovery of new specimens of the same acute zone–type eye reaching more than 3 cm in diameter” (p. 2). Still, “these taxonomic associations must be considered tentative based on specimen numbers alone” (p. 5). The eyes “are sessile and nonstalked, rather than having mobile eye stalks, as previously noted for some radiodonts” (p. 2).',
      sources: ['patersonEdgecombe2020'],
    },
    where: {
      text: 'Its point is the Paleobiology Database’s collection 187498, “Emu Bay Shale”, as for Anomalocaris’s eyes, from the same quarry.',
      sources: ['pbdb'],
    },
  },
  {
    id: 'burgess-opabinia',
    name: 'Opabinia, five eyes and a proboscis, Burgess Shale',
    animal: 'Opabinia regalis, on the stem of the arthropods',
    stage: 'today',
    row: 'ecdysozoans',
    body: {
      text: 'Eyes, and swimming flaps: “its long anterior proboscis, five eyes on top of the head, elongate body with wide swimming appendages and tail with overlapping flaps”; “it is now interpreted as lying below anomalocaridids on the stem leading to the living arthropods” ([Briggs 2015](briggs2015), p. 1).',
      sources: ['briggs2015'],
    },
    when: {
      text: 'The Burgess Shale “dates to Cambrian Stage 5, spanning an interval from ca 510–505 Ma” ([Edgecombe et al. 2015](edgecombe2015), p. 3). 507.5 Ma here, the middle.',
      sources: ['edgecombe2015'],
    },
    what: {
      text: '“USNM 155600 preserved in lateral view ... the terminal spines on the ‘flexible frontal process’ or proboscis which is flexed backwards underneath the body” (p. 3); “Whittington described 10 specimens of Opabinia in detail” (p. 3), and “Opabinia remains essentially unique to the Walcott Quarry” ([Briggs 2015](briggs2015), p. 7).',
      sources: ['briggs2015'],
    },
    argued: {
      text: 'What it was: Walcott “regarded Opabinia as a crustacean”; to Whittington, “this enigmatic animal thus exhibits features common to arthropods and annelids, but cannot be placed in any recognized group of either” (p. 4); now “an offshoot of the stem just below Anomalocaris”, “the current consensus” (p. 7). Legs or none: lobe limbs were proposed, then “the evidence presented by Budd for lobe limbs in Opabinia was equivocal” (p. 7), then new evidence for them came; “The ongoing controversy about the morphology of Opabinia emphasizes the potential importance of this animal” ([Briggs 2015](briggs2015), p. 8).',
      sources: ['briggs2015'],
    },
    unread: {
      text: 'Whittington’s description of 1975 could not be read; [Briggs (2015)](briggs2015), a commentary on it, stands in.',
      sources: ['briggs2015'],
    },
    where: pbdb(
      'collection 84417, “BA -420 [Great Phyllopod Bed, Walcott Quarry Mbr, Burgess Shale Fm]”: the paper gives no coordinates',
    ),
  },
  {
    id: 'kaili-wiwaxia-microfossils',
    name: 'Wiwaxia’s scales and a tiny priapulid, Kaili',
    animal:
      'Wiwaxia, an armoured lophotrochozoan, from loose sclerites, and a millimetre-sized priapulid',
    stage: 'skeletons',
    flag: 'argued',
    row: 'spiralians',
    body: {
      text: 'Shells and skeletons, argued: “sclerites of the problematic lophotrochozoan Wiwaxia”, whose wide spread “attests to their substantially sclerotized constitution” ([Harvey et al. 2012](harvey2012), p. 428), an armour of organic scales, not of mineral. The priapulid beside them is a worm that moved.',
      sources: ['harvey2012'],
    },
    when: {
      text: '“the Kaili Formation spans the boundary between the proposed Cambrian Series 2 and 3”, its fossils “dated, in informal terms, to the early middle Cambrian” ([Harvey et al. 2012](harvey2012), p. 424); the paper gives no number. 505.5 Ma here, the middle of the Paleobiology Database’s 506.5–504.5 Ma for its collection 79770, the database’s age, not a paper’s.',
      sources: ['harvey2012', 'pbdb'],
    },
    what: {
      text: 'Microfossils freed by acid: Wiwaxia “as isolated sclerites (n = 38)” (p. 428); of a priapulid, “three triangular scale-like structures, each measuring 50–60 μm in length”, “strikingly similar to the anterior trunk scalids of the extant meiofaunal priapulid Meiopriapulus fijiensis” (p. 429). They reveal “a major taphonomic bias against small, non-biomineralizing animals” (p. 431).',
      sources: ['harvey2012'],
    },
    size: {
      text: 'The sclerites “range from a little over 100 μm to more than 1.8 mm in length” (p. 428).',
      sources: ['harvey2012'],
    },
    argued: {
      text: 'Which Wiwaxia: “The macroscopic Kaili sclerites have been referred to a distinct species, Wiwaxia taijiangensis ... It is worth noting, however, that the ribbing patterns of acid-extracted Kaili specimens are much the same as their counterparts from the Burgess Shale and Mount Cap biotas” (p. 429); whole animals here are rare, “Articulated scleritomes occur only rarely (n = 2) and have yet to be described in detail” (p. 428).',
      sources: ['harvey2012'],
    },
    where: {
      text: 'Its point is its paper’s, “the Miaobanpo Quarry (26°45’ N, 108°25’ E), the principal locality for exceptionally preserved Kaili macrofossils” ([Harvey et al. 2012](harvey2012), p. 424).',
      sources: ['harvey2012'],
    },
  },
  {
    id: 'marble-canyon-metaspriggina',
    name: 'Metaspriggina’s heart and liver, Marble Canyon',
    animal: 'Metaspriggina, a chordate',
    stage: 'today',
    row: 'deuterostomes',
    body: {
      text: 'Of today’s chordates, with eyes: “the chordate Metaspriggina” (p. 3), “ROM 62938, Metaspriggina cf. walcotti with preserved eyes and internal organs” ([Caron et al. 2014](caron2014), Fig. 3e, p. 4).',
      sources: ['caron2014'],
    },
    when: MARBLE_CANYON_AGE,
    what: {
      text: '“These include a putative liver and heart in Metaspriggina (Fig. 3e)” (p. 3); the figure labels “gi, gill bars; he, heart; liv, liver; my, myomeres” ([Caron et al. 2014](caron2014), p. 4).',
      sources: ['caron2014'],
    },
    argued: {
      text: 'The heart and liver are “putative”, the paper’s own word (p. 3). Its eye’s lens: an “assumed lens in the eyes of Metaspriggina walcotti” is cited from an unread paper ([Zhao et al. 2019](zhaoLiSelden2019), p. 165).',
      sources: ['caron2014', 'zhaoLiSelden2019'],
    },
    unread: {
      text: 'Metaspriggina’s own description, of 2014, could not be read; the site’s paper, [Caron et al. (2014)](caron2014), stands in.',
      sources: ['caron2014'],
    },
    where: {
      text: 'Its point is the Paleobiology Database’s collection 171308, “Marble Canyon collection”, for the site “ca. 40 km southeast of Walcott’s Quarry in northern Kootenay National Park” ([Caron et al. 2014](caron2014), p. 2).',
      sources: ['pbdb', 'caron2014'],
    },
  },
  {
    id: 'marble-canyon-mollisonia',
    name: 'Mollisonia’s eyes and neural tissue, Marble Canyon',
    animal: 'Mollisonia symmetrica, an arthropod',
    stage: 'today',
    row: 'ecdysozoans',
    body: {
      text: 'Eyes and limbs: “the first Mollisonia specimen to reveal extensive details of cephalic appendages, together with eyes showing retinal and brain tissues, including putative neuropils”; “this animal was an active benthic predator, based on the presence of large lateral eyes and long cephalic appendages” ([Caron et al. 2014](caron2014), p. 3).',
      sources: ['caron2014'],
    },
    when: MARBLE_CANYON_AGE,
    what: {
      text: '“We also report for the first time the preservation of neural tissues in Burgess Shale material (Fig. 3p,q)” (p. 3), in “ROM 62978, Mollisonia symmetrica with preserved eyes and appendages” (p. 4). The site has “3,067 specimens (ca. 80% in situ) representing a total of 55 taxa” (p. 3), “its large proportion of new species (22% of total diversity)” ([Caron et al. 2014](caron2014), p. 1).',
      sources: ['caron2014'],
    },
    argued: {
      text: 'Which animal: “The new material suggests that the neglected taxon Houghtonites actually belongs to Mollisonia” (p. 3). Why some animals seem to vanish: Chengjiang’s Primicaris and Misszhouia turn up here, so “their absence from younger Burgess Shale-type assemblages was not the result of endemism or extinction, but was controlled by ecological and taphonomic factors” ([Caron et al. 2014](caron2014), p. 3).',
      sources: ['caron2014'],
    },
    where: {
      text: 'Its point is the Paleobiology Database’s collection 171308, “Marble Canyon collection”, as for Metaspriggina.',
      sources: ['pbdb'],
    },
  },
] as const satisfies readonly AnimalFind[];
