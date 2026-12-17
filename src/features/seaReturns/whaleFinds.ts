/**
 * Back to the water's whales (#1753), from Indohyus, their nearest known relative, through the
 * four-legged whales of Pakistan, India and Peru, to the basilosaurids of Wadi Al Hitan, fully at
 * sea. A part of `SEA_FINDS`,
 * kept in a file of its own for length: see `finds.ts`. Pure.
 */

import type { SeaFind } from './finds';
import { pbdb } from './places';

export const WHALE_FINDS = [
  {
    id: 'pakicetus',
    name: 'Pakicetus, the first whales',
    animal: 'Pakicetids, Pakicetus attocki among them: the first whales',
    stage: 'land',
    row: 'whales',
    sea: {
      text: 'Argued, so the more cautious stage. To its finders a wader, not a swimmer: “The position of the eyes, osteosclerosis of the limb bones, sedimentological data, and stable isotope data are consistent, and all suggest that pakicetids were waders in shallow freshwater” ([Thewissen et al. 2009](thewissen2009), p. 278); “it is not likely that these waters were sufficiently deep for pakicetids to swim” ([Bajpai et al. 2009](bajpai2009), p. 675). Others list Pakicetus as “Semiaquatic”, swimming by “Quadrupedal paddling with caudal stabilization” ([Gingerich et al. 2019](gingerich2019), Table 8, p. 49). See below the figure.',
      sources: ['thewissen2009', 'bajpai2009', 'gingerich2019'],
    },
    when: {
      text: '“approximately 50 million years old (middle Eocene)” ([Thewissen et al. 2009](thewissen2009), p. 277); 48 Ma for Pakicetus attocki ([Gingerich et al. 2019](gingerich2019), Table 8, p. 49); “Late early Eocene and early middle Eocene” ([Gingerich et al. 2009](gingerich2009), p. 2). 50 Ma here.',
      sources: ['thewissen2009', 'gingerich2019', 'gingerich2009'],
    },
    what: {
      text: 'Composite skeletons only: “skeletons of pakicetids are composites based on bones from a number of different individuals, identified based on their size, their similarity to other primitive whales, the chemical composition of the bones, and the relative abundance at their locality”. “The largest collection of pakicetid fossils is known from the Kala Chitta Hills of Northern Pakistan, from a site called H-GSP Locality 62. This locality is a bone bed” (p. 277).',
      sources: ['thewissen2009'],
    },
    size: {
      text: '“The largest pakicetids were similar in size to a wolf” (p. 675).',
      sources: ['bajpai2009'],
    },
    unread: {
      text: 'The paper on their skeletons, [Thewissen et al. (2001)](doi:10.1038/35095005), whose title calls them terrestrial cetaceans, and the first description of Pakicetus, in Science in 1983, could not be read here; two later reviews by the same group stand in.',
      sources: ['thewissen2009'],
    },
    where: pbdb('for H-GSP Locality 62'),
  },
  {
    id: 'ambulocetus',
    name: 'Ambulocetus, the walking and swimming whale',
    animal: 'Ambulocetus natans, an ambulocetid whale',
    stage: 'both',
    row: 'whales',
    sea: {
      text: '“These whales were large and crocodile-like, and lived amphibiously” ([Bajpai et al. 2009](bajpai2009), p. 675). Its skeleton “had a large pelvis that supported the animal as it walked on land, but the tail and hind limbs were used during swimming”; “river otters swim with their hind limbs and tail, and it is likely that Ambulocetus did the same” ([Thewissen et al. 2009](thewissen2009), pp. 280, 279).',
      sources: ['bajpai2009', 'thewissen2009'],
    },
    when: {
      text: '“Ambulocetid fossils are approximately 49 million years old (middle Eocene)” (p. 279). 49 Ma here.',
      sources: ['thewissen2009'],
    },
    what: {
      text: '“a relatively complete skeleton of Ambulocetus natans … The bones of one individual were found together, partly articulated. This skeleton includes the skull and the vertebral column, one forelimb and parts of both hind limbs. Only a few tail vertebrae have been discovered”, with “five fingers in the hand and four toes in the foot. The feet are much larger than the hands” (p. 279): the skeleton H-GSP 18507 (Fig. 15). “Ambulocetus fossils have only been found in rocks that were formed in a shallow sea, possibly in a coastal swamp or forest” (p. 280).',
      sources: ['thewissen2009'],
    },
    size: {
      text: '“roughly the size of a large male sea lion” (p. 279).',
      sources: ['thewissen2009'],
    },
    argued: {
      text: 'Salt water or fresh: “Stable isotope data indicate that Ambulocetus lived in environments that were partly freshwater, possibly implying that they were near a river mouth” (p. 280).',
      sources: ['thewissen2009'],
    },
    unread: {
      text: 'Its describing paper, in Science in 1994, could not be read here; two later reviews by its finders’ group stand in.',
      sources: ['thewissen2009'],
    },
    where: pbdb('for H-GSP 9209, north-west of Ganda Kas, Kala Chitta Hills'),
  },
  {
    id: 'rodhocetus',
    name: 'Rodhocetus and Artiocetus',
    animal: 'Rodhocetus balochistanensis and Artiocetus clavis, protocetid whales',
    stage: 'both',
    row: 'whales',
    sea: {
      text: '“The best known protocetids are 2 to 3-meter long primitive forms such as Artiocetus and Rodhocetus … These were amphibious foot-powered swimmers … that retained fully developed hind limbs connected to the vertebral column, enabling limb-supported locomotion on land” ([Gingerich et al. 2009](gingerich2009), p. 1); “These Pakistani protocetids were certainly able to locomote on land, and it is likely that they used land and water in the way that modern sea lions do” ([Thewissen et al. 2009](thewissen2009), p. 282).',
      sources: ['gingerich2009', 'thewissen2009'],
    },
    when: {
      text: 'Their beds are “of early Lutetian age” (Fig. 3, p. 4), “approximately 47.5 Ma” (p. 4). 47.5 Ma here.',
      sources: ['gingerich2009'],
    },
    what: {
      text: 'The type specimens GSP-UM 3458 (Artiocetus: a cranium 57.5 cm long, an astragalus) and GSP-UM 3485 (Rodhocetus balochistanensis: humerus, radius, hand bones, a femur 19.0 cm and tibia 21.0 cm long, astragalus, a third metatarsal 12.2 cm long) ([Gingerich et al. 2009](gingerich2009), Table 1, p. 8), with “artiodactyl-like ankle bones” (p. 1): “in early whales the head of the astragalus was trochleated …, and phylogenetic analyses taking this into account convinced most palaeontologists that the molecular phylogenies were correct” ([Bajpai et al. 2009](bajpai2009), p. 674).',
      sources: ['gingerich2009', 'bajpai2009'],
    },
    size: {
      text: '“2 to 3-meter long” (p. 1), weighing an estimated 400 kg (Artiocetus) and 410 kg (Rodhocetus) (Table 1, p. 8).',
      sources: ['gingerich2009'],
    },
    argued: {
      text: 'How well they swam: the bones of another species, Rodhocetus kasranii, show “an even less efficient terrestrial locomotion in Rodhocetus. Rodhocetus would thus have been more adapted for underwater swimming, probably slowly and at shallow depth” than Remingtonocetus ([Houssaye et al. 2015](houssaye2015), p. 22).',
      sources: ['houssaye2015'],
    },
    unread: {
      text: 'Their describing paper, in Science in 2001, could not be read here; a later paper by the same team, which measures both type specimens and maps their sites, stands in.',
      sources: ['gingerich2009'],
    },
    where: pbdb('for Kunvit, in the Habib Rahi Formation'),
  },
  {
    id: 'maiacetus',
    name: 'Maiacetus, the mother whale and her foetus',
    animal: 'Maiacetus inuus, a protocetid whale',
    stage: 'both',
    row: 'whales',
    sea: {
      text: 'With a foetus, but born on land, not at sea: Maiacetus “is interpreted as an amphibious, semiaquatic, foot-powered swimmer that fed in the sea and came ashore to rest, mate, and give birth”; “While the hind limbs were capable of bearing the weight of the body on land, the proportions of the limbs and the long phalanges of both hands and feet would have limited terrestrial locomotion” (p. 14).',
      sources: ['gingerich2009'],
    },
    when: {
      text: '“in the early Lutetian stage of the middle Eocene, calibrated to approximately 47.5 Ma” (p. 4). 47.5 Ma here.',
      sources: ['gingerich2009'],
    },
    what: {
      text: '“Holotype. GSP-UM 3475a, articulated skull, thorax, and left forelimb of an adult female. Holotype contains the skull and partially ossified skeleton of a near-term fetus, GSP-UM 3475b” (p. 4). “This immature individual is interpreted as a fetal skeleton, rather than an ingested meal, because of the absence of any damage to the skull” (p. 10). A male, GSP-UM 3551, is “the most complete known for a protocetid … All four limbs are preserved with hands and feet” (p. 1).',
      sources: ['gingerich2009'],
    },
    size: {
      text: 'The male: “a skeleton 2.6 m in length and an estimated weight of 280–390 kg” (p. 3). The foetus “has a preserved length of about 33 cm, and probably had a total length approximately twice the preserved length” (p. 10).',
      sources: ['gingerich2009'],
    },
    argued: {
      text: 'Whether head-first means born on land: “The fetal skeleton is positioned for head-first birth, a universal birthing posture in large-bodied land mammals, but one that is anomalous in fully-aquatic marine mammals … Discovery that early whales delivered calves like land mammals indicates that birth in semiaquatic protocetids still took place on land” ([Gingerich et al. 2009](gingerich2009), pp. 14–15). But in living whales, “while tail-first deliveries predominate, they are far from universal” ([Miedema et al. 2023](miedema2023), p. 8); see below the figure.',
      sources: ['gingerich2009', 'miedema2023'],
    },
    where: {
      text: 'At Kunvit, Kohlu District, Balochistan: “GPS coordinates are 30.0963°N and 69.7908°E” (p. 4).',
      sources: ['gingerich2009'],
    },
  },
  {
    id: 'indohyus',
    name: 'Indohyus, the whales’ nearest known relative',
    animal:
      'Indohyus, a small raoellid artiodactyl: not a whale, but the whales’ nearest known kin',
    stage: 'land',
    row: 'whales',
    sea: {
      text: 'A wader: “Indohyus and pakicetid cetaceans lived in water. However, these were slow waders or bottom walkers, similar to modern Hippopotamus” ([Bajpai et al. 2009](bajpai2009), p. 677). Its limb bone is “much thicker and the marrow cavity, consequently, smaller, only 42% of the bone … Such heavy bones are called osteosclerotic and are common in aquatic mammals that are waders or bottom walkers but not swimmers” ([Thewissen et al. 2009](thewissen2009), p. 276).',
      sources: ['bajpai2009', 'thewissen2009'],
    },
    when: {
      text: '“Indohyus was found in sediments that are approximately 47 million year old” (p. 675). 47 Ma here.',
      sources: ['bajpai2009'],
    },
    what: {
      text: '“The bones of Indohyus were found high in the Himalaya mountains … Many skeletons of Indohyus were washed together, and the bones are jumbled. Such a locality is called a bone bed”, so its skeleton “consists of bones of a number of different individuals” (p. 274). Its ear has a whale’s mark: “The involucrum is not present in other mammals, except for one: Indohyus” (p. 275).',
      sources: ['thewissen2009'],
    },
    size: {
      text: '“similar in size to a cat … It had a long snout and a long tail and long slender limbs” (p. 274).',
      sources: ['thewissen2009'],
    },
    argued: {
      text: 'Whether it counts as a whale: “it is therefore sometimes advocated that Indohyus (or Raoellidae) be included in Cetacea. While we believe that there are some benefits to this view, we lean against it” (p. 275). Where it fed: “It is possible that it fed on water plants, but it is also possible that it came on land to feed on land plants” (p. 276).',
      sources: ['thewissen2009'],
    },
    unread: {
      text: 'Its describing paper, [Thewissen et al. (2007)](doi:10.1038/nature06343), could not be read here; two later reviews by the same group stand in.',
      sources: ['thewissen2009'],
    },
    where: {
      text: 'It is from Sindkhatuti, Jammu and Kashmir ([Bajpai et al. 2009](bajpai2009), p. 675); its point is the Paleobiology Database’s for the Sindkhatudi bone bed.',
      sources: ['bajpai2009', 'pbdb'],
    },
  },
  {
    id: 'kutchicetus',
    name: 'Kutchicetus, the small long-tailed whale',
    animal: 'Kutchicetus minimus, a remingtonocetid whale',
    stage: 'both',
    row: 'whales',
    sea: {
      text: '“The sacrum is composed of four solidly fused vertebrae … This probably indicates that the sacrum of Kutchicetus was still weight-bearing” ([Bajpai & Thewissen 2000](bajpaiThewissen2000), p. 1480); “Kutchicetus had short limbs, but a strong, powerful tail with vertebrae that were flattened. It was able to live on land, but probably swam with its tail” ([Bajpai et al. 2009](bajpai2009), p. 676).',
      sources: ['bajpaiThewissen2000', 'bajpai2009'],
    },
    when: {
      text: 'Middle Eocene, from “a grey limestone (often called the chocolate limestone), that weathers brown and is part of the middle Eocene (Lutetian) Harudi Formation” (p. 1478). The paper gives no age in millions of years: 44.6 Ma here, the middle of the Lutetian on the ICS chart.',
      sources: ['bajpaiThewissen2000', 'ics'],
    },
    what: {
      text: '“RUSB 2647, a partial skeleton, including eight fragmentary teeth, fragments of the skull, 32 vertebrae or parts thereof, a humerus, ilium, proximal femur, and tibia” (p. 1478): “One cervical, 8 thoracic, 4 lumbar, 4 sacral, and 12 caudal vertebrae are preserved” (p. 1480).',
      sources: ['bajpaiThewissen2000'],
    },
    size: {
      text: '“less than half the size (in linear dimensions) of the smallest known remingtonocetid (A. minor), and may be the smallest Eocene cetacean in the world” (p. 1478); its humerus is “approximately 140 mm long”, its tibia “approximately 135 mm long” (p. 1480).',
      sources: ['bajpaiThewissen2000'],
    },
    argued: {
      text: 'A fluke or not: “we argue that there is no evidence that Kutchicetus has a well-defined tail-fluke, although it is possible that it had a flat tail like the manatees” (p. 1481).',
      sources: ['bajpaiThewissen2000'],
    },
    where: {
      text: '“The type locality is near Godhatad (68°39′30″E: 23°39′N), 1 km east of the village” (p. 1478).',
      sources: ['bajpaiThewissen2000'],
    },
  },
  {
    id: 'peregocetus',
    name: 'Peregocetus, the four-legged whale of Peru',
    animal: 'Peregocetus pacificus, a protocetid whale',
    stage: 'both',
    row: 'whales',
    sea: {
      text: '“the pelvis being firmly attached to the sacrum, an insertion fossa for the round ligament on the femur, and the retention of small hooves with a flat anteroventral tip at fingers and toes indicate that Peregocetus was still capable of standing and even walking on land” (p. 1352); “the dorsoplantar flattening of the phalanges with conspicuous lateral flanges indicating webbed pes (also observed on manus) suggest that hind limbs were actively used for swimming” (p. 1356).',
      sources: ['lambert2019'],
    },
    when: {
      text: '“approximately 42.6 mya, middle Eocene (early late Lutetian)” (p. 1352). 42.6 Ma here.',
      sources: ['lambert2019'],
    },
    what: {
      text: '“MUSM 3580, a partial skeleton including the mandibles and teeth; thoracic, lumbar (at least 5), sacral, and caudal (at least 12) vertebrae; ribs, sternal elements …, scapulae, humeri, radii, ulnae, carpals, metacarpals, and manus phalanges; innominates, femora, tibia, fibula, tarsals (including astragali and calcanei), metatarsals, and pes phalanges” (p. 1352); “this specimen is interpreted as fully adult” (p. 1354). Of its tail, “it is not possible to determine whether Peregocetus possessed a well-developed tail fluke” (p. 1356).',
      sources: ['lambert2019'],
    },
    size: {
      text: '“a large protocetid, approximately 4 m long, close in size to Georgiacetus” (p. 1354).',
      sources: ['lambert2019'],
    },
    argued: {
      text: 'How four-legged whales reached the Pacific: “Protocetids are thus the first cetaceans to disperse as far as the Pacific Ocean …, while retaining functional, weight-bearing hind limbs”, most likely by “an initial migration pathway across the South Atlantic”, though an eastward route across the Pacific “cannot be completely ruled out” (p. 1357).',
      sources: ['lambert2019'],
    },
    where: {
      text: '“Playa Media Luna, southern part of Pisco Basin, southern coast of Peru, 14°36′14.7″S, 75°54′48.50″W” (p. 1352).',
      sources: ['lambert2019'],
    },
  },
  {
    id: 'aegicetus',
    name: 'Aegicetus, a whale that could no longer stand',
    animal: 'Aegicetus gehennae, a late protocetid whale',
    stage: 'shore',
    row: 'whales',
    sea: {
      text: 'Argued, so the more cautious stage. Its legs no longer bore its weight: “Sacral centra are unfused, and there is no defined auricular surface on the ilium. Thus there was no weight-bearing sacroiliac joint” (p. 1); “it is doubtful that Aegicetus could support its weight on land. Hence Aegicetus was more aquatic than most or all early protocetids” (pp. 47–48). Its describers call it fully at sea, “thus it was fully aquatic” ([Gingerich et al. 2019](gingerich2019), p. 52); but an earlier study held that “no protocetids are known to have been fully aquatic like later basilosaurids” ([Houssaye et al. 2015](houssaye2015), p. 3), and its hind limb was still large, “reduced some 11% relative to expectation” ([Gingerich et al. 2019](gingerich2019), p. 48).',
      sources: ['gingerich2019', 'houssaye2015'],
    },
    when: {
      text: '“found near the base of the early-Priabonian-age (earliest late Eocene) Gehannam Formation” (p. 1), 38 Ma in its Table 8 (p. 49); its microfossils could instead make it “latest Bartonian and latest middle Eocene” (p. 3). 38 Ma here.',
      sources: ['gingerich2019'],
    },
    what: {
      text: '“Holotype. Egyptian Geological Museum, Cairo [CGM] 60584, partial skeleton with a partial cranium, partial dentition, much of the vertebral column, a nearly complete rib cage, much of the forelimb, and much of the hind limb” (p. 10); “The vertebral column is complete from cervical C1 through caudal Ca9” (p. 1).',
      sources: ['gingerich2019'],
    },
    size: {
      text: '“The body weight of CGM 60584, a putative male, is estimated to have been about 890 kg in life” (p. 1).',
      sources: ['gingerich2019'],
    },
    argued: {
      text: 'How whales went from feet to tail: “It is doubtful that A. gehennae had a tail fluke”, and its authors see a stage of “mid-body-and-tail undulation” (p. 1), against an otter-like model of paddling with the hind feet, for which it “provides contradictory evidence” (p. 51).',
      sources: ['gingerich2019'],
    },
    where: {
      text: 'In Wadi Al Hitan, Egypt: “The field locality for the type specimen is WH-203 … at 29.31770˚ N latitude and 30.16994˚ E longitude” (p. 10).',
      sources: ['gingerich2019'],
    },
  },
  {
    id: 'basilosaurus',
    name: 'Basilosaurus, with young Dorudon in its stomach',
    animal: 'Basilosaurus isis, a basilosaurid whale',
    stage: 'sea',
    row: 'whales',
    sea: {
      text: 'Basilosaurids had “flippers for forelimbs, a fluke at the end of the tail, and tiny hind limbs, too tiny to support the body weight on land … it is likely that they did not leave the oceans and were the first obligate cetaceans”; their hind limbs keep the bones of earlier whales’, but “are greatly reduced in size and the pelvis is not attached to the vertebral column” ([Thewissen et al. 2009](thewissen2009), p. 284). They were “undoubtedly fully aquatic. From the known fossil record, they were also fully marine” ([Houssaye et al. 2015](houssaye2015), p. 3).',
      sources: ['thewissen2009', 'houssaye2015'],
    },
    when: {
      text: '“the age of WH 10001 is approximately 37.5 Ma” (p. 4), in the early Priabonian (p. 2). 37.5 Ma here.',
      sources: ['voss2019'],
    },
    what: {
      text: 'WH 10001, an adult male skeleton, “77/115 or 67% complete” (p. 7), left in the ground: “The Basilosaurus skeleton itself remains at the site, where it was covered with sediment to preserve it” (p. 4). From its stomach, “it fed on smaller whales (juvenile Dorudon atrox) and large fishes (Pycnodus mokattamensis)” (p. 1).',
      sources: ['voss2019'],
    },
    size: {
      text: 'Basilosaurus isis “has a skeleton about 15–18 meters in length” (p. 2).',
      sources: ['voss2019'],
    },
    argued: {
      text: 'Whether its fluke drove it: “Basilosaurus had a tail fluke, but the tail was probably not the only source of propulsion” ([Houssaye et al. 2015](houssaye2015), p. 3); see below the figure. How its hips sat: [Bajpai et al. (2009)](bajpai2009) find it “unlikely that left and right innominates in basilosaurids articulated in life” (pp. 681–682).',
      sources: ['houssaye2015', 'bajpai2009'],
    },
    unread: {
      text: 'The paper on its hind limbs, [Gingerich et al. (1990)](doi:10.1126/science.249.4965.154), could not be read here.',
      sources: ['thewissen2009'],
    },
    where: {
      text: '“Geographic coordinates of WH 10001 are 29.36030˚ N and 30.15621˚ E” (p. 4).',
      sources: ['voss2019'],
    },
  },
  {
    id: 'dorudon',
    name: 'Dorudon of Wadi Al Hitan',
    animal: 'Dorudon atrox, a basilosaurid whale',
    stage: 'sea',
    row: 'whales',
    sea: {
      text: '“Basilosauridae retained protocetid-like skulls, but their hind limbs were greatly reduced, making them fully aquatic” ([Gingerich et al. 2009](gingerich2009), p. 2); “Femora in Dorudon are greatly reduced bones not involved in locomotion … the other bones of Dorudon analyzed show microanatomical features very similar to those of modern dolphins” ([Houssaye et al. 2015](houssaye2015), p. 23). No foetus is known, so born at sea is not shown; a calving ground is argued below.',
      sources: ['gingerich2009', 'houssaye2015'],
    },
    when: {
      text: 'Late Eocene: 36.5 Ma for the skeleton UM 101222 (Fig. 1, p. 2). 36.5 Ma here.',
      sources: ['gingerich2009'],
    },
    what: {
      text: 'At Wadi Al Hitan, “The two most common whales, the 15–18 meter long archaeocete Basilosaurus isis and the 5-meter archaeocete Dorudon atrox, are each represented by hundreds of skeletons and partial skeletons” (p. 2). “Approximately one-half of the Dorudon atrox skeletons in Wadi Al Hitan have permanent teeth in place … the other half have deciduous teeth … The juveniles include stages of ontogeny from neonatal to subadult” (p. 3).',
      sources: ['voss2019'],
    },
    size: {
      text: '“5-meter” (p. 2).',
      sources: ['voss2019'],
    },
    argued: {
      text: 'A calving ground, read from the rocks, not shown by a foetus: the young “led to the idea that the late Eocene shallow sea covering what is now Wadi Al Hitan was a calving area for Dorudon, and, related to this, a feeding area for predatory Basilosaurus” ([Voss et al. 2019](voss2019), p. 3). “Birth at sea was a prerequisite for the first fully-aquatic whales, the Basilosauridae … we would predict that a near-term basilosaurid fetal skeleton, if found intact, would be positioned to be born tail-first” ([Gingerich et al. 2009](gingerich2009), p. 15).',
      sources: ['voss2019', 'gingerich2009'],
    },
    unread: {
      text: 'Its monograph, Uhen’s of 2004, could not be read here; later papers on Wadi Al Hitan stand in.',
      sources: ['voss2019'],
    },
    where: pbdb(
      'for Sandouk el-Borneta, one of the many Dorudon sites of Wadi Al Hitan: no paper read gives its skeleton’s place',
    ),
  },
] as const satisfies readonly SeaFind[];
