/**
 * The dinosaurs' finds from the Norian to the Early Cretaceous (#1767): Plateosaurus at
 * Trossingen and the first giants, Ingentia and Lessemsaurus; Coelophysis at Ghost Ranch; the
 * early ornithischians Heterodontosaurus and Lesothosaurus; Dilophosaurus; the sauropod trackways
 * of Courtedoux and the Brachiosaurus holotype; the countershaded Psittacosaurus; and
 * Borealopelta, the armoured "mummy". The second part of `DINOSAUR_FINDS`: see `finds.ts`. Pure.
 */

import type { DinosaurFind } from './finds';
import { pbdb, pbdbAge, stageAge } from './places';

/** The Upper Elliot Formation's age, for its two ornithischians. */
const UPPER_ELLIOT = {
  text: 'The Upper Elliot Formation, “the age of which is regarded as earliest Jurassic (202-197 Ma, Hettangian)” ([Sereno 2012](sereno2012), p. 11). 199.5 Ma here, the middle of that range.',
  sources: ['sereno2012'],
} as const;

export const MESOZOIC_FINDS = [
  {
    id: 'plateosaurus-trossingen',
    name: 'Plateosaurus at Trossingen',
    animal: 'Plateosaurus trossingensis, a basal sauropodomorph, and the bonebeds that hold it',
    lineage: 'sauropodomorphs',
    row: 'sauropodomorphs',
    when: {
      text: `The papers give no age in years; one names the Trossingen Formation “Norian” ([Regalado Fernández & Werneburg 2022](regaladoWerneburg2022), p. 778, a table). ${pbdbAge(216.5, 'Norian, 227.3–205.7 Ma,', 22683)}`,
      sources: ['regaladoWerneburg2022', 'pbdb'],
    },
    what: {
      text: '“The majority of the material, including dozens of partial to complete skeletons, stems from three localities: Trossingen and Halberstadt in Germany, and Frick in Switzerland”; at Trossingen, “two distinct Plateosaurus bonebeds, an upper and a lower bonebed, are present at Obere Mühle” ([Lallensack et al. 2021](lallensack2021), pp. 1, 2). “The Obere Mühle outcrop has been the most productive site in the Trossingen locality, where 65 skeletons have been excavated” ([Regalado Fernández & Werneburg 2022](regaladoWerneburg2022), p. 780).',
      sources: ['lallensack2021', 'regaladoWerneburg2022'],
    },
    size: {
      text: 'Neither paper gives a body length ([Lallensack et al. 2021](lallensack2021); [Regalado Fernández & Werneburg 2022](regaladoWerneburg2022)).',
      sources: ['lallensack2021', 'regaladoWerneburg2022'],
    },
    argued: {
      text: 'How the bonebed formed: “the completeness of the remains, and the lack of juveniles has been interpreted as evidence for in situ miring in mud” ([Lallensack et al. 2021](lallensack2021), p. 2); the lower bed “was initially interpreted as a synchronic deposit of animals. However, the current understanding of the Trossingen Formation indicates that this bed was probably a constant accumulation of carcasses through miring and transport down a river for hundreds of years” ([Regalado Fernández & Werneburg 2022](regaladoWerneburg2022), p. 771). How many species: “the analyzed skull material from the bonebeds of Frick, Trossingen, and Halberstadt bears no evidence for the presence of more than one species” ([Lallensack et al. 2021](lallensack2021), p. 1). Yet not every skeleton is Plateosaurus: one, “found in the lower dinosaur bone bed of the Obere Mühle … during an excavation in 1922”, is a new animal among the “more derived sauropodomorphs commonly referred to as massopodans”, Tuebingosaurus ([Regalado Fernández & Werneburg 2022](regaladoWerneburg2022), p. 771).',
      sources: ['lallensack2021', 'regaladoWerneburg2022'],
    },
    unread: {
      text: 'The study of the Trossingen beds’ taphonomy ([Schoch & Seegis 2014](doi:10.1007/s12549-014-0166-8)) and a redescription of the holotype ([Schaeffer 2024](doi:10.1080/14772019.2024.2335387)) could not be read.',
      sources: ['regaladoWerneburg2022'],
    },
    where: pbdb(
      'collection 22683, “Trossingen - Obere Mühle (lower)”, which it enters in the Löwenstein Formation where the papers say Trossingen Formation; the papers give no coordinates',
    ),
  },
  {
    id: 'lessemsaurus-ingentia',
    name: 'Ingentia and Lessemsaurus, the first giants',
    animal: 'Ingentia prima and Lessemsaurus sauropoides, lessemsaurid sauropodomorphs',
    lineage: 'sauropodomorphs',
    row: 'sauropodomorphs',
    when: {
      text: `Ingentia is of “late Norian–Rhaetian age”, the new Lessemsaurus bones “mid-Norian” ([Apaldetti et al. 2018](apaldetti2018), pp. 1227, 1228): “the first pulse towards gigantism in dinosaurs occurred over 30 Myr before the appearance of the first eusauropods” (p. 1227). ${pbdbAge(216.5, 'Norian, 227.3–205.7 Ma,', 176414)}`,
      sources: ['apaldetti2018', 'pbdb'],
    },
    what: {
      text: 'Ingentia’s holotype, PVSJ 1086: “Six articulated posterior cervical vertebrae (C5–C10), glenoid region of right scapula and right forelimb lacking all phalanges (except phalanx IV.1 and V.1–2; Fig. 1 and Supplementary Table 1)”, its bone with “thick zones of highly vascularized fibrolamellar bone, within a cyclical growth pattern” ([Apaldetti et al. 2018](apaldetti2018), p. 1227). Lessemsaurus’s new bones: “CRILAR PV-303: both partial scapulae lacking distal ends; CRILAR PV-302: left ilium, articulated ischia; PVL 6580: distal third of right femur” (p. 1228).',
      sources: ['apaldetti2018'],
    },
    size: {
      text: 'A range, not one figure, and indirect. The new Lessemsaurus bones “are larger than the holotype (for example, scapular proximodistal length: 80 cm; ilium anteroposterior length: 75 cm) and similar in size to that of Early Jurassic basal gravisaurians, whose body mass has been estimated in the range of 8–10 tonnes”, a regression suggesting “a body mass of over 7 tonnes for the specimen of Lessemsaurus represented by the ilium” ([Apaldetti et al. 2018](apaldetti2018), p. 1229); from the scapula, “for a scapula of 80, an average body mass of approximately 5 tons (5268 Kg) is predicted” (Supplementary §4). Earlier estimates from the type material were “~2 tonnes” (p. 1229).',
      sources: ['apaldetti2018'],
    },
    argued: {
      text: 'The masses rest on girdle bones, not on limb bones: the material “precludes the possibility of estimating the body size” from those ([Apaldetti et al. 2018](apaldetti2018), Supplementary §4).',
      sources: ['apaldetti2018'],
    },
    where: pbdb(
      'collection 176414, “Balde de Leyes (Norian, Quebrada del Barro)”, in Ingentia’s formation; the new Lessemsaurus bones are from the Los Colorados Formation, collection 56156, not drawn',
    ),
  },
  {
    id: 'coelophysis-ghost-ranch',
    name: 'Coelophysis at Ghost Ranch, and the cannibals that weren’t',
    animal: 'Coelophysis bauri, an early theropod',
    lineage: 'theropods',
    row: 'theropods',
    when: {
      text: '“an enormous bonebed composed of hundreds of skeletons of the early theropod Coelophysis bauri from the Upper Triassic (210 Myr old) Chinle Formation near Ghost Ranch in north-central New Mexico, USA” ([Nesbitt et al. 2006](nesbitt2006), first paragraph). 210 Ma here, the paper’s. The Paleobiology Database puts its quarry, collection 48422, in the Rhaetian, 205.7–201.4 Ma, which does not match: both are given.',
      sources: ['nesbitt2006', 'pbdb'],
    },
    what: {
      text: 'Two skeletons once read as cannibals: AMNH FR 7223, “a nearly complete adult skeleton (femoral length=209 mm) lying on its right side, with purported gut contents consisting of articulated vertebrae, an articulated leg (femoral length=130 mm) and various small bone fragments”, and the neotype AMNH FR 7224, “a nearly complete mediolaterally crushed skeleton (femoral length=203 mm) lying on its left side … The abdominal cavity contains disarticulated skeletal remains concentrated in the posterodorsal region”, with “left and right proximal ends of femora, a left ilium and a sacral vertebra within the stomach cavity” ([Nesbitt et al. 2006](nesbitt2006), pp. 611–614).',
      sources: ['nesbitt2006'],
    },
    size: {
      text: 'The femora above, 209 and 203 mm long, are the only measures the paper gives ([Nesbitt et al. 2006](nesbitt2006), pp. 611–614).',
      sources: ['nesbitt2006'],
    },
    argued: {
      text: 'Cannibalism, claimed and then disproved. An earlier reading “deduced, without specific justification, that these remains represent juveniles of Coelophysis and presented this as unequivocal evidence for dinosaurian cannibalism”; tested, “The results unequivocally show that the gut contents derive from early crocodylomorphs rather than juveniles of Coelophysis” ([Nesbitt et al. 2006](nesbitt2006), Abstract), the femora with “proximal condylar folds … found only in crocodylomorph archosaurs”, the histology “consistent with the stomach contents’ referral to Crocodylomorpha” (Fig. 2 legend). For AMNH FR 7223, “no evidence exists to unambiguously conclude that ‘stomach contents’ were preserved in this specimen’s abdominal cavity”. That leaves “just bite mark evidence and associated tooth crowns in the large theropod Majungatholus atopus … as the only compelling evidence for cannibalism out of the hundreds of known Mesozoic theropod dinosaurs” (pp. 611–614).',
      sources: ['nesbitt2006'],
    },
    where: pbdb(
      'collection 48422, “Ghost Ranch Quarry”, also called the Whitaker or Coelophysis Quarry; the paper gives no coordinates',
    ),
  },
  {
    id: 'heterodontosaurus',
    name: 'Heterodontosaurus, the tusked plant-eater',
    animal: 'Heterodontosaurus tucki, a heterodontosaurid ornithischian',
    lineage: 'ornithischians',
    row: 'ornithischians',
    when: UPPER_ELLIOT,
    what: {
      text: 'The skeleton SAM-PK-K1332, “a complete skull and nearly complete postcranial skeleton of which were discovered in 1966” ([Sereno 2012](sereno2012), p. 4), “in the Upper Elliot Formation (formerly Upper Red Beds) in the Transkei (Herschel) District of South Africa at a locality known as Voyizane (= Voisana)” (p. 16).',
      sources: ['sereno2012'],
    },
    size: {
      text: 'Its skull 115 mm and its femur 112 mm long, its body an estimated 1,080 mm, in the paper’s Table 3 ([Sereno 2012](sereno2012), p. 21).',
      sources: ['sereno2012'],
    },
    argued: {
      text: 'Its tusks: they “may be the product of sexual dimorphism …, although the rarity of reduced caniniform teeth among the many specimens … argues against this interpretation” ([Sereno 2012](sereno2012), p. 70); others favoured “alternative functions for the caniniforms, such as defense and occasional omnivory” (p. 187). Its place among the ornithischians: analyses put the heterodontosaurids “more advanced than Lesothosaurus and the armored thyreophorans”, beside one group or another, but “None of these hypotheses offers substantial character support” (p. 193).',
      sources: ['sereno2012'],
    },
    where: pbdb(
      'collection 85486, “Krommespruit, Voisana”, at the skeleton’s locality, Voyizane; the paper gives no coordinates',
    ),
  },
  {
    id: 'lesothosaurus',
    name: 'Lesothosaurus, a model early ornithischian',
    animal: 'Lesothosaurus diagnosticus, an early ornithischian',
    lineage: 'ornithischians',
    row: 'ornithischians',
    when: {
      text: `“the Early Jurassic taxon Lesothosaurus diagnosticus …, known on the basis of multiple specimens collected from the Upper Elliot and Clarens formations of South Africa and Lesotho” ([Porro, Witmer & Barrett 2015](porro2015Lesothosaurus), p. 2). ${UPPER_ELLIOT.text}`,
      sources: ['porro2015Lesothosaurus', 'sereno2012'],
    },
    what: {
      text: '“Two skulls (NHMUK PV RU B17 and NHMUK PV RU B23) from the Lower Jurassic Elliot Formation of Lesotho”, prepared digitally, since “no single specimen of Lesothosaurus preserves a skull that is complete, articulated and undistorted” ([Porro, Witmer & Barrett 2015](porro2015Lesothosaurus), p. 3). It “can serve as a useful model of the early ornithischian condition” (p. 2).',
      sources: ['porro2015Lesothosaurus'],
    },
    size: {
      text: 'The paper gives no body size; its orbit is “approximately 36% of basal skull length” ([Porro, Witmer & Barrett 2015](porro2015Lesothosaurus), p. 7).',
      sources: ['porro2015Lesothosaurus'],
    },
    argued: {
      text: 'A larger skull, MNHN LES 18, may be “a larger individual of Lesothosaurus diagnosticus. Alternatively, MNHN LES 18 could represent the skull of the larger ornithischian Stormbergia … however, the validity of this taxon is in doubt and there is evidence that it may, in fact, represent an adult Lesothosaurus” ([Porro, Witmer & Barrett 2015](porro2015Lesothosaurus), p. 36). If Pisanosaurus is not an ornithischian, “the oldest unambiguous record of the clade dates back to Lower Jurassic Laquintasaura and Lesothosaurus, which may be dated as Hettangian” ([Agnolín & Rozadilla 2018](agnolinRozadilla2018), p. 23).',
      sources: ['porro2015Lesothosaurus', 'agnolinRozadilla2018'],
    },
    where: pbdb(
      'collection 28570, “north flank, Likhoele Mountain (UCL)”, in the Upper Elliot Formation of Lesotho; the paper does not give the syntypes’ locality, so the point is not confirmed as theirs',
    ),
  },
  {
    id: 'dilophosaurus-kayenta',
    name: 'Dilophosaurus, redescribed',
    animal: 'Dilophosaurus wetherilli, a crested theropod of the Early Jurassic',
    lineage: 'theropods',
    row: 'theropods',
    when: {
      text: `“Silty Facies of the Kayenta Formation, Early Jurassic, Sinemurian–Pliensbachian … The UCMP material is from fairly low in section (∼10 m above the contact with the Moenave Formation) and potentially older than the TMM material” ([Marsh & Rowe 2020](marshRowe2020), p. 6), for which “Preliminary laser ablation ICP-MS detrital zircon U-Pb results indicate a date of 183.7 ± 2.7 Ma” (p. 23). ${stageAge(191.85, 'Sinemurian and Pliensbachian together', '199.5–184.2 Ma')}`,
      sources: ['marshRowe2020'],
    },
    what: {
      text: 'The holotype UCMP 37302, “Partial skull and postcranial skeleton”, “articulated in an opisthotonic position in the quarry” ([Marsh & Rowe 2020](marshRowe2020), p. 7), first shown to science by a Navajo man, Jesse Williams, “who had discovered the remains of a large dinosaur in 1940 near the now-famous dinosaur trackway site at Moenave, Arizona” (p. 1). Its crests: “The parasagittal nasolacrimal crests are uniquely constructed by a small ridge on the nasal process of the premaxilla, dorsoventrally expanded nasal, and tall lacrimal” (p. 1).',
      sources: ['marshRowe2020'],
    },
    size: {
      text: '“the largest animal known to have lived on land in North America during the Early Jurassic” ([Marsh & Rowe 2020](marshRowe2020), p. 1); the paper gives no body length.',
      sources: ['marshRowe2020'],
    },
    argued: {
      text: 'Its place: once “either as the largest coelophysoid or stem-averostran neotheropod” ([Marsh & Rowe 2020](marshRowe2020), p. 2), it is “not recovered as a ceratosaur or coelophysoid, but is instead a non-averostran neotheropod in a grade with other stem-averostrans such as Cryolophosaurus ellioti and Zupaysaurus rougieri. We did not recover a monophyletic ‘Dilophosauridae’” (p. 1). One species or more: “When all five specimens are included in an analysis, they form a monophyletic clade that supports the monotypy of the genus” (p. 1).',
      sources: ['marshRowe2020'],
    },
    where: pbdb(
      'collection 13409, “UCMP V4214, Moa Ave”, the holotype’s locality; the paper gives no coordinates',
    ),
  },
  {
    id: 'courtedoux-sauropod-trackways',
    name: 'Courtedoux: sauropods on a tidal flat',
    animal: 'Parabrontopodus trackways, their makers inferred to be diplodocid sauropods',
    lineage: 'sauropodomorphs',
    row: 'sauropodomorphs',
    traces: true,
    when: {
      text: `“Late Jurassic (Kimmeridgian) tidal-flat deposits of the Reuchenette Formation of NW Switzerland (Ajoie district, Canton Jura)” ([Sciscio et al. 2022](sciscio2022), p. 2), the track levels laid down “over a short time period (~40 ka), creating a time capsule of sauropod activity” (p. 1). ${pbdbAge(150.7, 'Late Kimmeridgian, 152.21–149.2 Ma,', 88123)}`,
      sources: ['sciscio2022', 'pbdb'],
    },
    what: {
      text: '“the 72 trackways available at the TCH site, across all stratigraphic levels” ([Sciscio et al. 2022](sciscio2022), p. 7), assigned to Parabrontopodus, “pes tracks of medium to large size (~40–90 cm in pes length, longer than wide)” (p. 3), found during the building of the “‘Transjurane Highway’ (Swiss federal Highway A16; ~2002–2011)” (p. 2).',
      sources: ['sciscio2022'],
    },
    size: {
      text: 'One level, 1060, “records the smallest footprint sizes … (av. 27 cm PL)” ([Sciscio et al. 2022](sciscio2022), p. 15).',
      sources: ['sciscio2022'],
    },
    argued: {
      text: 'Who made them is inferred, not known: Parabrontopodus is “commonly believed to have been made by diplodocid sauropods”, and “there is some debate as to whether Parabrontopodus and Breviparopus are synonymous” ([Sciscio et al. 2022](sciscio2022), p. 3). A trackway’s gauge varies within one trackway, which “illustrates this metric’s unreliability for ichnotaxonomical attribution” (p. 14); and of level 1060’s small prints, “it is worth considering if ontogenetic variation is partitioning these trackways” (p. 15).',
      sources: ['sciscio2022'],
    },
    unread: {
      text: 'The Skye lagoon trackways ([Brusatte et al. 2016](doi:10.1144/sjg2015-005)) could not be read; this better-documented site stands in.',
      sources: ['sciscio2022'],
    },
    where: {
      text: 'Its point is the tracksite’s, as the paper prints it, “47°24′13.7″N 7°01′21.6″E” ([Sciscio et al. 2022](sciscio2022), Fig. 1 caption, p. 2).',
      sources: ['sciscio2022'],
    },
  },
  {
    id: 'brachiosaurus-altithorax',
    name: 'Brachiosaurus, the holotype',
    animal: 'Brachiosaurus altithorax, a brachiosaurid sauropod, FMNH P 25107',
    lineage: 'sauropodomorphs',
    row: 'sauropodomorphs',
    when: {
      text: '“Occurrence and Distribution—Morrison Formation, North America (Colorado, Utah, Oklahoma). Age—Latest Jurassic (Kimmeridgian-Tithonian), 155.6-145.5 Mya” ([Taylor 2009](taylor2009), p. 798), for the species, not the quarry alone. 150.55 Ma here, the middle of that range. The Paleobiology Database puts the quarry, collection 56683, in the Brushy Basin Member, Kimmeridgian–Tithonian, 154.8–143.1 Ma.',
      sources: ['taylor2009', 'pbdb'],
    },
    what: {
      text: '“collected from the Grand River valley of western Colorado by the Field Columbian Museum paleontological expedition of 1900 under the leadership of Elmer S. Riggs”: “It comprises the last seven dorsal vertebrae, sacrum, the first two caudal vertebrae (one in very poor condition), left coracoid, right humerus, ilium and femur, fragmentary left ilium, and dorsal ribs. The type specimen does not contain any material from the skull, neck, anterior dorsal region, median or posterior parts of the tail, distal parts of the limbs or feet” ([Taylor 2009](taylor2009), p. 787).',
      sources: ['taylor2009'],
    },
    size: {
      text: 'Its humerus has a “length of 204 cm” ([Taylor 2009](taylor2009), p. 796); its mass, by Taylor, 28,688 kg, “82% of Paul’s 35000 kg” (p. 803).',
      sources: ['taylor2009'],
    },
    argued: {
      text: 'Young, though larger than its African cousin: “Even though it was overall a larger animal than the Giraffatitan lectotype, the Brachiosaurus holotype was probably immature, as its coracoids were not fused to its scapulae” ([Taylor 2009](taylor2009), p. 787). The African animal, long called Brachiosaurus too, is a genus of its own, Giraffatitan, the paper “reaffirming a monophyletic Brachiosauridae, although only one additional step is required for Giraffatitan to clade among somphospondylians to the exclusion of Brachiosaurus” (p. 787).',
      sources: ['taylor2009'],
    },
    where: pbdb(
      'collection 56683, “Riggs Quarry 13, Fruita (FMNH)”, in the Grand River valley the paper names',
    ),
  },
  {
    id: 'psittacosaurus',
    name: 'Psittacosaurus, countershaded',
    animal: 'Psittacosaurus sp., SMF R 4970, a ceratopsian ornithischian',
    lineage: 'ornithischians',
    row: 'ornithischians',
    when: {
      text: '“from the Early Cretaceous Jehol Biota” ([Vinther et al. 2016](vinther2016), Results ¶2); the paper gives no age in years. 122.7 Ma here, the age the Feathered animals story gives the same specimen, from the Paleobiology Database.',
      sources: ['vinther2016', 'pbdb'],
    },
    what: {
      text: '“tail filaments and extremely well preserved skin preservation as a compressed film outlining the body, superimposed on the skeleton” ([Vinther et al. 2016](vinther2016), Results ¶2). Its colours: “This Psittacosaurus was countershaded … with a light underbelly and tail, whereas the chest was more pigmented. Other patterns resemble disruptive camouflage, whereas the chin and jugal bosses on the face appear dark” (Summary), the pigment in “melanosome-shaped structures under the electron microscope (Figure S4)” (Results).',
      sources: ['vinther2016'],
    },
    argued: {
      text: '“It is debated, however, how melanosome shape correlates to melanin chemistry outside of mammals and birds” ([Vinther et al. 2016](vinther2016), Results). The authors read its shading as a sign of where it lived: “These studies suggest that Psittacosaurus sp. inhabited a closed habitat such as a forest with a relatively dense canopy” (Summary).',
      sources: ['vinther2016'],
    },
    elsewhere:
      'The Feathered animals story tells this specimen’s tail bristles, under the same id; this card tells its colours.',
    where: {
      text: 'Its place is the one the Feathered animals story gives the same specimen, western Liaoning, approximate: “The specimen has had a tumultuous history” ([Vinther et al. 2016](vinther2016), Results ¶2), and its exact locality is not known.',
      sources: ['vinther2016', 'pbdb'],
    },
  },
  {
    id: 'borealopelta',
    name: 'Borealopelta, the armoured “mummy”',
    animal: 'Borealopelta markmitchelli, a nodosaur, TMP 2011.033.0001',
    lineage: 'ornithischians',
    row: 'ornithischians',
    when: {
      text: '“Combined data from ammonite, palynological and foraminiferal biostratigraphy indicate an Early Albian age” ([Brown et al. 2020](brown2020), p. 4). The first paper says both “Wabiskaw Member, Clearwater Formation, Aptian stage” and “The hosting rock is the Albian-aged Wabiskaw Member” ([Brown et al. 2017](brown2017), pp. 2514, 2515); the Paleobiology Database says Aptian, 121.4–113.2 Ma. Neither paper gives an age in years: 113.2 Ma here, the Albian’s base on the ICS chart.',
      sources: ['brown2020', 'brown2017', 'pbdb'],
    },
    what: {
      text: '“an articulated specimen preserving the head, neck, most of the trunk and sacrum, a complete right and a partial left forelimb and manus, partial pes … In situ osteoderms and nearly complete soft tissue integument” ([Brown et al. 2017](brown2017), p. 2514), whose carcass “arrived at the seabed on its back” (p. 2515), its colour read as “Reddish-brown coloration and crypsis in the form of countershading” (Highlights). Its last meal: “plant material dominated by leaf tissue (88%) …. The leaf fraction is dominated (85%) by leptosporangiate ferns” ([Brown et al. 2020](brown2020), p. 1), with “significant (6%) charcoal” that “may represent the dietary use of recently burned conifer forest undergoing fern succession” (p. 2), eaten “mid-growing season, probably in late spring to mid-summer” (p. 17).',
      sources: ['brown2017', 'brown2020'],
    },
    size: {
      text: '“With an estimated body mass exceeding 1,300 kg”; its preparation took “more than 7,000 hours” ([Brown et al. 2017](brown2017), p. 2514).',
      sources: ['brown2017'],
    },
    argued: {
      text: 'The meal is one moment: “the data represent a single brief event, probably of the order of hours, and at the end of one individual animal’s life” ([Brown et al. 2020](brown2020), p. 16). That its countershading shows predators hunted it is the authors’ inference ([Brown et al. 2017](brown2017), Summary).',
      sources: ['brown2020', 'brown2017'],
    },
    where: {
      text: 'Its point is the mine’s, from the paper’s UTM coordinates, “12 U; 478 446 m E; 6,315,224 m N, WGS84” ([Brown et al. 2020](brown2020), p. 4), 56.980° N, 111.355° W; the Paleobiology Database’s point for collection 194481, at 56.747° N, 111.374° W, is not used.',
      sources: ['brown2020', 'pbdb'],
    },
  },
] as const satisfies readonly DinosaurFind[];
