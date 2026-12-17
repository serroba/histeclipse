/**
 * The road to mammals' pelycosaur-grade finds (#1759): the first synapsids of the coal forests,
 * the oldest edaphosaurid and caseid, the Richards Spur varanopids, Ophiacodon's bones,
 * Dimetrodon, Cotylorhynchus and Tetraceratops. All have a reptile-like jaw joint: stated where
 * the paper describes the bones, inferred where it does not, unknown where no jaw is kept. The
 * first part of `SYNAPSID_FINDS`, kept in a file of its own for length: see `finds.ts`. Pure.
 */

import type { SynapsidFind } from './finds';
import { pbdb, pbdbAge } from './places';

/** Its first description, read only as the thesis it came from. */
const REISZ_1972_UNREAD = {
  text: 'Its published description, Reisz’s 1972 paper in the Bulletin of the Museum of Comparative Zoology, could not be read: [Reisz’s 1971 MSc thesis](reisz1971), written to be that paper, stands in, and its words may differ from the published text.',
  sources: ['reisz1971'],
} as const;

/** The two Florence finds' place. */
const FLORENCE = pbdb(
  'collection 80111, “Dominion Coal Co. strip mine No. 7”, set “estimated from map”: the thesis gives no coordinates',
);

/** The two Richards Spur finds' place. */
const RICHARDS_SPUR = pbdb('collection 67862, “Richards Spur”: the papers give no coordinates');

export const PELYCOSAUR_FINDS = [
  {
    id: 'archaeothyris-florensis',
    name: 'Archaeothyris at Florence, Nova Scotia',
    animal: 'Archaeothyris florensis, an early ophiacodont pelycosaur',
    stage: 'reptile',
    sure: 'inferred',
    row: 'ophiacodontids',
    jaw: {
      text: 'The quadrate is described, the lower jaw’s side of the joint not: the quadrate becomes “a more massive structure which bears the articular surface for the lower jaw” ([Reisz 1971](reisz1971), p. 20), but “Neither surangular, articular or coronoid bones have been identified in the tree” (p. 23). The ear’s bone is there: “The stapes is typically pelycosaurian in its configuration” (p. 22).',
      sources: ['reisz1971'],
    },
    when: {
      text: `“The age of the locality was established … to be equivalent to the Westphalian D” ([Reisz 1971](reisz1971), p. 5); the thesis gives no number. ${pbdbAge(311, '314.6–307.4 Ma', 80111)}`,
      sources: ['reisz1971', 'pbdb'],
    },
    what: {
      text: 'Bones in a fossil tree: “As at Joggins, the vertebrates are found within the stumps of upright lycopods of the genus Sigillaria” ([Reisz 1971](reisz1971), p. 5). The holotype, MCZ 4079, is a “partial skull, several vertebrae, humerus, cervical ribs” (p. 9), and its name is Greek for an ancient window, “in reference to the earliest evidence of a temporal opening” (p. 9).',
      sources: ['reisz1971'],
    },
    size: {
      text: '“The approximate length of the skull is 92 mm” ([Reisz 1971](reisz1971), p. 11).',
      sources: ['reisz1971'],
    },
    argued: {
      text: 'Its branch, as the thesis reads it: “Archeothyris florensis is found to be a well ossified primitive ophiacodont, closely related to the genus Ophiacodon” ([Reisz 1971](reisz1971), Abstract), among “the earliest pelycosaurs whose taxonomic position can be established” (p. 76).',
      sources: ['reisz1971'],
    },
    unread: REISZ_1972_UNREAD,
    where: FLORENCE,
  },
  {
    id: 'echinerpeton-intermedium',
    name: 'Echinerpeton at Florence, Nova Scotia',
    animal: 'Echinerpeton intermedium, a very small pelycosaur with tall spines on its back',
    stage: 'unknown',
    sure: 'unknown',
    row: 'ophiacodontids',
    jaw: {
      text: 'No quadrate or articular is described: “The only skull elements that can be associated with this genus are three maxillae (text-figure 12) and two dentaries” ([Reisz 1971](reisz1971), p. 49). A reptile-like joint by its grade only.',
      sources: ['reisz1971'],
    },
    when: {
      text: `“late Westphalian D” ([Reisz 1971](reisz1971), p. 49), from the same tree stumps as Archaeothyris; the thesis gives no number. ${pbdbAge(311, '314.6–307.4 Ma', 80111)}`,
      sources: ['reisz1971', 'pbdb'],
    },
    what: {
      text: 'The holotype, MCZ 4090, a “partial skeleton, immature individual” ([Reisz 1971](reisz1971), p. 47): a “Very small ophiacodont pelycosaur, with very high neural spines” (p. 47), whose teeth “are simple conical structures and are slightly serrated towards the tip” (p. 50).',
      sources: ['reisz1971'],
    },
    size: {
      text: 'A maxilla “28 mm long”, reaching “a maximum height of only 3.5 mm behind the canines” ([Reisz 1971](reisz1971), p. 49); “It is estimated that the complete humerus in the type specimen was 28 mm in length” (p. 57).',
      sources: ['reisz1971'],
    },
    argued: {
      text: 'Its branch: it “was found to have some ophiacodont and some sphenacodont characteristics” ([Reisz 1971](reisz1971), Abstract). A restudy with new skull material, [Mann & Paterson 2020](doi:10.1080/14772019.2019.1648323), could be read only in its abstract, so is named, not quoted.',
      sources: ['reisz1971'],
    },
    unread: REISZ_1972_UNREAD,
    where: FLORENCE,
  },
  {
    id: 'melanedaphodon-hovaneci',
    name: 'Melanedaphodon, the oldest edaphosaurid',
    animal: 'Melanedaphodon hovaneci, an early edaphosaurid synapsid',
    stage: 'reptile',
    sure: 'inferred',
    row: 'edaphosaurids',
    jaw: {
      text: 'Only part of the joint is seen, the articular, and no quadrate is described: “The articular has only a slight, irregularly shaped exposure in lateral view. The suture between the articular and angular is somewhat interdigitated” ([Mann et al. 2023](mann2023), p. 5).',
      sources: ['mann2023'],
    },
    when: {
      text: `“Middle Pennsylvanian (Moscovian)” ([Mann et al. 2023](mann2023), p. 2): “The Moscovian-age Melanedaphodon is the oldest known edaphosaurid synapsid” (p. 8). ${pbdbAge(308.6, '309.8–307.4 Ma', 85292)}`,
      sources: ['mann2023', 'pbdb'],
    },
    what: {
      text: 'The holotype, CM 93778, “a natural mould of cranial remains comprising a partial right mandibular ramus, a right pterygoid, the posterior part of a right maxilla, and the right jugal” ([Mann et al. 2023](mann2023), p. 2). “The teeth of Melanedaphodon are distinctive in possessing bulbous tooth crowns with apical cutting edges and tall roots” (p. 3).',
      sources: ['mann2023'],
    },
    argued: {
      text: 'Probably eating plants: “it is best considered an omnivore–low-fibre herbivore that was capable of exploiting plant resources”, and “Melanedaphodon provides the oldest known record of probable omnivory–low-fibre herbivory in amniote evolution” ([Mann et al. 2023](mann2023), p. 8).',
      sources: ['mann2023'],
    },
    where: pbdb(
      'collection 85292, “Linton”, a coal mine in Jefferson County, Ohio, set “estimated from map”: the paper gives no coordinates',
    ),
  },
  {
    id: 'eocasea-martini',
    name: 'Eocasea, the oldest caseid',
    animal: 'Eocasea martini, a small caseid synapsid, a juvenile',
    stage: 'reptile',
    sure: 'stated',
    row: 'caseasaurs',
    jaw: {
      text: '“The articular bone is a small bone at the posterior end of the mandible, and lacks a retroarticular process, as in all other caseids” ([Reisz & Fröbisch 2014](reiszFrobisch2014), p. 4), the articular and the quadrate both labelled in its Fig. 2.',
      sources: ['reiszFrobisch2014'],
    },
    when: {
      text: `“Upper Pennsylvanian”, the Virgilian Series ([Reisz & Fröbisch 2014](reiszFrobisch2014), p. 3); the paper gives no number for the site. ${pbdbAge(301.3, '303.7–298.9 Ma', 68427)}`,
      sources: ['reiszFrobisch2014', 'pbdb'],
    },
    what: {
      text: 'KUVP 9616b, “a partial skull and postcranial skeleton of a juvenile individual” ([Reisz & Fröbisch 2014](reiszFrobisch2014), pp. 2–3), its teeth lost in preparation: “the simple, conical dentition from the posterior part of the maxilla was lost” (p. 2).',
      sources: ['reiszFrobisch2014'],
    },
    size: {
      text: '“Although the holotype of Eocasea certainly represents a juvenile individual, it is diminutive, with an estimated snout-vent length of 125 mm” ([Reisz & Fröbisch 2014](reiszFrobisch2014), p. 7).',
      sources: ['reiszFrobisch2014'],
    },
    argued: {
      text: 'Not yet a plant-eater: “Eocasea provides clear evidence that large caseid herbivores, the largest known terrestrial vertebrates of their time, evolved from small non-herbivorous members of that clade” ([Reisz & Fröbisch 2014](reiszFrobisch2014), p. 8). A later manuscript hedges: “With the possible exception of the recently described Late Carboniferous stem representative Eocasea martini, there is no doubt that caseids were herbivorous” ([Shelton 2015](shelton2015), p. 163).',
      sources: ['reiszFrobisch2014', 'shelton2015'],
    },
    where: pbdb('collection 68427, “Hamilton Quarry”: the paper gives no coordinates'),
  },
  {
    id: 'mesenosaurus-efremovi',
    name: 'Mesenosaurus efremovi at Richards Spur',
    animal: 'Mesenosaurus efremovi, a small varanopid predator',
    stage: 'reptile',
    sure: 'inferred',
    row: 'varanopids',
    jaw: {
      text: 'Both bones are described, the joint not spelled out: “The quadrate is a robust element composed of a dorsal process and ventral condyles” ([Maho, Gee & Reisz 2019](maho2019), p. 10), and “the articular forms a short retroarticular process and the posterior margin of the mandible” (p. 11).',
      sources: ['maho2019'],
    },
    when: {
      text: '“The 289 Ma age (Artinskian) recovered for Richards Spur through radioisotopic dating of speleothems” ([Maho, Gee & Reisz 2019](maho2019), p. 13), from cave fills in older limestone. 289 Ma here.',
      sources: ['maho2019'],
    },
    what: {
      text: 'The holotype, OMNH 73209, “a nearly complete skull and mandible” ([Maho, Gee & Reisz 2019](maho2019), p. 2): “There are 31 tooth positions for the strongly recurved teeth, serrated along the anterior and posterior edges” (p. 11). A femur shows its growth, “the significantly smaller, more gracile predator Mesenosaurus efremovi, which also shows the presence of growth lines and the external fundamental system with an estimated minimum age of fourteen” ([Maho, Bevitt & Reisz 2023](maho2023), p. 1).',
      sources: ['maho2019', 'maho2023'],
    },
    size: {
      text: 'Skulls 6.5 to 8 cm long, the holotype’s 7.5 cm ([Maho, Gee & Reisz 2019](maho2019), Table 1, p. 8).',
      sources: ['maho2019'],
    },
    argued: {
      text: 'Unchanged for long: “The extended persistence of this basal clade of predatory synapsids, underscored by the apparent evolutionary stasis of this genus, is unusual among Palaeozoic tetrapods” ([Maho, Gee & Reisz 2019](maho2019), p. 1); “The Richards Spur taxon is recovered as the sister taxon to Me. romeri in 100% of MPTs” (p. 12). Whether varanopids are synapsids at all is argued on their row: “we find good support for varanopids as reptiles” ([Ford & Benson 2020](ford2020), AM p. 5), against “we therefore prefer to consider them as synapsids” ([Maho, Bevitt & Reisz 2023](maho2023), p. 16).',
      sources: ['maho2019', 'ford2020', 'maho2023'],
    },
    where: RICHARDS_SPUR,
  },
  {
    id: 'varanops-richards-spur',
    name: 'Varanops at Richards Spur',
    animal: 'Varanops brevirostris, an early Permian top predator',
    stage: 'unknown',
    sure: 'unknown',
    row: 'varanopids',
    jaw: {
      text: 'The new material has no skull: “The articulated specimen includes lumbar, sacral, and anterior caudal vertebrae, partial pelvis, femur, and proximal part of tibia” ([Maho, Bevitt & Reisz 2023](maho2023), p. 1). A reptile-like joint by its grade only.',
      sources: ['maho2023'],
    },
    when: {
      text: '“Early Permian” ([Maho, Bevitt & Reisz 2023](maho2023), p. 5), at Richards Spur, whose cave fills are given “The 289 Ma age (Artinskian)” ([Maho, Gee & Reisz 2019](maho2019), p. 13). 289 Ma here.',
      sources: ['maho2023', 'maho2019'],
    },
    what: {
      text: 'Bones of the hips, a thigh and a shin, and in a femur “approximately 10 lines and two annuli present under normal light” ([Maho, Bevitt & Reisz 2023](maho2023), p. 13): “the articulated specimen may have belonged to an adult individual with the presence of multiple annuli and lines of arrested growth, as well as the presence of an external fundamental system” (p. 18).',
      sources: ['maho2023'],
    },
    size: {
      text: 'The femur ROMVP 87380 is 100.2 mm long (Table 1, p. 4), from an animal “up to 1.5 m in length and about 25 kg in mass” ([Maho, Bevitt & Reisz 2023](maho2023), p. 17).',
      sources: ['maho2023'],
    },
    argued: {
      text: 'Small top predators in the hills: “the top predators in this upland community are significantly smaller than those commonly found in the lowland deltaic and floodplain localities of Texas and Oklahoma” ([Maho, Bevitt & Reisz 2023](maho2023), p. 17). Whether varanopids are synapsids at all is argued on their row.',
      sources: ['maho2023'],
    },
    where: RICHARDS_SPUR,
  },
  {
    id: 'ophiacodon-fast-growth',
    name: 'Ophiacodon’s fast-growing bones',
    animal: 'Ophiacodon retroversus and other Ophiacodon, ophiacodontid pelycosaurs',
    stage: 'unknown',
    sure: 'unknown',
    row: 'ophiacodontids',
    jaw: {
      text: 'Limb bones only, seven humeri and four femora cut into thin sections ([Shelton 2015](shelton2015), pp. 344–345). A reptile-like joint by its grade only.',
      sources: ['shelton2015'],
    },
    when: {
      text: `“Lower Permian, Artinskian, Nocona Formation” ([Shelton 2015](shelton2015), p. 107), the growth series from Rattlesnake Canyon. ${pbdbAge(286.7, 'Artinskian, 290.1–283.3 Ma,', 84716)}`,
      sources: ['shelton2015', 'pbdb'],
    },
    what: {
      text: 'Bone that grew fast: “we have confirmed the presence of true fibro-lamellar bone in the postcrania of ‘pelycosaurs’” ([Shelton 2015](shelton2015), p. 148), and “the dense vascularized woven bone is not just a simple reflection of immaturity, but is present throughout life” (p. 145). One of them “lived at least 16 years” (p. 127), and “they grew for half of their life before reaching skeletal maturity” (p. 145).',
      sources: ['shelton2015'],
    },
    size: {
      text: '“OMNH-35389 O. retroversus femur 221 mm in length” ([Shelton 2015](shelton2015), Fig. 15 caption, p. 143).',
      sources: ['shelton2015'],
    },
    argued: {
      text: 'In water or on land: “our results remain inconclusive as to the preferred ecology of Ophiacodon, but support the growing evidence for an aquatic lifestyle” ([Shelton 2015](shelton2015), p. 100), yet “we cannot infer an aquatic habitat for Ophiacodon based solely on histologic results” (p. 147). And warm blood: the thesis sets “the evolutionary origins of modern mammalian enodthermy [sic] and high skeletal growth rates back approximately 20 M.Y.” (p. 148), where pelycosaurs “have been classically viewed as sluggish, cold-blooded, ectotherms” (p. 24).',
      sources: ['shelton2015'],
    },
    unread: {
      text: 'The published paper, [Shelton & Sander 2017](doi:10.1016/j.crpv.2017.02.002), could not be read: its draft in [Shelton’s 2015 thesis](shelton2015) stands in, and the published abstract words its ecology differently, so the published wording is not used.',
      sources: ['shelton2015'],
    },
    where: pbdb(
      'collection 84716, “Rattlesnake Canyon (Admiral Fm.)”, set “estimated from map”: the database names the Admiral Formation, the thesis the Nocona',
    ),
  },
  {
    id: 'dimetrodon-teeth',
    name: 'Dimetrodon’s teeth and bones',
    animal: 'Dimetrodon, a sail-backed sphenacodontid, a top predator of the early Permian',
    stage: 'reptile',
    sure: 'inferred',
    row: 'sphenacodontians',
    jaw: {
      text: 'The joint is named, its bones not: “The three species of Dimetrodon are united by one unambiguous character (122): level of jaw articulation set below dentary tooth row” ([Brink & Reisz 2014](brinkReisz2014), p. 3).',
      sources: ['brinkReisz2014'],
    },
    when: {
      text: `“Early Permian (295–270 Ma)” for its group ([Brink & Reisz 2014](brinkReisz2014), p. 2), the teeth from three levels: “cf. D. milleri, representing the Sakmarian Archer City Bonebed; cf. D. limbatus, representing the Artinskian Briar Creek and Rattlesnake Canyon localities; and cf. D. grandis, representing the Kungurian Craddock locality” (p. 8). Its bones studied for growth are from Briar Creek, “Artinskian, Nocona Formation” ([Shelton 2015](shelton2015), p. 64). ${pbdbAge(286.7, 'Artinskian, 290.1–283.3 Ma,', 13080)}`,
      sources: ['brinkReisz2014', 'shelton2015', 'pbdb'],
    },
    what: {
      text: 'Serrated teeth, “the first occurrence of cusps and true denticles (ziphodonty) in the fossil record” ([Brink & Reisz 2014](brinkReisz2014), p. 1): “ziphodonty evolved for the first time in the largest known species of the genus Dimetrodon and independently from the ziphodont teeth observed in some therapsids”, and “changes in dental morphology occur in the absence of any significant changes in skull morphology” (p. 1). And bones from a new dig at Briar Creek, “confirming the coexistence of a small (D. natalis) with at least one larger Dimetrodon species”: “The histology of D. natalis postcrania is described as incipient fibro-lamellar bone” ([Shelton 2015](shelton2015), p. 64).',
      sources: ['brinkReisz2014', 'shelton2015'],
    },
    size: {
      text: 'Sphenacodontids “are the first large-bodied (up to 300 kg) apex predators” ([Brink & Reisz 2014](brinkReisz2014), p. 2).',
      sources: ['brinkReisz2014'],
    },
    argued: {
      text: 'Their cusps are not mammals’: “the first occurrence of cusps in the evolutionary history of synapsid teeth is homoplastic with respect to the cusps of derived therapsids and mammals” ([Brink & Reisz 2014](brinkReisz2014), p. 5). A little warmer than reptiles: “The presence of IFLB in D. natalis suggests that it had a slightly faster metabolism than what is seen in modern reptiles” ([Shelton 2015](shelton2015), p. 93). The sail, as a thesis puts it: “The main function of the dorsal sail is hypothesized to be a thermoregulatory organ”, but therapsids “evolved from the sail-less sphenacodontids … This casts doubt on the pelycosaur dorsal sail functioning as a thermoregulatory organ” (pp. 23–24).',
      sources: ['brinkReisz2014', 'shelton2015'],
    },
    unread: {
      text: 'The journal version of the D. natalis paper, [Shelton et al. 2012](doi:10.1017/S175569101300025X), was not read: its text as printed in [Shelton’s 2015 thesis](shelton2015) is used. The paper on the sail’s bone, [Huttenlocker, Rega & Sumida 2010](doi:10.1002/jmor.10876), could not be read.',
      sources: ['shelton2015'],
    },
    where: pbdb('collection 13080, “Briar Creek”: the papers give no coordinates'),
  },
  {
    id: 'cotylorhynchus-romeri',
    name: 'Cotylorhynchus, a giant caseid',
    animal: 'Cotylorhynchus romeri, a large caseid plant-eater',
    stage: 'reptile',
    sure: 'stated',
    row: 'caseasaurs',
    jaw: {
      text: 'The articular, behind: “In posterior view the articulating surface is a rounded W-shape, forming rounded fossae for the condyles of the quadrate and bounded by a sharp lip of bone” ([Reisz et al. 2022](reisz2022), p. 17); and loose, “the articular surface of the mandible is broader and much longer than the corresponding quadrate condyles, raising the possibility of propalinal movement of the mandible” (p. 5).',
      sources: ['reisz2022'],
    },
    when: {
      text: `“All specimens are from the Hennessey Formation, lower Permian (Kungurian)” ([Reisz et al. 2022](reisz2022), p. 2). ${pbdbAge(278.85, 'Kungurian, 283.3–274.4 Ma,', 80578)}`,
      sources: ['reisz2022', 'pbdb'],
    },
    what: {
      text: 'The holotype, OMNH 00637, a “partial right side of skull …, right lower jaw, partial interclavicle, and left manus”, and whole skeletons beside it ([Reisz et al. 2022](reisz2022), p. 2). Its ear bone: “the stapes has a short shaft and a ventral process that abuts against the palate” (p. 1).',
      sources: ['reisz2022'],
    },
    size: {
      text: '“Total skull length is ca. 20 cm, which is ca. 10% of the snout-vent length” ([Reisz et al. 2022](reisz2022), p. 2); a manuscript gives it, measured another way, “reaching 4 m in length and a presumed body mass in excess of 500 kg” ([Shelton 2015](shelton2015), p. 163).',
      sources: ['reisz2022', 'shelton2015'],
    },
    argued: {
      text: 'In water or on land, both ways: “we present evidence that clearly favours a predominantly aquatic biology” ([Shelton 2015](shelton2015), p. 153), against “not a single unequivocal adaptation to an aquatic lifestyle” ([Reisz et al. 2022](reisz2022), p. 18). The rest is in the disputes.',
      sources: ['shelton2015', 'reisz2022'],
    },
    unread: {
      text: 'The aquatic case’s published paper, [Lambertz et al. 2016](doi:10.1111/nyas.13264), could not be read: its manuscript in [Shelton’s 2015 thesis](shelton2015) stands in, and the published wording may differ.',
      sources: ['shelton2015'],
    },
    where: pbdb(
      'collection 80578, “Navina”, the type occurrence in Logan County, Oklahoma: the paper gives no coordinates',
    ),
  },
  {
    id: 'tetraceratops-insignis',
    name: 'Tetraceratops, the first therapsid?',
    animal: 'Tetraceratops insignis, a small horned synapsid known from one crushed skull',
    stage: 'reptile',
    sure: 'stated',
    row: 'therapsids',
    jaw: {
      text: 'Stated, with a hedge: “The description and identification of the articular … is tentatively accepted. The articular glenoid forms elongate, oblique troughs in Tetraceratops, whereas a screw-shaped hinge is found in other Sphenacodontia” ([Spindler 2020](spindler2020), p. 7).',
      sources: ['spindler2020'],
    },
    when: {
      text: `From the Arroyo Formation, the paper weighing two correlations: “this probably falls into the late Artinskian and is no younger than the earliest Kungurian. However, … it might be younger, possibly middle Kungurian” ([Spindler 2020](spindler2020), p. 1). ${pbdbAge(278.85, 'Kungurian, 283.3–274.4 Ma,', 28256)}`,
      sources: ['spindler2020', 'pbdb'],
    },
    what: {
      text: '“Holotype and only material is AMNH FARB 4526, crushed and flattened skull” ([Spindler 2020](spindler2020), p. 1).',
      sources: ['spindler2020'],
    },
    size: {
      text: 'A skull of “about 10 cm skull length” ([Amson & Laurin 2011](amsonLaurin2011), p. 308).',
      sources: ['amsonLaurin2011'],
    },
    argued: {
      text: 'The first therapsid, or not, from the same skull read twice: “adding seven characters to that matrix leads to the conclusion that Tetraceratops is the basal-most and oldest therapsid” ([Amson & Laurin 2011](amsonLaurin2011), p. 301), against “previously-proposed therapsid traits cannot be supported” ([Spindler 2020](spindler2020), p. 1). The rest is in the disputes.',
      sources: ['amsonLaurin2011', 'spindler2020'],
    },
    where: {
      text: 'Its point is the Paleobiology Database’s collection 28256, “Coffee Creek, 34 (Arroyo Formation)”, set at a nearby landmark, the database’s name; the paper gives the place as “Big Wichita River, Baylor County, Texas” ([Spindler 2020](spindler2020), p. 1).',
      sources: ['pbdb', 'spindler2020'],
    },
  },
] as const satisfies readonly SynapsidFind[];
