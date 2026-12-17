/**
 * Flight, four times' Cretaceous finds (#1763): Hamipterus's eggs and embryos; Confuciusornis and
 * Microraptor, read here only for their flight, their feathers told by the Feathered animals
 * story; a wasp in Kachin amber with its flight muscles; and the last pterosaurs, the giant
 * Quetzalcoatlus and Alcione, just before the end-Cretaceous. The third part of `FLIGHT_FINDS`:
 * see `finds.ts`. Pure.
 */

import type { FlightFind } from './finds';
import { pbdb, pbdbAge, stageAge } from './places';

/** The birds' story is told in full elsewhere. */
const FEATHERED_ANIMALS =
  'The Feathered animals story tells its feathers; this card tells only its flight.';

export const CRETACEOUS_FINDS = [
  {
    id: 'hamipterus-eggs-embryos',
    name: 'Hamipterus: hundreds of eggs, and embryos',
    animal: 'Hamipterus tianshanensis, a pterosaur',
    stage: 'one-finger',
    row: 'pterosaurs',
    wing: {
      text: 'In the egg the wing was still forming: “wing elements show ossified shafts but still unformed articulations” ([Wang et al. 2017](wang2017Hamipterus), p. 1197).',
      sources: ['wang2017Hamipterus'],
    },
    flew: {
      text: 'The adults flew; whether the hatchlings could is argued. Not yet: “newborns were likely to move around but were not able to fly, leading to the hypothesis that Hamipterus might have been less precocious than advocated for flying reptiles in general … and probably needed some parental care” ([Wang et al. 2017](wang2017Hamipterus), p. 1200). At once: the embryos “probably represent a mid-term stage of development”, which gives “new support for the idea of super-precocial flight ability in pterosaurs” ([Unwin & Deeming 2019](unwinDeeming2019), Discussion).',
      sources: ['wang2017Hamipterus', 'unwinDeeming2019'],
    },
    when: {
      text: `“a Lower Cretaceous site in China” ([Wang et al. 2017](wang2017Hamipterus), p. 1197). ${pbdbAge(134.8, 'Valanginian, 137.05–132.6 Ma', 58103)}`,
      sources: ['wang2017Hamipterus', 'pbdb'],
    },
    what: {
      text: '“a sandstone block (3.28 m2) that yielded 215 eggs, but up to 300 may be present”; “Internal content could be observed in 42 eggs … 16 had embryonic remains (38% of the sample)”; the eggs were soft, “all are deformed to a certain extent, which indicate their pliable nature” ([Wang et al. 2017](wang2017Hamipterus), p. 1197).',
      sources: ['wang2017Hamipterus'],
    },
    size: {
      text: 'One embryo has “a complete lower jaw (~16.89 mm long)”; “No teeth were found in any of the embryos” ([Wang et al. 2017](wang2017Hamipterus), p. 1197).',
      sources: ['wang2017Hamipterus'],
    },
    argued: {
      text: 'Colonies? [Wang et al. 2017](wang2017Hamipterus) read “colonial nesting behavior and potential nesting site fidelity” ([Wang et al. 2017](wang2017Hamipterus), p. 1197); [Unwin & Deeming 2019](unwinDeeming2019) suggest the site “may have attracted Hamipterus … because it provided a suitable substrate … a better analogy might be turtle nesting sites” ([Unwin & Deeming 2019](unwinDeeming2019), Discussion).',
      sources: ['wang2017Hamipterus', 'unwinDeeming2019'],
    },
    unread: {
      text: 'Its first description, [Wang et al. 2014](doi:10.1016/j.cub.2014.04.054), which gives the site’s age, could not be read.',
      sources: ['wang2017Hamipterus'],
    },
    where: pbdb('collection 58103, in the Turpan-Hami Basin; the paper gives no coordinates'),
  },
  {
    id: 'confuciusornis-flight',
    name: 'Confuciusornis: could it flap?',
    animal: 'Confuciusornis sanctus, an early bird',
    stage: 'feathers',
    row: 'birds',
    wing: {
      text: '“The propatagium of Confuciusornis was extensive, stretching from shoulder to wrist as in modern birds” ([Falk et al. 2016](falk2016), p. 3); “the wing shape is much broader and rounder than previously suggested” (p. 5), its aspect ratio “between 6.4 (including tertial feathers) and 7.7 (excluding tertial feathers)” (p. 6).',
      sources: ['falk2016'],
    },
    flew: {
      text: 'Argued, both ways in the disputes; its laser-fluorescence study finds “an arboreal bird with the capacity for short-term (non-migratory) flight” ([Falk et al. 2016](falk2016), p. 1).',
      sources: ['falk2016'],
    },
    when: {
      text: 'Argued: some dates put its beds in the latest Jurassic, other radiometric work about 124 million years ago, in the Early Cretaceous ([Chiappe et al. 1999](chiappe1999)). 124 Ma here, as in the Feathered animals story.',
      sources: ['chiappe1999'],
    },
    what: {
      text: 'Two specimens, “IVPP V13168, and IVPP V13156” ([Falk et al. 2016](falk2016), p. 3), their soft tissue lit by laser fluorescence.',
      sources: ['falk2016'],
    },
    elsewhere: FEATHERED_ANIMALS,
    where: {
      text: 'Placed at Sihetun, as the Feathered animals story places Confuciusornis; this paper gives only “the Early Cretaceous Jehol Biota in northeastern China” ([Falk et al. 2016](falk2016), p. 1).',
      sources: ['falk2016', 'chiappe1999'],
    },
  },
  {
    id: 'microraptor',
    name: 'Microraptor, four wings to glide',
    animal: 'Microraptor gui, a four-winged dromaeosaurid',
    stage: 'feathers',
    row: 'birds',
    wing: {
      text: 'Feathered wings on its arms and legs: “This dinosaur possessed elongated arm, leg and tail feathers … resurrected an older idea that paravian flight passed through a four-winged (‘tetrapteryx’) phase” ([Dyke et al. 2013](dyke2013), p. 2), “the Early Cretaceous five-winged paravian Microraptor” (p. 1).',
      sources: ['dyke2013'],
    },
    flew: {
      text: 'In its model, a glider: “most stable when gliding at high-lift coefficients” ([Dyke et al. 2013](dyke2013), p. 1), leaping “from moderate heights (ca. 20–30 m), consistent with tree sizes in the Jehol podocarp forest” (p. 3). At stable points, legs down glided better, a “glide ratio 4.7 (:1)” against 2.8 with legs sprawled, though overall it “performed best with the sprawled-leg configuration for all values of speed-specific aerodynamic force coefficient” (p. 2). Another study finds it could take off from the ground: with Archaeopteryx it is “estimated to have achieved take-off speeds across all permutations” ([Dececchi et al. 2020](dececchi2020), p. 10).',
      sources: ['dyke2013', 'dececchi2020'],
    },
    when: {
      text: `“Early Cretaceous” ([Dyke et al. 2013](dyke2013), p. 1). ${stageAge(117.3, 'Aptian', '121.4–113.2 Ma')} As in the Feathered animals story.`,
      sources: ['dyke2013', 'ics'],
    },
    what: {
      text: 'The model was built on the holotype IVPP V13352 and on a specimen “(Beijing Museum of Natural History, BMNHC PH881) referred to Microraptor” ([Dyke et al. 2013](dyke2013), p. 6, Fig. 5): the specimen the Feathered animals story’s card is about.',
      sources: ['dyke2013'],
    },
    argued: {
      text: 'Gliding first, or flapping from the ground: both ways in the disputes. One test “can’t reject” wing-assisted running “in large winged, small-bodied taxa like Microraptor and Archaeopteryx” ([Dececchi et al. 2016](dececchi2016), p. 1).',
      sources: ['dececchi2016'],
    },
    elsewhere: FEATHERED_ANIMALS,
    where: pbdb('collection 55426, Qianyang, as in the Feathered animals story'),
  },
  {
    id: 'prosphex-anthophilos',
    name: 'Prosphex, a wasp with its flight muscles in amber',
    animal: 'Prosphex anthophilos, a stinging wasp',
    stage: 'body-wall',
    row: 'insects',
    wing: {
      text: '“macropterous, with forewing venation complete” ([Grimaldi et al. 2019](grimaldi2019), p. 3).',
      sources: ['grimaldi2019'],
    },
    flew: {
      text: 'Its flight muscles are kept: “Computed tomography (CT) scans reveal even internal organs and tissues preserved with fidelity, the striations and positions of the dorsoventral and longitudinal flight muscles” ([Grimaldi et al. 2019](grimaldi2019), p. 6). A queen ant in amber of the same age has them too: “on both sides of the thoracic oesophagus, there are also distinctive remnants of flight muscles” ([Zhuang et al. 2022](zhuang2022), p. 4).',
      sources: ['grimaldi2019', 'zhuang2022'],
    },
    when: {
      text: '“mid-Cretaceous Burmese amber, 100 mya” ([Grimaldi et al. 2019](grimaldi2019), p. 1), “ca. 100 million years old based on U-Pb isotope dating” (p. 8). 100 Ma here, the paper’s.',
      sources: ['grimaldi2019'],
    },
    what: {
      text: 'The holotype AMNH Bu-KL18-31, a new genus “in the lineage that contains the ants, bees, and other stinging wasps” ([Grimaldi et al. 2019](grimaldi2019), p. 1).',
      sources: ['grimaldi2019'],
    },
    size: {
      text: '“body length ca. 4.3 mm, excluding antennae” ([Grimaldi et al. 2019](grimaldi2019), p. 3). The ant’s head is 492.6 μm long, its mesosoma 829.1 μm and its gaster 1084.2 μm ([Zhuang et al. 2022](zhuang2022), p. 4).',
      sources: ['grimaldi2019', 'zhuang2022'],
    },
    ethics: {
      text: 'Kachin amber is mined in hazardous conditions and its trade is tied to armed conflict in Myanmar; the Society of Vertebrate Paleontology asks journals to publish only amber acquired before that conflict. This piece “was among several hundred pieces that were acquired by the AMNH from Burmese amber dealers” ([Grimaldi et al. 2019](grimaldi2019), p. 8); when, its paper does not say. Others answer that the society’s suggestions would hamper palaeontology’s practice and ethics ([Haug et al. 2020](haug2020)).',
      sources: ['svp2020', 'haug2020', 'grimaldi2019'],
    },
    where: {
      text: 'Placed at the Hukawng Valley’s amber mines, the Paleobiology Database’s collection 111688. The plate model has no place for it when it lived: where this part of Myanmar lay then is itself argued.',
      sources: ['pbdb', 'paleodem'],
    },
  },
  {
    id: 'quetzalcoatlus-giants-launch',
    name: 'Quetzalcoatlus and the giants: could they fly?',
    animal: 'Quetzalcoatlus northropi, an azhdarchid pterosaur',
    stage: 'one-finger',
    row: 'pterosaurs',
    wing: {
      text: 'Known from one wing: “Q. northropi is only known from a complete, 544 mm long left humerus and other fragmentary components of the same wing” ([Witton & Habib 2010](wittonHabib2010), p. 2).',
      sources: ['wittonHabib2010'],
    },
    flew: {
      text: 'Argued; this paper says yes: “Pterosaur bone strength and flap-gliding performance demonstrate that giant pterosaur anatomy was capable of generating sufficient lift and thrust for powered flight … giant pterosaurs were not flightless” ([Witton & Habib 2010](wittonHabib2010), p. 1). The other side, and how it took off, in the disputes.',
      sources: ['wittonHabib2010'],
    },
    when: {
      text: `“late Maastrichtian”, from “the Javelina Formation of Texas” ([Longrich et al. 2018](longrich2018), p. 29). ${pbdbAge(69.1, 'Maastrichtian, 72.2–66 Ma', 85190)}`,
      sources: ['longrich2018', 'pbdb'],
    },
    what: {
      text: 'A humerus and parts of the same wing ([Witton & Habib 2010](wittonHabib2010), p. 2); another giant, Hatzegopteryx, was of much the same size: “When the distortion of the humerus is corrected for, the actual anteroposterior diaphysis dimension measures 80 mm, a figure matching that of Q. northropi and an indication that the two taxa were of very similar size” (p. 3).',
      sources: ['wittonHabib2010'],
    },
    size: {
      text: '“10–11 m wingspans and masses of 200–250 kg are the most reliable upper estimates of known pterosaur size” ([Witton & Habib 2010](wittonHabib2010), p. 1).',
      sources: ['wittonHabib2010'],
    },
    unread: {
      text: 'Its first description, [Lawson 1975](doi:10.1126/science.187.4180.947), and the monograph on it, [Andres & Langston 2021](doi:10.1080/02724634.2021.1907587), could not be read: later papers stand in.',
      sources: ['wittonHabib2010'],
    },
    where: pbdb('collection 85190, TMM 41047 at Tornillo Flat'),
  },
  {
    id: 'alcione-elainus',
    name: 'Alcione and the last pterosaurs',
    animal: 'Alcione elainus, a nyctosaurid pterosaur',
    stage: 'one-finger',
    row: 'pterosaurs',
    wing: {
      text: 'A short wing: its forearm “is short and robust … 128% the length of the humerus in the type; the antebrachium of Nyctosaurus is 170%–184%” ([Longrich et al. 2018](longrich2018), p. 14).',
      sources: ['longrich2018'],
    },
    flew: {
      text: '“The abbreviated distal wing elements in Alcione indicate a specialized flight style … Alcione may have been adapted for relatively fast flapping flight compared to other nyctosaurids. Alternatively, reductions in wingspan might represent an adaptation to underwater feeding, i.e., plunge diving” ([Longrich et al. 2018](longrich2018), p. 14).',
      sources: ['longrich2018'],
    },
    when: {
      text: '“carbon and oxygen isotope chemostratigraphy constrain Couche III to the latest Maastrichtian, within approximately 1 Ma of the K-Pg boundary” ([Longrich et al. 2018](longrich2018), p. 4). 66.5 Ma here: half a million years before that boundary, 66.0 Ma on the ICS chart.',
      sources: ['longrich2018', 'ics'],
    },
    what: {
      text: 'The holotype FSAC-OB 2, a “partial skeleton including humerus, sternum, scapulocoracoid, and femur”, from the “Middle Couche III; Sidi Daoui, Khouribga Province, Morocco” ([Longrich et al. 2018](longrich2018), p. 10), one of “a minimum of 7 species, including 1 species of Pteranodontidae, 3 species of Nyctosauridae, and 3 species of Azhdarchidae” (p. 4).',
      sources: ['longrich2018'],
    },
    size: {
      text: '“Alcione humeri average 93 mm (n = 12) long and reach a maximum of 102 mm” ([Longrich et al. 2018](longrich2018), p. 16).',
      sources: ['longrich2018'],
    },
    argued: {
      text: 'A slow fade or a sudden end? The older view: “Only a single family, Azhdarchidae, is definitively known from the late Maastrichtian, suggesting a gradual decline in diversity in the Late Cretaceous”; this paper: “These patterns suggest an abrupt mass extinction of pterosaurs at the K-Pg boundary” ([Longrich et al. 2018](longrich2018), p. 1). The paper was republished to correct its figures, some scale bars among them ([Longrich et al. 2018, correction](longrich2018Correction)).',
      sources: ['longrich2018', 'longrich2018Correction'],
    },
    where: pbdb('collection 193774, Sidi Daoui, middle Couche III; the paper gives no coordinates'),
  },
] as const satisfies readonly FlightFind[];
