/**
 * What Back to the water says beside its finds (#1753): what the returns share, the disputes,
 * each both ways (when the sea reptiles arose, live birth and its posture, Pakicetus, when whales
 * reached the open sea, baleen, tail flukes, warm blood, where turtles began, Pezosiren and
 * Desmostylus, and the pregnant Polycotylus), the "Kraken", which has no paper to argue it, and
 * what could not be read. Each claim's words checked against its papers a second time.
 *
 * Pure.
 */

import type { Claim } from './finds';

/** What the returns share: the story's plain points, each with its backing. */
export const SHOWN: readonly Claim[] = [
  {
    text: 'Many times over: “More than 30 lineages of tetrapods (amphibians, reptiles, birds, and mammals) independently invaded marine ecosystems during the Phanerozoic” ([Kelley & Pyenson 2015](kelleyPyenson2015), p. aaa3716-1). The other way is rarer: “A transition from water to land is thought to have happened only once in vertebrates” ([Farina et al. 2023](farina2023), p. 1). The count is soft, since “Independent adaptation to marine lifestyles among close relatives simultaneously or in close succession would complicate efforts to decipher and enumerate transitions in the fossil record” ([Kelley & Pyenson 2015](kelleyPyenson2015), p. aaa3716-1).',
    sources: ['kelleyPyenson2015', 'farina2023'],
  },
  {
    text: 'Alike, from different starts: a whale’s tail beats up and down and an ichthyosaur’s beat side to side, because “the dorsoventral caudal propulsion of cetaceans derives from the bounding locomotory mode of terrestrial mammalian ancestors …, while the lateral caudal propulsion of ichthyosaurs evolved from the locomotion of lizard-like predecessors”; and the upper arm is “proportionally longer” in “forelimb-driven swimmers (sea turtle, sea lion, penguin) relative to tail-driven swimmers (ichthyosaur, mosasaur, whale)” ([Kelley & Pyenson 2015](kelleyPyenson2015), pp. aaa3716-1, aaa3716-3).',
    sources: ['kelleyPyenson2015'],
  },
  {
    text: 'Heavy bones first, then light: “Increased bone density evolved repeatedly in coastal marine tetrapods for stability and buoyancy regulation … Conversely, decreased bone density has evolved among many pelagic groups”, and “Some lineages, such as cetaceans …, ichthyosaurs …, and sauropterygians …, transitioned through these contrasting phases sequentially” ([Kelley & Pyenson 2015](kelleyPyenson2015), p. aaa3716-1). Bone mass increase “is the most commonly acquired bone structural adaptation to an aquatic environment, having evolved independently at least 20 times in tetrapods” ([Amson et al. 2018](amson2018), p. 2); “desmostylians are, with cetaceans, the second mammal group showing a shift from bone mass increase to a spongy inner organization of bones” ([Hayashi et al. 2013](hayashi2013), p. 1).',
    sources: ['kelleyPyenson2015', 'amson2018', 'hayashi2013'],
  },
  {
    text: 'Birth in the water freed the body: “independent innovation of aquatic birth in multiple marine reptile and marine mammal lineages removed the constraints of terrestrial locomotion, enabling limb and skeletal modification to increase swimming performance, as well as gigantism in some clades” ([Kelley & Pyenson 2015](kelleyPyenson2015), p. aaa3716-2). But it is not needed to go to sea: “three of the four living marine reptile lineages lay eggs on land … sea turtles invade pelagic environments yet they lay eggs” ([Motani 2009](motani2009), p. 228).',
    sources: ['kelleyPyenson2015', 'motani2009'],
  },
  {
    text: 'No way back after a point: “We found irreversible adaptations consistent with Dollo’s Law in lineages that rely strongly on aquatic environments, while weaker adaptations in semi-aquatic lineages, which still allow efficient terrestrial movement, are reversible”; “Our analyses identify the presence of a threshold, between our categories A1 and A2, after which aquatic adaptations become irreversible” ([Farina et al. 2023](farina2023), pp. 1, 5). The water shrew, the Iberian desman and the platypus are on the reversible side; the seals and the sea otter past it, with the whales and sea cows (p. 2).',
    sources: ['farina2023'],
  },
];

export interface Dispute {
  readonly id:
    | 'origin'
    | 'birth'
    | 'pakicetus'
    | 'open-sea'
    | 'baleen'
    | 'flukes'
    | 'warm-blood'
    | 'turtles'
    | 'legs-in-water'
    | 'polycotylus'
    | 'kraken';
  readonly title: string;
  readonly claims: readonly Claim[];
}

export const DISPUTES: readonly Dispute[] = [
  {
    id: 'origin',
    title: 'When the sea reptiles arose after the end-Permian extinction, and how fast',
    claims: [
      {
        text: 'Slowly, by an older view: “the common paradigm persists that the biotic recovery from the extinction event was unusually slow and occurred in a step-wise manner, lasting up to eight to nine million years” ([Scheyer et al. 2014](scheyer2014), p. 1); “the Triassic biotic recovery is delayed and healthy ecosystems were not established until the Middle Triassic in South China” ([Li & Liu 2020](liLiu2020), p. 1).',
        sources: ['scheyer2014', 'liLiu2020'],
      },
      {
        text: 'Fast, from the Spathian, in South China: “ichthyosauriforms evolved rapidly within the first one million years of their evolution, in the Spathian”, their record “unlikely to extend back to the Smithian” ([Jiang et al. 2016](jiangDY2016), pp. 1, 7); Chaohusaurus is “the oldest of Mesozoic marine reptiles (ca. 248 million years ago)” ([Motani et al. 2014](motani2014), p. 1). A 2025 dating, not read here, calls the Chaohu fauna the “oldest known [and only earliest Triassic] marine reptile fauna with precise age constraints”, as [Kear et al. (2026)](kear2026) quote it (p. 678).',
        sources: ['jiangDY2016', 'motani2014', 'kear2026'],
      },
      {
        text: 'Earlier, from the Smithian, perhaps before the extinction: the Flowerdalen centra, “up to ~250 Ma”, and “these preludial marine reptiles most likely evolved before the EPME” ([Kear et al. 2023](kear2023), pp. R178–R179); “ca. 1.24–2.63 Ma after” the extinction ([Kear et al. 2026](kear2026), p. 678), whose authors still grant that a divergence “at ca. 251.5 Ma to 248.8 Ma … is entirely feasible” (p. 682).',
        sources: ['kear2023', 'kear2026'],
      },
      {
        text: 'Between: “Comparable ecological roles to large pelagic pursuit predators were nonetheless established within approximately 3 Myr after the extinction at Spitsbergen …, further indicating that assembly may have proceeded faster still in some settings” ([Yao et al. 2026](yao2026), p. 10), with “spatial heterogeneity” and “temporal asynchrony” (p. 1). And size came fast: from Cartorhynchus’s 55-mm skull “at 248.5 Ma ago to C. youngorum sp. nov. (1890-mm skull length) a mere 2.5 Ma later” ([Sander et al. 2021](sander2021), p. 4).',
        sources: ['yao2026', 'sander2021'],
      },
    ],
  },
  {
    id: 'birth',
    title: 'Live birth: on land first, or in the water; head first, or tail first',
    claims: [
      {
        text: 'On land first: Chaohusaurus’s “headfirst birth posture, which is unlikely to be a breech condition, strongly indicates a terrestrial origin of viviparity, in contrast to the traditional view”; “obligate marine amniotes appear to have evolved almost exclusively from viviparous land ancestors” ([Motani et al. 2014](motani2014), p. 1). Its authors grant that “the caudad skull orientation of embryonic Chaohusaurus does not necessarily suggest birth on land” (p. 5).',
        sources: ['motani2014'],
      },
      {
        text: 'Head-first proves little: “head-first birth is more prevalent in Ichthyopterygia than previously recognized … This weakens the support for the terrestrial ancestry of viviparity in Ichthyopterygia” ([Miedema et al. 2023](miedema2023), p. 1); “comparative data on extant taxa across amniotes show no clear relationship between birth orientation and habitat” (p. 9). Mixosaurus’s young lay both ways: “neither a strict tail-first or head-first orientation was maintained” ([Gu et al. 2026](gu2026), p. 12).',
        sources: ['miedema2023', 'gu2026'],
      },
      {
        text: 'In whales: Maiacetus’s foetus “is positioned for head-first birth, a universal birthing posture in large-bodied land mammals, but one that is anomalous in fully-aquatic marine mammals”, so “birth in semiaquatic protocetids still took place on land” ([Gingerich et al. 2009](gingerich2009), pp. 14–15). Yet in living whales, “while tail-first deliveries predominate, they are far from universal”: head-first births are 7% in killer whales and 14% in captive belugas, by one summary ([Miedema et al. 2023](miedema2023), p. 8).',
        sources: ['gingerich2009', 'miedema2023'],
      },
    ],
  },
  {
    id: 'pakicetus',
    title: 'Pakicetus: a wader on land, or a paddler',
    claims: [
      {
        text: 'A wader: “it is not likely that these waters were sufficiently deep for pakicetids to swim … these whales were waders, not swimmers” ([Bajpai et al. 2009](bajpai2009), p. 675); “all suggest that pakicetids were waders in shallow freshwater” ([Thewissen et al. 2009](thewissen2009), p. 278), though “this was not an ordinary land predator”, its orbits “located close together on top of the skull, as is common in aquatic animals” (p. 277).',
        sources: ['bajpai2009', 'thewissen2009'],
      },
      {
        text: 'A paddler: Pakicetus attocki, “Semiaquatic”, with “Quadrupedal paddling with caudal stabilization” ([Gingerich et al. 2019](gingerich2019), Table 8, p. 49); “Pakicetids including Pakicetus itself were interpreted as bridging quadrupedalism on land with quadrupedal paddling in water” (p. 48).',
        sources: ['gingerich2019'],
      },
      {
        text: 'The bones do not settle it: the ribs of Pakicetus are compact, but “unfortunately no large scale images of the sections are available so that the occurrence and size of an open medullary cavity remain unclear” ([Houssaye et al. 2015](houssaye2015), p. 19). Its card stays at the more cautious stage.',
        sources: ['houssaye2015'],
      },
    ],
  },
  {
    id: 'open-sea',
    title: 'When whales reached the open sea, and crossed oceans',
    claims: [
      {
        text: 'Crossing oceans still four-legged: “Protocetids are thus the first cetaceans to disperse as far as the Pacific Ocean, colonizing most epicontinental seas at low latitudes, nearly reaching a circum-tropical distribution while retaining functional, weight-bearing hind limbs”, by “an initial migration pathway across the South Atlantic” ([Lambert et al. 2019](lambert2019), p. 1357). “The ability of protocetids to colonize the oceans of the world implies that they were strong swimmers” ([Bajpai et al. 2009](bajpai2009), p. 676).',
        sources: ['lambert2019', 'bajpai2009'],
      },
      {
        text: 'Not in the open sea yet: “the occurrence of BMI in the long bones and ribs of the protocetids sampled is more compatible with suspended swimming in shallow waters than with a pelagic life”; “no protocetids are known to have been fully aquatic like later basilosaurids” ([Houssaye et al. 2015](houssaye2015), pp. 23, 3). Yet Aegicetus, a late protocetid, “was fully aquatic” to its describers ([Gingerich et al. 2019](gingerich2019), p. 52).',
        sources: ['houssaye2015', 'gingerich2019'],
      },
      {
        text: 'Agreed: the basilosaurids were “undoubtedly fully aquatic. From the known fossil record, they were also fully marine” ([Houssaye et al. 2015](houssaye2015), p. 3).',
        sources: ['houssaye2015'],
      },
    ],
  },
  {
    id: 'baleen',
    title: 'How baleen arose',
    claims: [
      {
        text: 'Teeth and baleen together, in the aetiocetids: an earlier study “argued that teeth and some form of baleen, even if only simple bristles, likely occurred simultaneously in aetiocetid mysticetes” ([Gatesy et al. 2022](gatesy2022), preprint p. 9); Aetiocetus weltoni “has 15 documented LPF” (lateral palatal foramina), which “imply baleen in extinct mysticetes” ([Ekdale et al. 2024](ekdale2024), p. 1 and title).',
        sources: ['gatesy2022', 'ekdale2024'],
      },
      {
        text: 'Suction first, baleen later: “Rather than driving the origin of mysticetes, baleen and filtering most likely only arose after an initial phase of suction-assisted raptorial feeding”, and “palatal vascularization is not always a clear correlate of baleen” ([Fordyce & Marx 2018](fordyceMarx2018), pp. 1670, 1673); “Instead of baleen, some aetiocetids may have possessed heightened gums” ([Marx et al. 2015](marx2015), p. 31).',
        sources: ['fordyceMarx2018', 'marx2015'],
      },
      {
        text: 'A retracted paper is not used: [Peredo et al. (2022)](doi:10.1038/s41598-022-15684-8), which held that the foramina “do not indicate baleen”, was retracted on 11 February 2025, after concerns were raised “about the reproducibility of the methods used and analysis of the data”; “The authors disagree with this retraction” ([the retraction note](peredo2025), p. 1).',
        sources: ['peredo2025'],
      },
    ],
  },
  {
    id: 'flukes',
    title: 'Tail flukes',
    claims: [
      {
        text: 'Shown in soft tissue: Prognathodon gives “the first indisputable evidence that derived mosasaurs were propelled by hypocercal tail fins” ([Lindgren et al. 2013](lindgren2013), p. 1), as the sea crocodiles have “A hypocercal tail fluke comparable to that of ichthyosaurs” ([Spindler et al. 2021](spindler2021), PDF p. 1). Earlier claims of mosasaur flukes “were dismissed as being based on poorly preserved specimens, or viewed as in conflict with existing skeletal evidence” ([Lindgren et al. 2013](lindgren2013), p. 2), by papers not read here.',
        sources: ['lindgren2013', 'spindler2021'],
      },
      {
        text: 'In whales, a fluke that may not have driven them: “Basilosaurids had a powerful tail with a terminal fluke and were clearly tail-powered swimmers like modern whales” ([Gingerich et al. 2009](gingerich2009), p. 2); but a decade later, “Dorudon atrox has a fluke proportion of 0.041 (4.1%), and Basilosaurus isis has a fluke proportion of 0.031 (3.1%) … Thus it is questionable whether Dorudon and Basilosaurus were tail-powered swimmers. A small fluke on a relatively long body may have served, initially, as a caudal stabilizer” ([Gingerich et al. 2019](gingerich2019), p. 50). The two papers share a first author.',
        sources: ['gingerich2009', 'gingerich2019'],
      },
      {
        text: 'Not known for the earlier whales: of Kutchicetus, “there is no evidence that Kutchicetus has a well-defined tail-fluke” ([Bajpai & Thewissen 2000](bajpaiThewissen2000), p. 1481); of Aegicetus, “It is doubtful that A. gehennae had a tail fluke” ([Gingerich et al. 2019](gingerich2019), p. 1). And a plesiosaur’s tail fin was “either vertically or horizontally oriented” ([Marx et al. 2025](marx2025), p. 1117).',
        sources: ['bajpaiThewissen2000', 'gingerich2019', 'marx2025'],
      },
    ],
  },
  {
    id: 'warm-blood',
    title: 'Warm blood',
    claims: [
      {
        text: 'For: in an ichthyosaur, “Our morphological and chemical detection of blubber – a hallmark of warm-blooded marine amniotes – … concurs with reconstructions of ichthyosaurs as homeotherms or regional endotherms” ([Lindgren et al. 2018](lindgren2018), MS p. 4); in plesiosaurs, “Our models reveal bone growth rates and RMRs for plesiosaurs that are in the range of birds, suggesting that plesiosaurs were endotherm” ([Fleischle et al. 2018](fleischle2018), p. 1).',
        sources: ['lindgren2018', 'fleischle2018'],
      },
      {
        text: 'The caution: no paper read here argues against, but the plesiosaur study warns that “Our models are influenced by the availability of comparative data, which are lacking for large marine amniotes, potentially skewing our results” ([Fleischle et al. 2018](fleischle2018), p. 1). For mosasaurs the paper that compared them, [Bernard et al. (2010)](doi:10.1126/science.1187443), could not be read, so their side is not given.',
        sources: ['fleischle2018'],
      },
    ],
  },
  {
    id: 'turtles',
    title: 'Where turtles began: in water, or digging on land',
    claims: [
      {
        text: 'In water: “Oxygen and sulfur isotope compositions clearly demonstrate that Odontochelys lived in a coastal marine environment submitted to some freshwater influence. Hence, it seems reasonable to consider that the typical turtle plastron indeed evolved in an aquatic context” ([Goedert et al. 2023](goedert2023), p. 8).',
        sources: ['goedert2023'],
      },
      {
        text: 'On land, digging: “fossoriality played an important role in the early evolution of turtles”; “the earliest known stem turtles occurred in terrestrial environments, likely associated with ponds and/or lakes, and Odontochelys perhaps represents an early excursion of turtles into near-shore marine environments” ([Lyson et al. 2016](lyson2016), MS pp. 8, 9). The isotope study notes too that “the specimens of Odontochelys were transported before their burial” (p. 7).',
        sources: ['lyson2016', 'goedert2023'],
      },
    ],
  },
  {
    id: 'legs-in-water',
    title: 'Pezosiren and Desmostylus: legs, but how much in the water',
    claims: [
      {
        text: 'Pezosiren, by its first description: “its aquatic adaptations suggest it likely spent most of its time in the water …, it probably locomoted in water using spinal extension combined with pelvic paddling”; by the 2026 study, “a predominantly terrestrial quadruped capable of moving through shallow water by substrate-walking rather than active swimming” ([Pérez-Ramos et al. 2026](perezRamos2026), pp. 3, 27).',
        sources: ['perezRamos2026'],
      },
      {
        text: 'Desmostylus: “all desmostylians had achieved an essentially, if not exclusively, aquatic lifestyle”, Desmostylus “a more active swimmer”; others “regarded desmostylians as slow, heavy, quadrupedal terrestrial or semi-aquatic animals like polar bears”, or “bottom walkers like hippopotamids” ([Hayashi et al. 2013](hayashi2013), pp. 1, 17). Both stay at legs, and swam with them, with these readings on their cards.',
        sources: ['hayashi2013'],
      },
    ],
  },
  {
    id: 'polycotylus',
    title: 'The pregnant Polycotylus: pregnancy, a meal, or chance',
    claims: [
      {
        text: 'Pregnancy: “The recent description of a pregnant specimen of Polycotylus latipinnis demonstrates that some plesiosaurs were viviparous”; “Our findings are consistent with the claim of viviparity in polycotylids” ([O’Keefe et al. 2019](okeefe2019), pp. 1, 2).',
        sources: ['okeefe2019'],
      },
      {
        text: 'Or not: “the LACM specimen is one fossil, and other hypotheses are possible to explain the cooccurrence, such as intrataxic predation or chance preservation” (p. 2): the young eaten by one of its kind, or the two buried together by chance.',
        sources: ['okeefe2019'],
      },
    ],
  },
  {
    id: 'kraken',
    title: 'The “Kraken”: an idea in an abstract, not a paper',
    claims: [
      {
        text: 'That the Shonisaurus skeletons of Quarry 2 were laid out by a giant cephalopod, a “Kraken”, was put forward only in a 2011 conference abstract, never in a peer-reviewed paper, so it is not set beside the study as an equal side. The peer-reviewed study finds that “Hypotheses ranging from stranding to mass mortality have been proposed for the skeletal concentration at Quarry 2, but none of them are well-supported by geologic or taphonomic evidence”, and proposes “a scenario tied to reproductive aggregation and/or seasonal migration” ([Kelley et al. 2022](kelley2022), MS ll. 64–66, 207).',
        sources: ['kelley2022'],
      },
    ],
  },
];

/** What could not be read in full here, so is left out or stood in for. */
export const UNREAD: Claim = {
  text: 'Some often-cited papers could not be read in full here. Finds left out for it: Keichousaurus with embryos (in Nature in 2004), Utatsusaurus, the placodonts, the Monte San Giorgio Mixosaurus with embryos, Temnodontosaurus, Ophthalmosaurus, Rhomaleosaurus, Kronosaurus, Tylosaurus and Plotosaurus, mosasaur embryos ([Caldwell & Lee 2001](doi:10.1098/rspb.2001.1796); [Field et al. 2015](doi:10.1111/pala.12165)), Himalayacetus, the oldest whale jaw, Georgiacetus, Aetiocetus weltoni, Waimanu ([Slack et al. 2006](doi:10.1093/molbev/msj124)), Kumimanu fordycei and Hesperornis. First descriptions stood in for by later papers, each named on its card: Cartorhynchus ([Motani et al. 2015](motani2015), with its corrigendum), Polycotylus ([O’Keefe & Chiappe 2011](doi:10.1126/science.1205689)), Odontochelys ([Li et al. 2008](doi:10.1038/nature07533)), Indohyus ([Thewissen et al. 2007](doi:10.1038/nature06343)), the pakicetid skeletons ([Thewissen et al. 2001](doi:10.1038/35095005)), Mystacodon ([Lambert et al. 2017](doi:10.1016/j.cub.2017.04.026)), Pezosiren ([Domning 2001](doi:10.1038/35098072)) and Puijila ([Rybczynski et al. 2009](doi:10.1038/nature07985)). Not read either: a 2025 dating of the Chaohu fauna ([Wang et al. 2025](doi:10.1016/j.palwor.2025.200963)) and the Grippia bonebed’s ecosystem ([Roberts et al. 2025](doi:10.1126/science.adx7390)), known here only as others report them; body temperatures from isotopes ([Bernard et al. 2010](doi:10.1126/science.1187443)); and the steps of marine adaptation ([Motani & Vermeij 2021](doi:10.1111/brv.12724)). A review of how extinct sea animals swam ([Gutarra & Rahman 2022](doi:10.1111/brv.12790)), open to read, was left out.',
  sources: ['motani2015'],
};
