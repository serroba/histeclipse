/**
 * The road to mammals' finds from the Late Triassic on (#1759): Brasilodon and Riograndia with a
 * second jaw joint beside the first, Morganucodon and Kuehneotherium with two, Hadrocodium with
 * the mammal joint and its ear still on the jaw, Liaoconodon with its ear held by cartilage, and
 * the free middle ears of Sinobaatar and Arboroharamiya; Teinolophos, a monotreme, its ear
 * unknown. The last part of `SYNAPSID_FINDS`, kept in a file of its own for length: see
 * `finds.ts`. Pure.
 */

import type { SynapsidFind } from './finds';
import { pbdb, pbdbAge, stageAge } from './places';

/** Linha São Luiz, Faxinal do Soturno, as Soares et al. give it. */
const LINHA_SAO_LUIZ =
  'the Linha São Luiz outcrop, at the coordinates [Soares et al. (2011)](soares2011) give for it, 29°33′29″ S, 53°26′55″ W (p. 332)';

/** Brasilodon's rocks' date, for the finds of Linha São Luiz. */
const LINHA_SAO_LUIZ_DATE =
  '“Available radiometric data indicated a 225.42 ± 0.37 Ma age (Norian, Late Triassic) for the rocks of the upper portion of the Candelária Sequence” ([Cabreira et al. 2022](cabreira2022), Materials)';

/** The Glamorgan fissures' jaws: Gill et al.'s sentence on both taxa. */
const BOTH_JOINTS =
  '“In addition to the apomorphic mammalian jaw joint, both taxa retain the plesiomorphic articular-quadrate jaw joint, as indicated by a well-developed postdentary trough …, thus indicating that the postdentary bones still functioned as part of the jaw joint, rather than being incorporated into a definitive mammalian middle ear (DMME) as in modern mammals” ([Gill et al. 2014](gill2014), MS ll. 61–65)';

/** Pontalun's place. */
const PONTALUN = {
  text: 'Its point is the Paleobiology Database’s collection 46118, “Pontalun Quarry (St. Bride’s Island)”, south of Bridgend; the jaws are from its fissures: “All from Pontalun 3 fissure, except f and g from Pontalun 1 fissure” ([Gill et al. 2014](gill2014), MS ll. 611–612).',
  sources: ['pbdb', 'gill2014'],
} as const;

export const CYNODONT_FINDS = [
  {
    id: 'brasilodon',
    name: 'Brasilodon, the mammaliaforms’ nearest kin',
    animal: 'Brasilodon quadrangularis, a small probainognathian cynodont, with Brasilitherium',
    stage: 'double',
    sure: 'stated',
    row: 'cynodonts',
    jaw: {
      text: 'A double joint, described in a specimen once called Brasilitherium: “The quadrate-articular joint is fully developed and functional, with a secondary and incipiently developed joint between dentary and squamosal in specimen UFRGS PV0760T” ([Bonaparte et al. 2005](bonaparte2005), p. 40), a specimen they list under Brasilitherium (p. 33). [Cabreira et al. (2022)](cabreira2022) treat the two as one species, and of Brasilodon say: “Besides bearing contact between the posterior process of the dentary and the squamosal, no dentary condyle is present in Brasilodon” (Discussion).',
      sources: ['bonaparte2005', 'cabreira2022'],
    },
    when: {
      text: `${LINHA_SAO_LUIZ_DATE}. 225.42 Ma here.`,
      sources: ['cabreira2022'],
    },
    what: {
      text: '“New discoveries of articulated skulls and lower jaws of Brasilodon and Brasilitherium” ([Bonaparte et al. 2005](bonaparte2005), p. 25); and three young jaws that “reveal ordered and timed replacement of deciduous by adult teeth” ([Cabreira et al. 2022](cabreira2022), Abstract).',
      sources: ['bonaparte2005', 'cabreira2022'],
    },
    size: {
      text: '“around 20 cm from head to tail”, its basal skull length “between 20 and 55 mm at distinct ontogenetic stages” ([Cabreira et al. 2022](cabreira2022), Materials).',
      sources: ['cabreira2022'],
    },
    argued: {
      text: 'One species or two: see the disputes. And warm-bodied, perhaps: its enamel “suggests that, as in the case of extant mammals, this extinct species would have probably sustained higher metabolic rates than reptiles” ([Cabreira et al. 2022](cabreira2022), Abstract).',
      sources: ['cabreira2022'],
    },
    where: {
      text: `Its point is ${LINHA_SAO_LUIZ}, where “The specimens come from the Linha São Luiz site, Municipality of Faxinal do Soturno” ([Cabreira et al. 2022](cabreira2022), Materials).`,
      sources: ['soares2011', 'cabreira2022'],
    },
  },
  {
    id: 'riograndia',
    name: 'Riograndia',
    animal: 'Riograndia guaibensis, a small tritheledontid cynodont',
    stage: 'double',
    sure: 'inferred',
    row: 'cynodonts',
    jaw: {
      text: 'Inferred, the paper hedging: “it seems that Riograndia presents the same condition of other tritheledontids … and Brasilitherium …, that is the articular process of the dentary in contact with the squamosal, instead of the surangular, as in most eucynodonts” ([Soares et al. 2011](soares2011), p. 347), while “the surangular, angular, articular and prearticular compose a fragile unity, lodge in the postdentary trough” (p. 347).',
      sources: ['soares2011'],
    },
    when: {
      text: `“‘Caturrita Formation’ (Santa Maria 2 Sequence), Norian age” ([Soares et al. 2011](soares2011), p. 332), no number. At Linha São Luiz, another paper gives ${LINHA_SAO_LUIZ_DATE}. 225.42 Ma here, that date.`,
      sources: ['soares2011', 'cabreira2022'],
    },
    what: {
      text: '“The new materials include four well-preserved skulls with teeth and several mandibular specimens with teeth, two of them with the postdentary bones preserved” ([Soares et al. 2011](soares2011), p. 330).',
      sources: ['soares2011'],
    },
    size: {
      text: 'Its fauna is of “small tetrapods, which are less than 15 cm length” ([Soares et al. 2011](soares2011), p. 329); no number for Riograndia itself.',
      sources: ['soares2011'],
    },
    argued: {
      text: 'Its place among the cynodonts: one study made it “the most basal taxon within Tritheledontidae”, another “the most basal taxon of the monophyletic Ictidosauria Clade” ([Soares et al. 2011](soares2011), p. 331).',
      sources: ['soares2011'],
    },
    where: {
      text: `Its point is ${LINHA_SAO_LUIZ}, where “This taxon occurs predominantly”; its holotype is from another outcrop, Sesmaria do Pinhal 1 (p. 331).`,
      sources: ['soares2011'],
    },
  },
  {
    id: 'morganucodon',
    name: 'Morganucodon in the Welsh fissures',
    animal: 'Morganucodon watsoni, one of the earliest mammaliaforms',
    stage: 'double',
    sure: 'stated',
    row: 'mammaliaforms',
    jaw: {
      text: `${BOTH_JOINTS}. “In these transitional taxa, the primitive but nonetheless functioning Q-A joint coexists, side by side, with the derived D-SQ articulation” ([Luo 2011](luo2011), p. 360).`,
      sources: ['gill2014', 'luo2011'],
    },
    when: {
      text: '“on a small landmass present during the Early Jurassic marine transgression (Hettangian–Early Sinemurian, ca. 200 mya), in what is now Glamorgan, South Wales” ([Gill et al. 2014](gill2014), MS ll. 59–61). 200 Ma here.',
      sources: ['gill2014'],
    },
    what: {
      text: 'Jaws, scanned: “Morganucodon mandibular specimens were scanned using synchrotron radiation X-ray tomographic microscopy (SRXTM)” ([Gill et al. 2014](gill2014), MS ll. 301–302). “Morganucodon possessed comparatively more forceful and robust jaws and consumed ‘harder’ prey, comparable to extant small-bodied mammals that eat significant amounts of coleopterans” (MS ll. 38–40).',
      sources: ['gill2014'],
    },
    size: {
      text: '“The linear dimensions (canine to condyle) of the mandibles are 17.5 mm and 20.0 mm for Morganucodon and Kuehneotherium respectively” ([Gill et al. 2014](gill2014), MS ll. 332–333).',
      sources: ['gill2014'],
    },
    argued: {
      text: 'Warm-blooded or not: Morganucodon and Kuehneotherium “had maximum lifespans considerably longer than comparably sized living mammals, but similar to those of reptiles, and so they likely had reptilian-level basal metabolic rates” ([Newham et al. 2020](newham2020), p. 1), though “Morganucodon had blood flow rates intermediate between living mammals and reptiles” (p. 1).',
      sources: ['newham2020'],
    },
    where: PONTALUN,
  },
  {
    id: 'kuehneotherium',
    name: 'Kuehneotherium, beside Morganucodon',
    animal: 'Kuehneotherium praecursoris, an early mammaliaform with its molar cusps in a triangle',
    stage: 'double',
    sure: 'stated',
    row: 'mammaliaforms',
    jaw: {
      text: `${BOTH_JOINTS}; “Kuehneotherium does not possess a robust condyle as in Morganucodon” (MS l. 101).`,
      sources: ['gill2014'],
    },
    when: {
      text: 'From the same fissures as Morganucodon: “Kuehneotherium is of a similar age and size” ([Gill et al. 2014](gill2014), MS l. 57). 200 Ma here.',
      sources: ['gill2014'],
    },
    what: {
      text: 'Jaws and teeth only, “There is no skull material for Kuehneotherium” ([Gill et al. 2014](gill2014), MS l. 357), with “advanced molars, with cusps arranged in an obtuse-triangle pattern” (MS ll. 65–67). It “ingested a diet comparable to extant mixed feeders and specialists on ‘soft’ prey such as lepidopterans” (MS ll. 40–41).',
      sources: ['gill2014'],
    },
    size: {
      text: 'Its mandible is 20.0 mm from canine to condyle ([Gill et al. 2014](gill2014), MS ll. 332–333).',
      sources: ['gill2014'],
    },
    argued: {
      text: 'Two diets side by side, against the usual view: “In contrast to the prevailing view, this pattern suggests that lineage splitting during the earliest stages of mammalian evolution was associated with ecomorphological specialization and niche partitioning” ([Gill et al. 2014](gill2014), MS ll. 44–46).',
      sources: ['gill2014'],
    },
    where: PONTALUN,
  },
  {
    id: 'hadrocodium',
    name: 'Hadrocodium, its ear read again',
    animal: 'Hadrocodium wui, a tiny stem mammaliaform, holotype IVPP 8275',
    stage: 'mammal-joint',
    sure: 'stated',
    row: 'mammaliaforms',
    jaw: {
      text: '“The fully developed dentary condyle is preserved on the right mandible, but broken on the left mandible” ([Luo et al. 2022](luo2022), p. 97), and “This new CT study has revealed that the middle ear elements were still attached to the postdentary trough in H. wui” (p. 111).',
      sources: ['luo2022'],
    },
    when: {
      text: '“estimated to be Early Jurassic in age (Sinemurian, about 195 million years) by faunal correlation” ([Luo et al. 2022](luo2022), p. 96). 195 Ma here.',
      sources: ['luo2022'],
    },
    what: {
      text: 'The holotype, “a nearly complete skull” ([Luo et al. 2022](luo2022), p. 96), “dentally and osteologically mature and capable of independent feeding” (p. 95): “It is not a juvenile of an existing mammaliaform taxon of the same fauna” (p. 111).',
      sources: ['luo2022'],
    },
    size: {
      text: '“Measured at 12 mm in skull length, it approaches the size range of the smallest-known mammals from the Cenozoic” ([Luo et al. 2022](luo2022), p. 96).',
      sources: ['luo2022'],
    },
    argued: {
      text: 'Superseded by its own authors: its first description read a free middle ear, now withdrawn: “Thus, Hadrocodium is similar to other mammaliaforms in retaining a mandibular middle ear, contrary to our earlier interpretation” ([Luo et al. 2022](luo2022), p. 95); “This new revelation by CT scanning necessitates a major revision” (p. 99).',
      sources: ['luo2022'],
    },
    unread: {
      text: 'The 2001 description, which read the free ear, could not be read: its reading is known here only from the 2022 correction ([Luo et al. 2022](luo2022)).',
      sources: ['luo2022'],
    },
    where: {
      text: 'Its point is the Paleobiology Database’s collection 137354, set at the town of Lufeng; the paper gives “Dadi Locality, Lufeng Basin, Yunnan Province, China” ([Luo et al. 2022](luo2022), p. 96), and no coordinates.',
      sources: ['pbdb', 'luo2022'],
    },
  },
  {
    id: 'arboroharamiya',
    name: 'Arboroharamiya, a haramiyidan',
    animal: 'Arboroharamiya jenkinsi, a haramiyidan, holotype STM33-9',
    stage: 'free',
    sure: 'inferred',
    row: 'crown-mammals',
    jaw: {
      text: 'Inferred from the jaw, the paper hedging: “It is clear that there is no groove in this area for the Meckel’s cartilage or any postdentary elements” ([Meng et al. 2014](meng2014), p. 5); “Lack of the postdentary trough suggests formation of the definitive mammalian middle ear” (p. 36).',
      sources: ['meng2014'],
    },
    when: {
      text: `The paper read gives no age or place. ${pbdbAge(160.2, 'Late Bathonian to Early Kimmeridgian, 168.2–152.21 Ma,', 91265)}`,
      sources: ['meng2014', 'pbdb'],
    },
    what: {
      text: 'The holotype, “preserved as two parts of a split slab” ([Meng et al. 2014](meng2014), p. 3): both lower jaws and loose teeth, while “The skull is not preserved except for fragments of the maxilla associated with the upper teeth” (p. 3).',
      sources: ['meng2014'],
    },
    size: {
      text: '“The left dentary measures 31 mm (30 mm for the right one) from the anterior edge of the incisor alveolus to the posterior border of the mandibular condyle” ([Meng et al. 2014](meng2014), p. 4).',
      sources: ['meng2014'],
    },
    argued: {
      text: 'Inside the mammals or outside: “One places the clade containing haramiyidans and multituberculates within the Mammalia and the other separates haramiyidans from multituberculates and places the former outside of the Mammalia” ([Meng et al. 2014](meng2014), p. 1); tip dating finds “euharamiyidans fall within or near the crown-clade, whereas Haramiyavia + Thomasia fall outside” ([King & Beck 2020](kingBeck2020), p. 6).',
      sources: ['meng2014', 'kingBeck2020'],
    },
    unread: {
      text: 'Its first description, in Nature in 2013, could not be read: [Meng et al. (2014)](meng2014), which redescribes its jaws and teeth, stands in.',
      sources: ['meng2014'],
    },
    where: pbdb(
      'collection 91265, “Mutoudeng”, in Qinglong county, Hebei, set at a nearby landmark, its place and its age both the database’s',
    ),
  },
  {
    id: 'liaoconodon',
    name: 'Liaoconodon, its ear held by cartilage',
    animal: 'Liaoconodon hui, a eutriconodont, holotype IVPP V16051',
    stage: 'cartilage',
    sure: 'stated',
    row: 'crown-mammals',
    jaw: {
      text: '“postdentary bones detached from dentary to form auditory bones but still in contact with ossified Meckel’s cartilage” ([Mao et al. 2021](mao2021), Fig. 3 caption); “the transitional middle ear of Liaoconodon is most primitive in that the malleus and ectotympanic have long anterior processes that are still in contact with the ossified Meckel’s cartilage; thus, hearing and chewing functions were not completely separated” (Discussion).',
      sources: ['mao2021'],
    },
    when: {
      text: `The paper read places it among the “Early Cretaceous Jehol mammals” ([Mao et al. 2021](mao2021), title) and gives no age. ${pbdbAge(117.3, 'Aptian, 121.4–113.2 Ma,', 129475)}`,
      sources: ['mao2021', 'pbdb'],
    },
    what: {
      text: 'Its ear, from the holotype, scanned: “The CT-rendered middle ear of Liaoconodon from the holotype (IVPP V16051) … represents previously unpublished data” ([Mao et al. 2021](mao2021), Materials and methods).',
      sources: ['mao2021'],
    },
    argued: {
      text: 'An old joint shared: “the auditory bones of Liaoconodon, Origolestes and S. pani display some shared primitive features, such as the braced hinge incudomalleolar joint, an incomplete ectotympanic, and presence of the surangular” ([Mao et al. 2021](mao2021), Discussion).',
      sources: ['mao2021'],
    },
    unread: {
      text: 'Its first description, [Meng, Wang & Li 2011](doi:10.1038/nature09921), could not be read: [Mao et al. (2021)](mao2021) stands in for its ear.',
      sources: ['mao2021'],
    },
    where: pbdb(
      'collection 129475, “Xiao-tai-zi, La-ma-dong, Jianchang”, set at a nearby landmark, its place and its age both the database’s: the paper read gives neither',
    ),
  },
  {
    id: 'sinobaatar-pani',
    name: 'Sinobaatar pani, a free middle ear',
    animal: 'Sinobaatar pani, a Jehol multituberculate, holotype BPMC 0051',
    stage: 'free',
    sure: 'stated',
    row: 'crown-mammals',
    jaw: {
      text: '“The definitive mammalian middle ear of S. pani is further derived, in having some features similar to those of extant mammals but still more primitive than the latter in several aspects” ([Mao et al. 2021](mao2021), Discussion); “The auditory bones include both pairs of the mallei and ectotympanic, one stapes and one incus” (Results).',
      sources: ['mao2021'],
    },
    when: {
      text: `“Early Cretaceous (Aptian)” ([Mao et al. 2021](mao2021), Systematic paleontology). ${stageAge(117.3, 'Aptian', '121.4–113.2 Ma')}`,
      sources: ['mao2021', 'ics'],
    },
    what: {
      text: '“The holotype specimen preserves the ectotympanic, malleus-surangular unit, incus and stapes, together with hyoid bones” ([Mao et al. 2021](mao2021), Introduction), in “a gracile skeleton with a long tail (possibly arboreal)” (Diagnosis).',
      sources: ['mao2021'],
    },
    argued: {
      text: 'Free on its own line: “The derived features of S. pani, such as development of the manubrium, must be interpreted as a result of convergent evolution to those of extant mammals” ([Mao et al. 2021](mao2021), Discussion), a reading that rests, as the paper says, on “the assumption that the DMME evolved independently in monotremes, therians and multituberculates” (Discussion).',
      sources: ['mao2021'],
    },
    where: {
      text: 'Its point is the town the paper names, “Dapingfang, Chaoyang City, Liaoning Province, China; Jiufotang Formation” ([Mao et al. 2021](mao2021), Systematic paleontology), from OpenStreetMap: the paper gives no coordinates, and the Paleobiology Database has no collection for it.',
      sources: ['mao2021', 'openStreetMap'],
    },
  },
  {
    id: 'teinolophos',
    name: 'Teinolophos, an early monotreme',
    animal: 'Teinolophos trusleri, a tiny monotreme known from one jaw, holotype MSC 148',
    stage: 'unknown',
    sure: 'unknown',
    row: 'monotremes',
    jaw: {
      text: 'The paper read describes the jaw’s condyle and a molar, not the ear bones or a trough for them ([Rich et al. 2001](rich2001), p. 114).',
      sources: ['rich2001'],
    },
    when: {
      text: `“the Early Cretaceous (Aptian) Strzelecki Group of southern Victoria, Australia” ([Rich et al. 2001](rich2001), p. 113). ${stageAge(117.3, 'Aptian', '121.4–113.2 Ma')} The Paleobiology Database puts its collection 51961 earlier, in the Late Barremian, 125.77–121.4 Ma.`,
      sources: ['rich2001', 'ics', 'pbdb'],
    },
    what: {
      text: '“Left mandible fragment significantly crushed but preserving the condyle, base of ascending ramus, angular process, and the penultimate molar” ([Rich et al. 2001](rich2001), p. 114).',
      sources: ['rich2001'],
    },
    size: {
      text: 'Its molar is 1.3 mm long ([Rich et al. 2001](rich2001), p. 114), the animal “Distinguished from other monotremes by markedly smaller size” (p. 114).',
      sources: ['rich2001'],
    },
    argued: {
      text: 'First read as another kind of mammal, by “a critical misidentification of the cusp in the posterolingual region of the tooth as the metaconid rather than the hypoconulid” ([Rich et al. 2001](rich2001), p. 113); now “a persuasive case that T. trusleri belongs within the monotremes” (p. 117), though “the assignment of T. trusleri to the Steropodontidae must be regarded as provisional” (p. 117).',
      sources: ['rich2001'],
    },
    unread: {
      text: 'The paper that reads its jaw for the ear, [Rowe et al. 2008](doi:10.1073/pnas.0706385105), could not be read, so its stage is left unknown.',
      sources: ['rich2001'],
    },
    where: pbdb(
      'collection 51961, “Flat Rocks, Bunurong Marine Park”, west of Inverloch: the paper gives no coordinates',
    ),
  },
] as const satisfies readonly SynapsidFind[];
