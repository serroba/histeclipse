/**
 * Back to the water's Early Triassic finds (#1753): the first ichthyosaurs and their kin, the
 * hupehsuchians and the earliest nothosaur, from China, Spitsbergen and the Russian Far East. The
 * first part of `SEA_FINDS`, kept in a file of its own for
 * length: see `finds.ts`. Pure.
 */

import type { SeaFind } from './finds';
import { pbdb, SPATHIAN_SPAN } from './places';

export const TRIASSIC_FINDS = [
  {
    id: 'flowerdalen',
    name: 'The Flowerdalen ichthyosaur',
    animal: 'An ichthyopterygian, on the ichthyosaurs’ line, known from its backbone',
    stage: 'sea',
    inferred: true,
    row: 'ichthyosaurs',
    sea: {
      text: 'Inferred from its bones, as no limb is kept: “their large size and spongy internal bone structure indicate a fully pelagic ichthyopterygian”, its bone “compatible with ‘adult’ ichthyosaurian bone microstructure … implying pelagic habits, accelerated growth, and elevated metabolism” (p. R178).',
      sources: ['kear2023'],
    },
    when: {
      text: 'Early Triassic, Smithian: “later-middle to early-late Smithian deposits up to ~250 Ma” ([Kear et al. 2023](kear2023), p. R178), since narrowed to “a ca. 1.39 Ma age bracket for PMO 245.975 from ca. 250.626 Ma to 249.236 Ma”, “ca. 1.24–2.63 Ma after the cataclysmic end-Permian mass extinction (ca. 251.867 Ma)” ([Kear et al. 2026](kear2026), pp. 682, 678). 249.9 Ma here, the middle of that bracket.',
      sources: ['kear2023', 'kear2026'],
    },
    what: {
      text: '“PMO 245.975 consists of 11 articulated vertebral centra …, together with 15 indeterminate bone fragments, perhaps from neural arches, limb and/or limb girdle elements”, found “in the Lusitaniadalen Member (LM) of the Vikinghøgda Formation”, which “crops out along Flowerdalen (‘Flower’s valley’) on the lowermost slopes of Marmierfjellet (‘Mt Marmier’)” (p. R178).',
      sources: ['kear2023'],
    },
    size: {
      text: '“At ~60 mm high, ~30 mm long and ~40 mm in maximum width, the centra … are comparable with vertebrae from ‘middle-sized’ ichthyopterygian skeletons of ~3 m body length” (p. R178).',
      sources: ['kear2023'],
    },
    argued: {
      text: 'Whether ichthyosaurs arose before the end-Permian extinction: to its finders, “these preludial marine reptiles most likely evolved before the EPME” ([Kear et al. 2023](kear2023), p. R179). [Wang et al. (2025)](doi:10.1016/j.palwor.2025.200963), not read here, held, as [Kear et al. (2026)](kear2026) report it, that the find “may be worked down from higher layers” (p. 680); its finders reply, “we can confirm provenance of PMO 245.975 from the LM” (p. 682). See the dispute below the figure.',
      sources: ['kear2023', 'kear2026'],
    },
    where: {
      text: 'Its point is the one its paper gives, “(78°19′28.5″N, 16°32′37.1″E)” ([Kear et al. 2026](kear2026), p. 680).',
      sources: ['kear2026'],
    },
  },
  {
    id: 'marmierfjellet',
    name: 'Foetal ichthyosaur bones of Marmierfjellet',
    animal:
      'Grippia, an early ichthyopterygian, and Cymbospondylus, an ichthyosaur, from their backbones',
    stage: 'sea',
    inferred: true,
    row: 'ichthyosaurs',
    sea: {
      text: 'Inferred from bone, and kept at fully at sea, the more cautious stage: these are loose centra, none inside a mother. Its authors read the smallest as foetal: “The smallest centra are foetal” (p. 2), and “the series might include five foetal centra from individuals that died during pregnancy” (p. 3); “We also document birth lines in ichthyosaurs for the first time” (p. 1). “Pelagic, tail-propelled, rapid-growing ichthyosaurs were thus present less than five million years after the End Permian mass extinction” (p. 1).',
      sources: ['delsett2025'],
    },
    when: {
      text: '“The Grippia specimens were collected from the Grippia bonebed (Early Triassic, Early Spathian)”, the Cymbospondylus material “from the Lower Saurian niveau”; together “they chronostratigraphically span the early to late Spathian, with a time frame of approx. two million years, from Grippia at approx. 249 Ma” (p. 2). 249 Ma here.',
      sources: ['delsett2025'],
    },
    what: {
      text: 'Loose dorsal centra, “10 Grippia and 15 Cymbospondylus”, “collected in 2014–2016 from the northern flank of Marmierfjellet in Central Spitsbergen” (p. 2): “The foetal Grippia centra in our series are among the oldest foetal ichthyopterygian material known …, while those of Cymbospondylus are the oldest ichthyosaurian foetal fossils” (p. 3).',
      sources: ['delsett2025'],
    },
    size: {
      text: '“Grippia … was a small-sized (ca. 1.5 m) early ichthyopterygian” (p. 2). Of the centra, “the smallest centrum in the sample is 4 mm high, the largest 16 mm”; Cymbospondylus’s “smallest centrum is 6 mm, largest is 66 mm” (p. 3).',
      sources: ['delsett2025'],
    },
    argued: {
      text: 'Two ways of swimming side by side: “Grippia being more anguilliform, whereas Cymbospondylus had a stiffened trunk and movement was powered by the tail” (pp. 6–7).',
      sources: ['delsett2025'],
    },
    where: {
      text: 'Its paper gives no coordinates. Its point here is Flowerdalen’s, on the lower slopes of the same mountain, as [Kear et al. (2026)](kear2026) give it (p. 680): the same mountain, not the same beds.',
      sources: ['delsett2025', 'kear2026'],
    },
  },
  {
    id: 'cape-zhitkov',
    name: 'The Cape Zhitkov ichthyopterygians',
    animal: 'Basal ichthyopterygians, known from two vertebrae and a humerus',
    stage: 'sea',
    inferred: true,
    row: 'ichthyosaurs',
    sea: {
      text: 'Inferred from bone, as no complete limb is kept: “Both vertebrae and humerus specimens exhibit an extremely cancellous inner structure, suggesting a high degree of aquatic adaptation in ichthyopterygians” (p. 1).',
      sources: ['nakajima2022'],
    },
    when: {
      text: `“the early Spathian Neocolumbites insignis ammonoid zone”, “within 5 million years of the Permian–Triassic (P–T) mass extinction event” ([Nakajima et al. 2022](nakajima2022), p. 1). The paper gives no age in millions of years: 248.9 Ma here, the middle of the first third of the Spathian, dated ${SPATHIAN_SPAN}.`,
      sources: ['nakajima2022', 'fang2023'],
    },
    what: {
      text: '“NSM PV 23854 comprises fragmentary axial elements”, with “two nearly complete vertebral centra” (pp. 1, 4); “NSM PV 24995 is represented by a single limb bone, which is tentatively identified as an ichthyopterygian humerus” (p. 1). From “the lower part of the Spathian Zhitkov Formation of Cape Zhitkov, Russky Island, South Primorye” (p. 3).',
      sources: ['nakajima2022'],
    },
    size: {
      text: 'NSM PV 23854’s “size is comparable to that of Utatsusaurus”; NSM PV 24995 gives “a body length of approximately 5 m estimated from the humeral length” (p. 1).',
      sources: ['nakajima2022'],
    },
    argued: {
      text: '“Such size variation among the earliest ichthyopterygians might suggest an explosive diversification in size immediately after the end-Permian mass extinction” (p. 1); the humerus is identified only “tentatively” (p. 1).',
      sources: ['nakajima2022'],
    },
    where: {
      text: 'Its point is the one its paper gives, “(43° 1′ 21.8′′ N, 131° 56′ 3.8″ E)” (p. 3).',
      sources: ['nakajima2022'],
    },
  },
  {
    id: 'cartorhynchus',
    name: 'Cartorhynchus',
    animal: 'Cartorhynchus lenticarpus, a small early ichthyosauriform',
    stage: 'shore',
    inferred: true,
    row: 'ichthyosaurs',
    sea: {
      text: 'Argued, so the more cautious stage, and inferred: its describing paper could not be read, and later papers report it. Tied to the shore: “The limbs of C. lenticarpus have been interpreted to allow limited terrestrial locomotion, where the cartilage-rich forelimb may have functioned analogously to seal flippers”, and “pachyostotic ribs added to the weight of the animals and perhaps helped with navigating surging water near shores” ([Sander et al. 2021](sander2021), p. 4). Fully at sea: “Cartorhynchus is probably a pelagic animal like other omphalosaurids, as also supported by the deep water environment of Majiashan quarry” ([Qiao et al. 2022](qiao2022), p. 8).',
      sources: ['sander2021', 'qiao2022'],
    },
    when: {
      text: '“Cartorhynchus … in the Olenekian at 248.5 Ma ago” ([Sander et al. 2021](sander2021), p. 4); “Nasorostrans are known only from the Spathian of Majiashan”, at another “stratigraphic horizon” than Sclerocormus ([Jiang et al. 2016](jiangDY2016), p. 6). 248.5 Ma here.',
      sources: ['sander2021', 'jiangDY2016'],
    },
    what: {
      text: 'The holotype, “Anhui Geological Museum (AGB) 6257” ([Jiang et al. 2016](jiangDY2016), p. 2), with 31 presacral vertebrae (p. 5); it “preserves an almost complete scleral ring” ([Qiao et al. 2022](qiao2022), p. 3).',
      sources: ['jiangDY2016', 'qiao2022'],
    },
    size: {
      text: '“The ichthyosaur Cartorhynchus lenticarpus from the Early Triassic had a skull length of 55 mm” ([Sander et al. 2021](sander2021), p. 4).',
      sources: ['sander2021'],
    },
    argued: {
      text: 'Young or grown: “the Cartorhynchus holotype likely represents a juvenile individual, rather than an adult as previously stated, but it is unlikely to be a juvenile ontogenetic stage of Sclerocormus” ([Qiao et al. 2022](qiao2022), p. 3).',
      sources: ['qiao2022'],
    },
    unread: {
      text: 'Its describing paper, [Motani et al. (2015)](motani2015), could not be read here, nor its corrigendum ([doi:10.1038/nature15533](doi:10.1038/nature15533)); the card rests on later papers that examined the holotype.',
      sources: ['motani2015'],
    },
    where: pbdb('for the South Majiashan quarry, Chaohu, Anhui, estimated from a map'),
  },
  {
    id: 'hupehsuchus',
    name: 'Hupehsuchus and Parahupehsuchus',
    animal:
      'Hupehsuchians, early relatives of the ichthyosaurs: Hupehsuchus nanchangensis and Parahupehsuchus longus',
    stage: 'sea',
    inferred: true,
    row: 'hupehsuchians',
    sea: {
      text: 'Inferred: no paper read says whether they came ashore. Parahupehsuchus’s limbs were flippers: “The forelimb is flipper-shaped”, “The hind limb of Parahupehsuchus closely resembles its forelimb–it is flipper-shaped”, and “The flipper shape of the limbs indicate their use as steering device as in many cetaceans” ([Chen et al. 2014](chen2014), pp. 5–6), unlike “the paddle-shaped forelimb” of a Hupehsuchus (p. 5). In Hupehsuchus, “Coordinated with the rigid trunk and pachyostotic ribs suggests low speeds of aquatic locomotion” ([Fang et al. 2023](fang2023), p. 1).',
      sources: ['chen2014', 'fang2023'],
    },
    when: {
      text: '“The NYF is dated as Early Triassic (late Olenekian, Spathian, 249.2–247.2 Ma)” ([Fang et al. 2023](fang2023), p. 2); hupehsuchians are “endemic to the Lower Triassic of Hubei Province, China (ca. 248 million years ago)” ([Chen et al. 2014](chen2014), p. 1). 248.2 Ma here, the middle of that span.',
      sources: ['fang2023', 'chen2014'],
    },
    what: {
      text: 'The new Hupehsuchus specimens “were collected from the Lower Triassic Member II of the Jialingjiang Formation (Lower Triassic) in Nanzhang and Yuan’an County, Hubei Province”: “WGSC 26,007 is preserved from the skull to the clavicle region, and 2020-NYF-84-4 is a nearly complete skeleton” ([Fang et al. 2023](fang2023), p. 3). Parahupehsuchus’s holotype, WGSC 26005, has “a body wall that is completely surrounded by a bony tube, about 50 cm long and 6.5 cm deep, comprising overlapping ribs and gastralia” ([Chen et al. 2014](chen2014), p. 1).',
      sources: ['fang2023', 'chen2014'],
    },
    size: {
      text: 'Parahupehsuchus: “The preserved length of the skeleton is about 73 cm, of which the trunk makes up about 50 cm” (p. 3).',
      sources: ['chen2014'],
    },
    argued: {
      text: 'Whether Hupehsuchus filtered its food as baleen whales do. For: “The snout of Hupehsuchus is highly convergent with modern baleen whales … Hupehsuchus probably employed continuous ram filter feeding as in extant bowhead and right whales” ([Fang et al. 2023](fang2023), p. 1). Against: “this similarity was an artifact of multiple errors”; “We conclude that there is insufficient evidence to suggest that Hupehsuchus was a filter feeder” ([Motani et al. 2025](motani2025), p. 1). The armour points to early predators: the body tube and ossicles “are best interpreted as anti-predatory features, suggesting that there was predation pressure upon marine tetrapods in the Early Triassic” ([Chen et al. 2014](chen2014), p. 1).',
      sources: ['fang2023', 'motani2025', 'chen2014'],
    },
    where: pbdb('for a quarry near Minfeng, Yuan’an County, where Hupehsuchus was found'),
  },
  {
    id: 'lariosaurus',
    name: 'Lariosaurus sanxiaensis, the earliest nothosaur',
    animal: 'Lariosaurus sanxiaensis, a basal nothosaur (a sauropterygian)',
    stage: 'unknown',
    row: 'sauropterygians',
    sea: {
      text: 'Not known: the paper describes the trunk, the girdles and “a distinctly small humerus” (p. 2), but not whether its limbs were paddles, nor whether it went ashore.',
      sources: ['liLiu2020'],
    },
    when: {
      text: `“Lithological correlation and biostratigraphic investigation suggested a late Early Triassic age for the horizon” ([Li & Liu 2020](liLiu2020), p. 2). The paper gives no age in millions of years: 248.2 Ma here, the middle of the span of the Nanzhang–Yuan’an fauna, ${SPATHIAN_SPAN}.`,
      sources: ['liLiu2020', 'fang2023'],
    },
    what: {
      text: 'The holotype, “YIGM V 0940, an articulated skeleton exposed in dorsal view, preserving part of the lower jaw, the cervical and the dorsal region”, and “HFUT YZS-16-01, an incomplete skeleton preserving posteriormost cervical, the dorsal, and part of the sacral skeleton”, “collected from a limestone quarry in the southwestern side of Yingzishan hill, Yuan’an County” (p. 2).',
      sources: ['liLiu2020'],
    },
    size: {
      text: '“The extrapolated body length of HFUT YZS-16-01 is about 1.5 m” (pp. 8–9).',
      sources: ['liLiu2020'],
    },
    argued: {
      text: 'It fills a gap: “The earliest nothosaur, however, did not appear in the geological record until the early Middle Triassic … The existence of a ghost lineage of nothosaurs thus had to be hypothesized” (p. 2). Its authors read the recovery after the extinction as slow: “the Triassic biotic recovery is delayed and healthy ecosystems were not established until the Middle Triassic in South China” (p. 1).',
      sources: ['liLiu2020'],
    },
    where: pbdb(
      'for the Yingzishan Hill quarry, estimated from a map; the paper’s own map puts the quarry some 13 km away',
    ),
  },
  {
    id: 'chaohusaurus',
    name: 'Chaohusaurus giving birth',
    animal: 'Chaohusaurus, an early ichthyopterygian, on the ichthyosaurs’ line',
    stage: 'born-at-sea',
    row: 'ichthyosaurs',
    sea: {
      text: '“Given that the rock containing the fossil is marine, parturition most likely occurred underwater” (p. 4); its limbs were “the unique hypophalangeal flippers of Chaohusaurus” (p. 2). Yet live birth itself, to its authors, came from the land: “viviparity in Ichthyopterygia most likely evolved in their ancestor on land” (p. 5).',
      sources: ['motani2014'],
    },
    when: {
      text: 'Early Triassic: “All three specimens are from near the bottom of the Subcolumbites zone of the Middle Spathian (Lower Triassic)”, “ca. 248 million years ago” ([Motani et al. 2014](motani2014), pp. 2, 1); “Spathian, approx. 248.8 Ma” ([Delsett et al. 2025](delsett2025), p. 3). 248 Ma here.',
      sources: ['motani2014', 'delsett2025'],
    },
    what: {
      text: 'The mother, AGM I-1: “The maternal specimen is incomplete, lacking the skull, anterior trunk, and posterior tail … However, the bones are excellently preserved and well-articulated”, with “at least three embryos/neonates associated with the maternal skeleton …, one inside the maternal body cavity (embryo 1), another exiting the pelvic girdle with half of the body still in the maternal body cavity (embryo 2), and the third outside of the maternal body, largely underlying it (neonate 1)” (p. 2).',
      sources: ['motani2014'],
    },
    size: {
      text: '“We estimate the maternal body length to be approximately 100 cm, and the skull length about 12 cm”; “We estimate the length of an embryo to be about 18 cm” (p. 2).',
      sources: ['motani2014'],
    },
    argued: {
      text: 'Whether its head-first birth means live birth began on land: “Its headfirst birth posture, which is unlikely to be a breech condition, strongly indicates a terrestrial origin of viviparity” ([Motani et al. 2014](motani2014), p. 1), though “the caudad skull orientation of embryonic Chaohusaurus does not necessarily suggest birth on land” (p. 5). Against: “head-first birth is more prevalent in Ichthyopterygia than previously recognized … This weakens the support for the terrestrial ancestry of viviparity in Ichthyopterygia” ([Miedema et al. 2023](miedema2023), p. 1).',
      sources: ['motani2014', 'miedema2023'],
    },
    where: {
      text: 'The paper gives “a fossil quarry in south Majiashan, Chaohu, Anhui, China” ([Motani et al. 2014](motani2014), p. 2); its point is the Paleobiology Database’s for the Majiashan quarry, estimated from a map.',
      sources: ['motani2014', 'pbdb'],
    },
  },
  {
    id: 'sclerocormus',
    name: 'Sclerocormus',
    animal: 'Sclerocormus parviceps, a large early ichthyosauriform',
    stage: 'sea',
    inferred: true,
    row: 'ichthyosaurs',
    sea: {
      text: 'Inferred: no paper read says outright where it lived or bred. Its limbs: “Five digits, the longest of which comprises up to four phalanges, are recognized in both fore- and hind limbs” ([Jiang et al. 2016](jiangDY2016), p. 3). Omphalosaurids “were likely well adapted to a pelagic lifestyle as evidenced by their highly cancellous bone histology” ([Qiao et al. 2022](qiao2022), p. 7), and its second specimen’s bed is one “representing an open water environment” (p. 2); but to [Jiang et al. (2016)](jiangDY2016), “Ichthyosauromorphs occupied both demersal (pachyostotic taxa, such as hupehsuchians and nasorostrans) and pelagic (most ichthyopterygians) niches” (p. 7).',
      sources: ['jiangDY2016', 'qiao2022'],
    },
    when: {
      text: '“within the ammonite Subcolumbites zone, Spathian, Olenekian, Lower Triassic” ([Jiang et al. 2016](jiangDY2016), p. 2); for the second specimen, “Spathian, Olenekian, Lower Triassic (~248 Ma)” ([Qiao et al. 2022](qiao2022), p. 2). 248 Ma here.',
      sources: ['jiangDY2016', 'qiao2022'],
    },
    what: {
      text: 'The holotype AGB6265: “The skeleton measures 159.9 cm along the vertebral column, of which 92.1 cm comprises the tail. There are about 34 presacral, two sacral, and at least 67 caudal vertebrae”; “It is a particularly small skull, measuring only 6.25% of the total body length” ([Jiang et al. 2016](jiangDY2016), p. 2). It seemed toothless, “no teeth appear to be present in Sclerocormus” (p. 3), but a second specimen, HFUT MJS-16-012, has a “dental battery in both the upper and lower jaws” ([Qiao et al. 2022](qiao2022), p. 3).',
      sources: ['jiangDY2016', 'qiao2022'],
    },
    size: {
      text: 'The holotype is 159.9 cm along its backbone; the second specimen’s skull is at least 226.7 mm long, and “the total length of HFUT MJS-16-012 is estimated to have reached as much as 3.6 m” ([Qiao et al. 2022](qiao2022), p. 3).',
      sources: ['jiangDY2016', 'qiao2022'],
    },
    argued: {
      text: 'How fast they arose: “It now appears that ichthyosauriforms evolved rapidly within the first one million years of their evolution, in the Spathian”, and their record “is unlikely to extend back to the Smithian” ([Jiang et al. 2016](jiangDY2016), pp. 1, 7), which the Smithian bones of Flowerdalen contradict; see the dispute below the figure.',
      sources: ['jiangDY2016'],
    },
    where: {
      text: '“From the first level of Majiashan Quarry, Chaohu, Anhui Province, China. Bed 719” ([Jiang et al. 2016](jiangDY2016), p. 2); its point is the Paleobiology Database’s for the South Majiashan quarry, estimated from a map.',
      sources: ['jiangDY2016', 'pbdb'],
    },
  },
] as const satisfies readonly SeaFind[];
