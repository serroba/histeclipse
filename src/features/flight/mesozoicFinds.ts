/**
 * Flight, four times' Triassic and Jurassic finds (#1763): the lagerpetids, the pterosaurs'
 * nearest kin, without wings; the first pterosaurs of the Alps; Jeholopterus's wing membrane, the
 * anurognathids' pycnofibres, Darwinopterus, the Dark Wing and a landing at Crayssac; Yi and
 * Ambopteryx, dinosaurs that stretched skin on a rod of bone and glided, a dead end; and
 * Archaeopteryx's wing bones. The second part of `FLIGHT_FINDS`: see `finds.ts`. Pure.
 */

import type { FlightFind } from './finds';
import { pbdb, pbdbAge, stageAge } from './places';

/** The birds' story is told in full elsewhere. */
const FEATHERED_ANIMALS =
  'The Feathered animals story tells its feathers; this card tells only its flight.';

export const MESOZOIC_FINDS = [
  {
    id: 'lagerpetids-pterosaur-kin',
    name: 'Lagerpetids, the pterosaurs’ nearest kin',
    animal:
      'Lagerpetidae, small running reptiles: Lagerpeton, Ixalerpeton, Dromomeron, Kongonaphon',
    stage: 'kin',
    row: 'lagerpetids',
    wing: {
      text: 'No wings: “Lagerpetid girdles and limbs lack features correlated with the flying behaviour of pterosaurs, for example, a hypertrophied deltopectoral crest of the humerus and wing digit of the manus” ([Ezcurra et al. 2020](ezcurra2020), p. 449).',
      sources: ['ezcurra2020'],
    },
    flew: {
      text: 'No: “a group of cursorial, non-volant dinosaur precursors” ([Ezcurra et al. 2020](ezcurra2020), p. 445). Yet their brains had “intermediate features between those of pterosaurs and other Triassic archosauriforms and may have paved the way towards the origin of active flight in pterosaurs” (p. 449).',
      sources: ['ezcurra2020'],
    },
    when: {
      text: '“the oldest lagerpetids come from 237-million-year-old rocks, near the Ladinian–Carnian boundary” ([Ezcurra et al. 2020](ezcurra2020), p. 449). 237 Ma here, the paper’s, at the beds of Lagerpeton.',
      sources: ['ezcurra2020'],
    },
    what: {
      text: '“small to medium-sized (usually less than 1 m long), gracile and cursorial reptiles” ([Ezcurra et al. 2020](ezcurra2020), p. 446), from “Middle–Upper Triassic rocks of South and North America and Madagascar” (p. 446); their “strongly recurved manual claws” suggest “the forelimbs had functions other than ground-dwelling locomotion, such as climbing or acquisition of prey” (p. 449).',
      sources: ['ezcurra2020'],
    },
    argued: {
      text: 'Lagerpetids “are the sister group of pterosaurs” ([Ezcurra et al. 2020](ezcurra2020), p. 445): “A minimum of 33 synapomorphies distributed across the skeleton provide strong support for the Lagerpetidae and Pterosauria clade (= Pterosauromorpha)” (p. 448). The older placements cost more: “44 extra steps are required to place them as non-archosaurian archosauriforms and 64 steps to force their placement as sister taxon to Tanystropheidae” (p. 448). No later paper dissenting was read.',
      sources: ['ezcurra2020'],
    },
    where: pbdb(
      'collection 13271, the Chañares River, Lagerpeton’s, one of the several sites the paper names; the paper gives no coordinates',
    ),
  },
  {
    id: 'seazzadactylus-venieri',
    name: 'Seazzadactylus and the first pterosaurs of the Alps',
    animal: 'Seazzadactylus venieri, a Triassic pterosaur',
    stage: 'one-finger',
    row: 'pterosaurs',
    wing: {
      text: 'The long finger the wing hung from: “Wing phalanx 3 is the longest and wing phalanx 1 the shortest … the proximal part of wing phalanx 1 is enlarged and bear a robust extensor tendon process” ([Dalla Vecchia 2019](dallaVecchia2019), pp. 37–38).',
      sources: ['dallaVecchia2019'],
    },
    flew: {
      text: 'The paper does not discuss its flight; it is read as a flier by the pterosaurs’ body plan, a “forelimb with pteroid bone and hypertrophied fourth digit supporting a membranous wing” ([Ezcurra et al. 2020](ezcurra2020), p. 445).',
      sources: ['dallaVecchia2019', 'ezcurra2020'],
    },
    when: {
      text: `“Dolomia di Forni Formation (Alaunian 3- Sevatian, middle-upper Norian)” ([Dalla Vecchia 2019](dallaVecchia2019), p. 7); “Late Triassic (Norian) pterosaurs are the oldest ones found to date” (p. 1). ${pbdbAge(216.5, 'Norian, 227.3–205.7 Ma', 205840)}`,
      sources: ['dallaVecchia2019', 'pbdb'],
    },
    what: {
      text: 'The holotype MFSN 21545, “a disarticulated partial skeleton preserving skull elements, both mandibular rami with teeth, the ossified hyoid elements, part of the cervical, dorsal and sacral vertebral column, most of the pectoral girdle and forelimbs and part of the pelvic girdles with hind limbs” ([Dalla Vecchia 2019](dallaVecchia2019), p. 5).',
      sources: ['dallaVecchia2019'],
    },
    size: {
      text: '“The left maxilla is complete and is 33.2 mm long” ([Dalla Vecchia 2019](dallaVecchia2019), p. 9); “MFSN 21545 was not a juvenile, but probably was still growing when it died” (p. 42). The paper gives no wingspan.',
      sources: ['dallaVecchia2019'],
    },
    argued: {
      text: 'What counts as Eudimorphodon, the first Triassic pterosaur named: multicusped teeth “can no longer be considered a diagnostic feature of Eudimorphodon” ([Dalla Vecchia 2019](dallaVecchia2019), p. 2). Seazzadactylus’s own group is left unnamed, “because the Bremer values for the nodes within it are low” (p. 50). Kellner’s side of the argument over Triassic pterosaurs’ growth could not be read.',
      sources: ['dallaVecchia2019'],
    },
    where: pbdb('collection 205840, Seazza Brook; the paper gives no coordinates'),
  },
  {
    id: 'jeholopterus-wing-membrane',
    name: 'Jeholopterus, its wing membrane in layers',
    animal: 'Jeholopterus ningchengensis, an anurognathid pterosaur',
    stage: 'one-finger',
    row: 'pterosaurs',
    wing: {
      text: 'The membrane itself: “The actinopatagium extends from the wing finger to the articulation between the humerus and the forearm, and shows the presence of at least three layers containing actinofibrils” ([Kellner et al. 2010](kellner2010), Abstract), fibres whose “thickness … varies, averaging around 0.1 mm” (Description); “the wing membrane is attached to the body until reaching the ankle” (Conclusions).',
      sources: ['kellner2010'],
    },
    flew: {
      text: '“the configuration observed in Jeholopterus might have allowed subtle changes in the membrane tension during flight, resulting in more control of flight movements” ([Kellner et al. 2010](kellner2010), Abstract).',
      sources: ['kellner2010'],
    },
    when: {
      text: `Argued: “The age of those strata is controversial, with some authors regarding them as having been formed as early as the Middle Jurassic … while others provide evidence for a younger age (Late Jurassic–Early Cretaceous)” ([Kellner et al. 2010](kellner2010), Introduction). ${pbdbAge(163.4, 'Early Callovian, 165.3–161.5 Ma', 27891)} Daohugou’s age is in the disputes.`,
      sources: ['kellner2010', 'pbdb'],
    },
    what: {
      text: 'The holotype IVPP V12705, “an almost complete skeleton” ([Kellner et al. 2010](kellner2010), Introduction): “except for the tail, all bone elements are present” (Description). And a body covering: “A well-developed integumental covering formed by fibres (here named pycnofibres) that are thicker than the actinofibrils is present” (Abstract).',
      sources: ['kellner2010'],
    },
    size: {
      text: '“a rather large anurognathid with a wing span of 90 cm …” ([Kellner et al. 2010](kellner2010), Introduction), after its first description, which was not read.',
      sources: ['kellner2010'],
    },
    argued: {
      text: 'How far the wing reached: Peters “argued that the wing membrane in the Chinese taxon did not reach the ankle but extended only to the elbow”; [Kellner et al. 2010](kellner2010) answer that the tenopatagium “extends up to the ankle” (Discussion).',
      sources: ['kellner2010'],
    },
    where: pbdb('collection 27891, Daohugou, whose point is “stated in text”'),
  },
  {
    id: 'anurognathid-pycnofibres',
    name: 'Anurognathids with branched pycnofibres',
    animal: 'Two anurognathid pterosaurs, NJU–57003 and CAGS–Z070',
    stage: 'one-finger',
    row: 'pterosaurs',
    wing: {
      text: 'Fibres on the wing itself: type 4 “occurs on the wing membrane of both specimens … tufts of curved filaments” ([Yang et al. 2019](yang2019), accepted manuscript pp. 5–6), and “actinofibrils are observed only in the posterior portion of the uropatagium in CAGS–Z070” (p. 4).',
      sources: ['yang2019'],
    },
    flew: {
      text: 'The covering may have served flight: it “might have functioned in streamlining the body surface in order to reduce drag during flight” ([Yang et al. 2019](yang2019), accepted manuscript p. 11).',
      sources: ['yang2019'],
    },
    when: {
      text: '“Middle–Late Jurassic Yanliao Biota (ca. 165–160 Mya)” ([Yang et al. 2019](yang2019), accepted manuscript p. 4). 162.5 Ma here, the middle of that range.',
      sources: ['yang2019'],
    },
    what: {
      text: '“Pycnofibres are categorized here into four types” ([Yang et al. 2019](yang2019), accepted manuscript p. 5): type 1 “comprises curved monofilaments that are 3.5–12.8 mm long and 70–430 μm wide”; type 3 “occurs around the head of CAGS–Z070”, with “short lateral branches that diverge from the central filament near the midpoint” (p. 5).',
      sources: ['yang2019'],
    },
    argued: {
      text: 'Feathers or not: both ways in the disputes. The authors’ own caution: “This confirms that feather-like structures arose in the Early or Middle Triassic”, then “We present these modelling data with caution” ([Yang et al. 2019](yang2019), accepted manuscript p. 10).',
      sources: ['yang2019'],
    },
    where: pbdb(
      'collection 91265, Mutoudeng, where NJU–57003 was found; CAGS–Z070 is from Daohugou, collection 27891',
    ),
  },
  {
    id: 'darwinopterus-modularis',
    name: 'Darwinopterus, a pterodactyloid head on a long-tailed body',
    animal: 'Darwinopterus modularis, a monofenestratan pterosaur',
    stage: 'one-finger',
    row: 'pterosaurs',
    wing: {
      text: 'A membrane between the legs too: the basal condition is “a fifth toe consisting of two elongate phalanges that supported a flight membrane (cruropatagium) stretched between the hind limbs” ([Lü et al. 2010](lu2010), Introduction), and in Darwinopterus “the fifth toe consists of two elongate phalanges … as in all basal pterosaurs” (Description).',
      sources: ['lu2010'],
    },
    flew: {
      text: '“we suggest that Darwinopterus may have been an aerial predator” ([Lü et al. 2010](lu2010), Discussion).',
      sources: ['lu2010'],
    },
    when: {
      text: `“Middle Jurassic” ([Lü et al. 2010](lu2010), Abstract), at “Linglengta, Jianchang County, Liaoning Province; Tiaojishan Formation” (Systematic palaeontology). ${pbdbAge(160.2, 'Late Bathonian–Early Kimmeridgian, 168.2–152.21 Ma', 92421)}`,
      sources: ['lu2010', 'pbdb'],
    },
    what: {
      text: 'A mosaic: “the skull and neck are typically pterodactyloid … while the remainder of the skeleton is almost completely plesiomorphic” ([Lü et al. 2010](lu2010), Abstract), in the holotype ZMNH M8782 and others. Eggs were preserved with a female, ZMNH M8802, which [Unwin & Deeming 2019](unwinDeeming2019) read as “Two eggs preserved in association with a specimen of Darwinopterus modularis (ZMNH M8802)” (Discussion); its describing paper could not be read, so no count is claimed from it.',
      sources: ['lu2010', 'unwinDeeming2019'],
    },
    size: {
      text: '“skull lengths of 0.14–0.19 m and forelimb lengths of 0.34–0.46 m” ([Lü et al. 2010](lu2010), Description).',
      sources: ['lu2010'],
    },
    argued: {
      text: 'Was the mosaic real? Coded by its head and neck only, it falls “within Pterodactyloidea, as a sister taxon to Ornithocheiroidea”; without them, “within basal pterosaurs as a sister taxon to Rhamphorhynchidae” ([Lü et al. 2010](lu2010), Discussion). Not a forgery: “Preparation … confirms that these fossils are genuine and not composited forgeries” (Description).',
      sources: ['lu2010'],
    },
    unread: {
      text: 'The paper describing the eggs, [Lü et al. 2011](doi:10.1126/science.1197323), could not be read.',
      sources: ['unwinDeeming2019'],
    },
    where: pbdb(
      'collection 92421, Daxishan, Linglongta, whose point is “stated in text”; the paper spells the place Linglengta',
    ),
  },
  {
    id: 'yi-qi',
    name: 'Yi qi, a dinosaur with bat-like wings',
    animal: 'Yi qi, a scansoriopterygid theropod',
    stage: 'rod',
    glider: true,
    row: 'scansoriopterygids',
    wing: {
      text: '“a long rod-like bone extending from each wrist, and patches of membranous tissue preserved between the rod-like bones and the manual digits” ([Xu et al. 2015](xu2015), p. 70), a “styliform element” (p. 71). “Analogous features are unknown in any dinosaur but occur in various flying and gliding tetrapods, suggesting the intriguing possibility that Yi had membranous aerodynamic surfaces totally different from the archetypal feathered wings of birds and their closest relatives” (p. 70).',
      sources: ['xu2015'],
    },
    flew: {
      text: 'A glider, a poor one: its describers allow that “Yi may have been capable of flapping flight or only of gliding … There are some indications that Yi may have relied more on gliding than on flapping” ([Xu et al. 2015](xu2015), p. 73); tested, it was “highly unlikely to have any form of powered flight … limited gliding abilities” ([Dececchi et al. 2020](dececchi2020), p. 1).',
      sources: ['xu2015', 'dececchi2020'],
    },
    when: {
      text: `“Callovian–Oxfordian stage” ([Xu et al. 2015](xu2015), p. 70). ${stageAge(160.05, 'Callovian and the Oxfordian', '165.3–154.8 Ma')}`,
      sources: ['xu2015', 'ics'],
    },
    what: {
      text: 'STM 31-2, “an articulated partial skeleton with associated soft tissue preserved on a slab and counter slab. The specimen was collected by a local farmer, but its provenance and authenticity have been confirmed by multiple lines of evidence” ([Xu et al. 2015](xu2015), p. 70); with “large stiff filamentous feathers of an unusual type on both the forelimb and hindlimb” (p. 70).',
      sources: ['xu2015'],
    },
    size: {
      text: '“body mass is estimated to be approximately 380 g” ([Xu et al. 2015](xu2015), p. 70); its forelimb feathers 35–60 mm long, its hindlimb feathers “up to 60 mm long” (p. 71).',
      sources: ['xu2015'],
    },
    argued: {
      text: 'The membrane read again: “Enhanced white light and LSF images do not reveal the parallel striations reported by [Xu et al. (2015)](xu2015)”, the membranes “covered with closely spaced, elongate feather filaments” ([Dececchi et al. 2020](dececchi2020), p. 10). Its branch: its “phylogenetic position within Pennaraptora is uncertain” (p. 1).',
      sources: ['dececchi2020'],
    },
    where: pbdb('collection 168798, Mutoudeng'),
  },
  {
    id: 'ambopteryx',
    name: 'Ambopteryx, the second membrane-winged dinosaur',
    animal: 'Ambopteryx longibrachium, a scansoriopterygid theropod',
    stage: 'rod',
    glider: true,
    row: 'scansoriopterygids',
    wing: {
      text: 'Skin “stretched between elongate fingers that form a potential membranous wing” ([Dececchi et al. 2020](dececchi2020), p. 1), a shorter rod than Yi’s: “Ambopteryx showing a more developed proximal limb region with the styliform representing only 32% of forelimb length … as opposed to 42% in Yi, the total forelimbs are similarly elongated (both 4.65x femur length)” (p. 2).',
      sources: ['dececchi2020'],
    },
    flew: {
      text: 'A glider at best: “In Ambopteryx the minimum take-off speed is 2.3–3.9 times top sprint speed” ([Dececchi et al. 2020](dececchi2020), p. 10).',
      sources: ['dececchi2020'],
    },
    when: {
      text: `From “coeval rocks” to Yi’s ([Dececchi et al. 2020](dececchi2020), p. 1). ${pbdbAge(152.3, 'Late Jurassic, 161.5–143.1 Ma', 103743)}`,
      sources: ['dececchi2020', 'pbdb'],
    },
    what: {
      text: '“In Ambopteryx … the antebrachium is preserved but the carpal regions are either missing (left side) or poorly preserved (right side)” ([Dececchi et al. 2020](dececchi2020), p. 4).',
      sources: ['dececchi2020'],
    },
    size: {
      text: 'Masses tried from 0.23 to 0.38 kg ([Dececchi et al. 2020](dececchi2020), p. 9, Table 2).',
      sources: ['dececchi2020'],
    },
    argued: {
      text: 'A dead end: “Scansoriopterygids therefore appear to have been a failed experimental lineage of early arboreal gliders unable to compete with the rapidly evolving mammalian gliders and avialan fliers of the time” ([Dececchi et al. 2020](dececchi2020), p. 14); “Currently there are no definitive scansoriopterygids outside the latest Middle-earliest Late Jurassic Yanliao biota. This implies a short duration for this lineage” (p. 13).',
      sources: ['dececchi2020'],
    },
    unread: {
      text: 'Its describing paper, [Wang et al. 2019](doi:10.1038/s41586-019-1137-z), could not be read: a later study stands in.',
      sources: ['dececchi2020'],
    },
    where: pbdb('collection 103743, Wubaiding Village; its own paper’s locality could not be read'),
  },
  {
    id: 'archaeopteryx-flight',
    name: 'Archaeopteryx, wing bones built for flapping',
    animal: 'Archaeopteryx, an early bird',
    stage: 'feathers',
    row: 'birds',
    wing: {
      text: 'Feathers on the arm, as in all birds: their wings “share a uniform fundamental architecture, with pinnate flight feathers as the key component” ([Xu et al. 2015](xu2015), p. 70). Its arm bones read by synchrotron, in three specimens, the fifth, “the smallest Archaeopteryx specimen known” ([Voeten et al. 2018](voeten2018), p. 5), the seventh and the ninth (p. 6).',
      sources: ['xu2015', 'voeten2018'],
    },
    flew: {
      text: 'Flapping, in short bursts: “the architecture of Archaeopteryx’s wing bones consistently exhibits a combination of cross-sectional geometric properties uniquely shared with volant birds, particularly those occasionally utilising short-distance flapping … This unexpected outcome implies that avian powered flight must have originated before the latest Jurassic” ([Voeten et al. 2018](voeten2018), p. 1), grouped “with short or burst flyers” (p. 5).',
      sources: ['voeten2018'],
    },
    when: {
      text: '“from the Late Jurassic of Germany” ([Voeten et al. 2018](voeten2018), p. 1), “recovered from the Solnhofen Plattenkalk” (p. 6). 150 Ma here, birds’ “first appearance in the latest Jurassic (Archaeopteryx, ca. 150 Ma)” ([Clapham & Karr 2012](claphamKarr2012), p. 10928).',
      sources: ['voeten2018', 'claphamKarr2012'],
    },
    what: {
      text: 'The humerus and ulna of three skeletons, of “the oldest potentially free-flying avialian known” ([Voeten et al. 2018](voeten2018), p. 2).',
      sources: ['voeten2018'],
    },
    size: {
      text: 'The three specimens’ masses reconstructed at “158, 254 and 456 g” ([Voeten et al. 2018](voeten2018), p. 3).',
      sources: ['voeten2018'],
    },
    argued: {
      text: '“Earlier conclusions that Archaeopteryx was capable of active flight have not received universal support, largely because three skeletomorphological conditions considered essential for a functional avian flight stroke (ossified, keeled sternum; supracoracoideal “pully” arrangement; glenohumeral tolerance permitting supradorsal humeral abduction) were not yet present in Archaeopteryx” ([Voeten et al. 2018](voeten2018), p. 5). Both ways in the disputes.',
      sources: ['voeten2018'],
    },
    elsewhere: FEATHERED_ANIMALS,
    where: pbdb(
      'collection 29012, Solnhofen: the formation’s point, as the paper names the Solnhofen Plattenkalk, not the quarries',
    ),
  },
  {
    id: 'rhamphorhynchus-dark-wing',
    name: 'Rhamphorhynchus: the “Dark Wing” and the ankle',
    animal: 'Rhamphorhynchus, a long-tailed pterosaur',
    stage: 'one-finger',
    row: 'pterosaurs',
    wing: {
      text: 'The Dark Wing, JME SOS 4784: “Arguably the only specimen of Rhamphorhynchus that preserves the proximal portion of the wing in association with the hind limb … the proximal portion of the left wing is complete and demonstrates that the membrane curved sharply caudally on approaching the body to attach by the ankle” ([Elgin, Hone & Frey 2011](elgin2011), p. 103).',
      sources: ['elgin2011'],
    },
    flew: {
      text: 'Its wing keeps its living tissue: it “allows for ultra−violet light to pick out muscle facia and a vascular system within the wing itself” ([Elgin, Hone & Frey 2011](elgin2011), p. 103).',
      sources: ['elgin2011'],
    },
    when: {
      text: `“Eichstätt region (Upper Jurassic), Germany” ([Elgin, Hone & Frey 2011](elgin2011), p. 104); the paper gives no stage. ${pbdbAge(147.1, 'Early Tithonian, 149.2–145.06 Ma', 29012)}`,
      sources: ['elgin2011', 'pbdb'],
    },
    what: {
      text: 'Two wings of 1882 began the argument: “in 1882 Zittel and Marsh each independently published on different exceptionally preserved fossils of Rhamphorhynchus” ([Elgin, Hone & Frey 2011](elgin2011), p. 101). The Zittel wing “is an isolated wing with no trace of the body” (p. 102).',
      sources: ['elgin2011'],
    },
    argued: {
      text: 'A narrow wing or one to the ankle? Padian held that Rhamphorhynchus fossils “clearly show that the hind limb was free of the wing and that the wing extended no further back along the body wall than the pelvis” (quoted by [Elgin, Hone & Frey 2011](elgin2011), p. 102). [Elgin, Hone & Frey](elgin2011) find “the trailing edge of the wing extended down to the lower leg or ankle in all specimens where the brachiopatagium is completely preserved”, the other readings “based on several specimens where the wing membrane is either incomplete or has undergone post−mortem contraction” (p. 99).',
      sources: ['elgin2011'],
    },
    where: pbdb(
      'collection 29012, Solnhofen: the formation’s point, not the Dark Wing’s own quarry, which the paper does not give',
    ),
  },
  {
    id: 'crayssac-landing-trackway',
    name: 'Crayssac: a pterosaur lands',
    animal: 'A small pterodactyloid pterosaur, known from its trackway',
    stage: 'one-finger',
    row: 'pterosaurs',
    wing: {
      text: 'Its maker is known from its feet: the pes prints “lack the fifth digit and are therefore pterodactyloid”, made by “a small pterodactyloid (pes length approx. 5 cm)” ([Mazin et al. 2009](mazin2009), Results).',
      sources: ['mazin2009'],
    },
    flew: {
      text: '“The trackway shows that pterosaurs stalled to land, a reflection of their highly developed capacity for flight control and manoeuverability” ([Mazin et al. 2009](mazin2009), Abstract).',
      sources: ['mazin2009'],
    },
    when: {
      text: `“Lower Tithonian” ([Mazin et al. 2009](mazin2009), Introduction). ${pbdbAge(147.1, 'Early Tithonian, 149.2–145.06 Ma', 94549)}`,
      sources: ['mazin2009', 'pbdb'],
    },
    what: {
      text: '“The individual landed on both hind feet in parallel fashion, dragged its toes slightly as it left the track, landed again almost immediately … then placed its forelimbs on the ground … and then began to walk off normally” ([Mazin et al. 2009](mazin2009), Abstract): the trackway CR01.02, “preserved in place in the museum-quarry at Crayssac” (Results).',
      sources: ['mazin2009'],
    },
    argued: {
      text: 'The track “generally confirms” earlier predictions that pterodactyloids landed on two feet, “although it differs in some details”, “without eliminating other possibilities” ([Mazin et al. 2009](mazin2009), Conclusions). On take-off it is silent: “none of the several dozen extended trackways … so far provides any indication how these animals took off” (Conclusions).',
      sources: ['mazin2009'],
    },
    where: pbdb('collection 94549, the Crayssac quarries, set “estimated from map”'),
  },
] as const satisfies readonly FlightFind[];
