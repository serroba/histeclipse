/**
 * Back to the water's Jurassic and Cretaceous reptiles (#1753), and the Triassic stem turtle:
 * ichthyosaurs with skin and embryos, plesiosaurs, mosasaurs, a sea crocodile and turtles. The
 * second part of `SEA_FINDS`, kept in a file of its own for length: see `finds.ts`. Pure.
 */

import type { SeaFind } from './finds';
import { pbdb } from './places';

/** Living sea turtles' eggs, as a read paper says: why the sea turtles are on the shore stage. */
const TURTLE_EGGS =
  'It is placed here as living sea turtles are: “three of the four living marine reptile lineages lay eggs on land … sea turtles invade pelagic environments yet they lay eggs” ([Motani 2009](motani2009), p. 228).';

export const MESOZOIC_FINDS = [
  {
    id: 'odontochelys',
    name: 'Odontochelys, the half-shelled turtle',
    animal: 'Odontochelys semitestacea, an early stem turtle: not one of the later sea turtles',
    stage: 'both',
    inferred: true,
    row: 'turtles',
    sea: {
      text: 'Legs with big claws, not flippers: “the terminal manual phalanges of Odontochelys are large, approximately 40% longer than the penultimate phalanges” ([Lyson et al. 2016](lyson2016), Fig. 3 caption). Its time in water is inferred from its bones’ chemistry: “δ18O values of Odontochelys are incompatible with a terrestrial lifestyle and imply a semi-aquatic to aquatic lifestyle” ([Goedert et al. 2023](goedert2023), p. 1).',
      sources: ['lyson2016', 'goedert2023'],
    },
    when: {
      text: 'Late Triassic, its age argued: “Late Triassic (lower Carnian)” ([Goedert et al. 2023](goedert2023), p. 1), “Odontochelys semitestacea (220 mya)” ([Lyson et al. 2016](lyson2016), MS p. 5), and the Tuvalian, 233.6–227.3 Ma, in the Paleobiology Database. 235.4 Ma here, the middle of the Carnian’s first third on the ICS chart, as the isotope paper has it.',
      sources: ['goedert2023', 'lyson2016', 'pbdb', 'ics'],
    },
    what: {
      text: '“the earliest stem turtle with a fully complete plastron”, with “an incompletely formed shell” (pp. 1, 2), found “in the marine sediments of the lower member of the Xiaowa Formation … near Guanling in Guizhou Province” (p. 2). The isotopes were sampled from “the paratype specimen (IVPP V 13240), which consists of a second complete articulated skeleton, only prepared in the ventral view; and a referred specimen (IVPP V 15653)” (pp. 8–9).',
      sources: ['goedert2023'],
    },
    argued: {
      text: 'Where turtles began. In water: “Oxygen and sulfur isotope compositions clearly demonstrate that Odontochelys lived in a coastal marine environment submitted to some freshwater influence. Hence, it seems reasonable to consider that the typical turtle plastron indeed evolved in an aquatic context” ([Goedert et al. 2023](goedert2023), p. 8). On land, digging: “Large manual claws is a feature shared by Eunotosaurus, Odontochelys, Proganochelys quenstedti …, and Palaeochersis …, supporting the hypothesis that fossoriality played an important role in the early evolution of turtles”, and “the earliest known stem turtles occurred in terrestrial environments, likely associated with ponds and/or lakes, and Odontochelys perhaps represents an early excursion of turtles into near-shore marine environments” ([Lyson et al. 2016](lyson2016), MS pp. 8, 9).',
      sources: ['goedert2023', 'lyson2016'],
    },
    unread: {
      text: 'Its first description, [Li et al. (2008)](doi:10.1038/nature07533), could not be read here; later papers stand in.',
      sources: ['goedert2023'],
    },
    where: pbdb('for Guanling County, between Xinpu and Yongning'),
  },
  {
    id: 'ichthyosaurus-doniford',
    name: 'Ichthyosaurus with an embryo, Doniford Bay',
    animal: 'Ichthyosaurus somersetensis, an Early Jurassic ichthyosaur',
    stage: 'born-at-sea',
    row: 'ichthyosaurs',
    sea: {
      text: '“The specimen also bears an embryo, which is only the third embryo known for Ichthyosaurus and the first to be positively identified to species level” (p. 575): “The embryo is positioned between the ribs, near the mid-posterior dorsal vertebrae” (p. 582).',
      sources: ['lomax2017'],
    },
    when: {
      text: '“the Early Jurassic (lower Hettangian) Blue Lias Formation, specifically the Caloceras johnstoni Ammonite Subzone of the Psiloceras planorbis Ammonite Zone (Bed 36)” (p. 575). The paper gives no age in millions of years: 201.1 Ma here, the middle of the Hettangian’s first third on the ICS chart.',
      sources: ['lomax2017', 'ics'],
    },
    what: {
      text: 'NLMH 106234, “a large, well-preserved and mostly articulated ichthyosaur skeleton”, though “the specimen is a composite as almost the entire tail has been added and other parts are reconstructed” (p. 575). Of the embryo, “There are 23 centra preserved …, although only 16 are articulated or associated”, and “The articulated vertebral column is 6.37 cm long” (p. 582).',
      sources: ['lomax2017'],
    },
    size: {
      text: 'The mother: “between 300 and 330 cm and it is thus the largest unequivocal example of the genus Ichthyosaurus” (p. 575); “The skull length is 57.5 cm” (p. 577). The embryo’s backbone, as kept, is 6.37 cm long (p. 582).',
      sources: ['lomax2017'],
    },
    argued: {
      text: 'One young or more: “Each of the three gravid females have just one embryo”; “This may be because remains of other embryos have not been preserved or were unknowingly removed during preparation. Alternatively, the presence of a single embryo may suggest that Ichthyosaurus carried just one embryo. But without more specimens, it is not possible to confirm this observation” (p. 583).',
      sources: ['lomax2017'],
    },
    where: {
      text: 'The paper gives “Doniford Bay, Watchet, Somerset, UK” (p. 575), and no coordinates. Its point is the Paleobiology Database’s for the Doniford Bay foreshore, from grid references: the same bay and ammonite zone, not the same bed.',
      sources: ['lomax2017', 'pbdb'],
    },
  },
  {
    id: 'stenopterygius',
    name: 'Stenopterygius with skin and blubber',
    animal: 'Stenopterygius, an Early Jurassic ichthyosaur',
    stage: 'sea',
    row: 'ichthyosaurs',
    sea: {
      text: 'Ichthyosaurs’ “anatomical specialisation towards an obligate marine existence” shows in “articulated skeletons with complete body outlines” from Holzmaden, which “reveal a combination of paired flippers, triangular dorsal fin and lunate tail” ([Lindgren et al. 2018](lindgren2018), MS p. 1). MH 432 holds no embryo. Stenopterygius “is known from multiple specimens” with embryos ([Lomax & Sachs 2017](lomax2017), p. 583), by a paper not read here, so this card stays at fully at sea.',
      sources: ['lindgren2018', 'lomax2017'],
    },
    when: {
      text: '“the Early Jurassic (Toarcian)” (MS p. 2). The paper gives no age in millions of years: 183.6 Ma here, the middle of the Early Toarcian, 184.2–182.9 Ma, as the Paleobiology Database gives it for the Holzmaden quarries.',
      sources: ['lindgren2018', 'pbdb'],
    },
    what: {
      text: '“a chemically untreated specimen (MH 432, Urweltmuseum Hauff, Holzmaden, Germany)”, its soft tissue “a buff-coloured to black coating that adheres to the outside of the postcranium, but also extends some distance beyond the periphery of the bones to produce a bedding-parallel outline of the animal”, with “A possible internal organ trace, interpreted as the liver” (MS p. 2). “The subcutaneous layer of MH 432 is >500 µm thick” (MS p. 3), read “as most probably representing fossilised blubber”; its pigment cells on the flank and not the belly are “compelling evidence that this individual was originally countershaded” (MS p. 4).',
      sources: ['lindgren2018'],
    },
    argued: {
      text: 'Warm blood: “Our morphological and chemical detection of blubber – a hallmark of warm-blooded marine amniotes – … concurs with reconstructions of ichthyosaurs as homeotherms or regional endotherms” (MS p. 4). What such outlines are is argued too: “genuine remnant soft parts”, or “in situ transformed organic matter, such as adipocere, or microorganismal replacement structures” (MS p. 2); its authors argue for remnant tissue.',
      sources: ['lindgren2018'],
    },
    where: pbdb('for a quarry at Holzmaden, set at the village'),
  },
  {
    id: 'plesiosaur-mh7',
    name: 'Plesiosaur MH 7, with skin and scales',
    animal: 'A plesiosaur, not named to genus or species by its paper',
    stage: 'sea',
    row: 'sauropterygians',
    sea: {
      text: 'A plesiosaur with flippers, as in “the classic life reconstruction of plesiosaurs … four propulsive flippers”, kept with “skin traces from around the tail and front flipper” (p. 1113). MH 7 holds no embryo; live birth in plesiosaurs is shown by Polycotylus.',
      sources: ['marx2025'],
    },
    when: {
      text: '“Lower Jurassic (∼183 Ma) Posidonia Shale of Germany”, the “Lower Jurassic (Lias εII6C, lower Toarcian) Posidonia Shale (Posidonienschiefer Formation)” (p. 1113). 183 Ma here.',
      sources: ['marx2025'],
    },
    what: {
      text: '“MH 7 was excavated from a quarry near Holzmaden in 1940”: “a virtually complete plesiosaur”, whose “tail integument was apparently scale-less and retains identifiable melanosomes, keratinocytes with cell nuclei, and the stratum corneum, stratum spinosum, and stratum basale of the epidermis”, while the flipper skin “integrates small, sub-triangular structures reminiscent of modern reptilian scales” (p. 1113). “The stratum spinosum of the tail skin in MH 7 is up to ∼215 µm thick, whereas the stratum corneum is relatively thin (∼15–25 µm)”; its keratinocytes “are ∼20 µm in diameter” (p. 1113).',
      sources: ['marx2025'],
    },
    argued: {
      text: 'What the flipper scales were for: they “may have stiffened the trailing edge during swimming”, or gave “traction on the seafloor during benthic ‘grazing.’ This is consistent with plesiosaur ‘bottom-walking’” (p. 1117). Thin skin or thick: “the combined depth of the stratum spinosum and stratum corneum in MH 7 (which was at least ∼250 µm) implies a thick epidermis, more compatible with that of living sea turtles” (p. 1117). Another plesiosaur, MB.R.1992, has a tail fin “either vertically or horizontally oriented” (p. 1117).',
      sources: ['marx2025'],
    },
    where: pbdb('for the Holzmaden plesiosaurs, set at the village'),
  },
  {
    id: 'metriorhynchid',
    name: 'Sea crocodiles with a tail fluke',
    animal:
      'Metriorhynchids, crocodylomorphs of the open sea: LF 3474 (cf. Dakosaurus), Dakosaurus DMA-JP-2009/001 and others',
    stage: 'sea',
    row: 'sea-crocodiles',
    sea: {
      text: '“Metriorhynchidae reached a degree of aquatic adaptation that is comparable to that of Ichthyosauria and probably the similarly built Mosasauridae. This comparability underlines the fully pelagic lifestyle of Metriorhynchidae” (PDF p. 33). Their hind feet were flippers: in one, “the terminal phalanx was encased by the outline of the hind flipper” (PDF p. 13). How they gave birth the paper does not discuss.',
      sources: ['spindler2021'],
    },
    when: {
      text: '“The Painten Plattenkalk … dates to the late Kimmeridgian (Ulmense subzone)”; the specimens range “from upper Kimmeridgian to lower Tithonian” (PDF p. 4). 150.1 Ma here, the middle of the Kimmeridgian’s last third on the ICS chart.',
      sources: ['spindler2021', 'ics'],
    },
    what: {
      text: '“A hypocercal tail fluke comparable to that of ichthyosaurs is present in metrorhynchids” (PDF p. 1). LF 3474, “Metriorhynchidae indet. (cf. Dakosaurus) … A new specimen from Painten, partially disarticulated and inferred to represent a burst carcass”: “The dorsal lobe of the fluke is incomplete but can be estimated from its discrete, darkly colored front edge. The hypocercal ventral lobe is largely complete” (PDF p. 5). Dakosaurus sp., DMA-JP-2009/001, is a “Nearly complete and articulated skeleton from Painten” (PDF p. 8). Their skin was “a uniform skin type lacking any traces of scales or scutes” (PDF p. 1).',
      sources: ['spindler2021'],
    },
    argued: {
      text: 'Their kin stayed by the shore: “It is believed that Teleosauroidea performed onshore basking” (PDF p. 33). Marks on the skin “may represent traces of epizoa or scars comparable to those of lamprey bites”, not confirmed (PDF p. 33).',
      sources: ['spindler2021'],
    },
    where: pbdb('for the Rygol Quarry near Painten'),
  },
  {
    id: 'dallasaurus',
    name: 'Dallasaurus, a mosasaur with legs',
    animal: 'Dallasaurus turneri, an early mosasaur, the basal member of Mosasaurinae',
    stage: 'both',
    row: 'mosasaurs',
    sea: {
      text: '“The new taxon retains plesiomorphic characters such as facultatively terrestrial limbs (plesiopedal)” (p. 177); its one claw found is “like most lizard unguals in being curved, claw-like”, a “distinct demonstration of the plesiomorphic condition of the limbs of Dallasaurus” (p. 188). Yet its hip bore no weight: “there was not a normal weight-supporting connection between the vertebral column and the pelvic girdle as in terrestrial lizards and other plesiopedal mosasaurs” (p. 185).',
      sources: ['bellPolcyn2005'],
    },
    when: {
      text: 'Late Cretaceous, “Middle Turonian (~92 Ma)” (p. 177): the bed is “probably within the upper limits of the Collignoniceras woollgari Zone … consequently assigned a date of 92 Ma” (p. 178). 92 Ma here.',
      sources: ['bellPolcyn2005'],
    },
    what: {
      text: 'The holotype, TMM 43209-1, “a fragmentary disarticulated skull and significant portions of a postcranial skeleton”, and referred bones, “a fragmentary disarticulated postcranial skeleton”, numbered DMNH 8121–8125, 8127–8141, 8143–8149, 8151–8157 and 8161–8180 (p. 178), from “Cedar Hill, Dallas County (Texas); Arcadia Park Shale” (p. 179). Its “limbs are doubtlessly present but are broken or otherwise rendered unrecognisable. One exception is the presence of a single ungual recovered in screening” (p. 188).',
      sources: ['bellPolcyn2005'],
    },
    size: {
      text: 'A “Small, plesiopedal mosasauroid” (p. 179); no body length is given.',
      sources: ['bellPolcyn2005'],
    },
    argued: {
      text: 'Mosasaurs may have gone to sea more than once: “adaptive limb modifications culminating in a flipper or paddle-like condition occurred independently within at least two, or possibly three, different lineages of mosasauroids” (p. 189).',
      sources: ['bellPolcyn2005'],
    },
    where: pbdb('for the find’s site near Cedar Hill'),
  },
  {
    id: 'platecarpus',
    name: 'Platecarpus with skin and a tail fin',
    animal: 'Platecarpus, a mosasaur',
    stage: 'sea',
    row: 'mosasaurs',
    sea: {
      text: 'Flippers and a fin on its tail: “Our study demonstrates that a streamlined body plan and crescent-shaped caudal fin were already well established in Platecarpus” (p. 1); its paddle scales “appear to become progressively larger distally” (p. 7). The paper says nothing of how it gave birth.',
      sources: ['lindgren2010'],
    },
    when: {
      text: '“the upper Santonian to lowermost Campanian part of the stratigraphic column” (p. 1). The paper gives no age in millions of years: 84.7 Ma here, the middle of the Santonian, 85.7–83.6 Ma, as the Paleobiology Database gives it for the find.',
      sources: ['lindgren2010', 'pbdb'],
    },
    what: {
      text: 'LACM 128319, from the “Smoky Hill Chalk Member of the Niobrara Chalk Formation in western Kansas, USA. It was in Logan County”, with “large portions of integument, a partial body outline, putative skin color markings, a downturned tail, branching bronchial tubes, and probable visceral traces” (p. 1).',
      sources: ['lindgren2010'],
    },
    size: {
      text: '“The largely intact skeleton of LACM 128319, 5.67 m long” (p. 1).',
      sources: ['lindgren2010'],
    },
    argued: {
      text: 'Its tail fin is read from its bones, not seen: “The presence of a deep caudal fin in Platecarpus is corroborated by meristic changes in vertebral centrum dimensions along the tail segment of LACM 128319” (p. 7). A fin’s soft outline is kept in Prognathodon (its card).',
      sources: ['lindgren2010'],
    },
    where: pbdb('for LACM 128319 in Logan County'),
  },
  {
    id: 'parahesperornis',
    name: 'Parahesperornis, a toothed diving bird',
    animal: 'Parahesperornis alexi, a hesperornithiform, a flightless diving bird',
    stage: 'both',
    row: 'hesperornithiforms',
    sea: {
      text: 'It swam with its feet: the hesperornithiforms were “the first known avian lineage to secondarily lose flight in exchange for the evolution of a highly derived foot-propelled diving lifestyle, thus representing the first lineage of truly aquatic birds”, “the earliest to become fully adapted for living in the marine realm” (p. 1). Its humerus “is a very slender bone, with a thin shaft”, its kind showing “extreme adaptations consistent with the loss of flight” (p. 59).',
      sources: ['bellChiappe2020'],
    },
    when: {
      text: '“the Smoky Hill Member of the Niobrara Chalk Formation, which spans approximately five million years, from 82–87 Ma (late Coniacian to early Campanian)” (p. 7). 84.5 Ma here, the middle of that span.',
      sources: ['bellChiappe2020'],
    },
    what: {
      text: 'The holotype KUVP 2287, “an almost complete skeleton preserving a nearly complete, albeit crushed and disarticulated skull; 16 cervical, 6 thoracic, and 5 free caudal vertebrae; sternum; clavicle; coracoid; humeri; pelvis; femora; patellae; fibula; tibiotarsi; tarsometatarsi; 25 pedal phalanges; and impressions of skin”, “discovered in 1894 by H. T. Martin in Graham County, Kansas” (p. 7); it “is the only hesperornithiform specimen for which skin impressions are known” (p. 82).',
      sources: ['bellChiappe2020'],
    },
    size: {
      text: '“a medium-sized hesperornithiform” (p. 2).',
      sources: ['bellChiappe2020'],
    },
    argued: {
      text: 'Which living divers they were like: “hesperornithiforms are more similar to cormorants and diving ducks than to loons or grebes, thus challenging the decades-old conventional notion that hesperornithiforms were most similar to the latter two groups” (p. 88).',
      sources: ['bellChiappe2020'],
    },
    where: pbdb('for KUVP locality Gra-2, Graham County'),
  },
  {
    id: 'elasmosaurus',
    name: 'Elasmosaurus, the long neck',
    animal: 'Elasmosaurus platyurus, a long-necked plesiosaur (an elasmosaurid)',
    stage: 'sea',
    inferred: true,
    row: 'sauropterygians',
    sea: {
      text: 'Inferred from its kind, as its paper is about its backbone only: plesiosaurs “are known for their very long neck and hydrofoil-like flippers” ([Fleischle et al. 2018](fleischle2018), p. 1).',
      sources: ['fleischle2018'],
    },
    when: {
      text: '“the Lower Campanian Sharon Springs Formation of western Kansas” (p. 1). The paper gives no age in millions of years: 81.7 Ma here, the middle of the Campanian’s first third on the ICS chart.',
      sources: ['sachs2013', 'ics'],
    },
    what: {
      text: 'The holotype ANSP 10081: “the maximum number of neck vertebrae preserved in E. platyurus is 72; this is only three vertebrae shorter than the recently described Albertonectes” (p. 1).',
      sources: ['sachs2013'],
    },
    size: {
      text: 'A “proposed maximum body length of ‘42 ft’ (~13 m)”, an earlier estimate the paper reports (p. 2).',
      sources: ['sachs2013'],
    },
    argued: {
      text: 'Its first describer had its neck for a tail: Cope at first “characterized E. platyurus by the ‘enormous length of [it’s] tail, and the relatively shorter cervical region’” (p. 1).',
      sources: ['sachs2013'],
    },
    where: pbdb('for the Elasmosaurus type locality, McAllaster Butte'),
  },
  {
    id: 'polycotylus',
    name: 'The pregnant Polycotylus',
    animal: 'Polycotylus latipinnis, a short-necked plesiosaur (a polycotylid)',
    stage: 'born-at-sea',
    row: 'sauropterygians',
    sea: {
      text: '“The recent description of a pregnant specimen of Polycotylus latipinnis demonstrates that some plesiosaurs were viviparous” (p. 1); “Our findings are consistent with the claim of viviparity in polycotylids” (p. 2). Its authors name other readings too, below.',
      sources: ['okeefe2019'],
    },
    when: {
      text: 'The paper gives no age. 77.9 Ma here, the middle of the Early to Middle Campanian, 83.6–72.2 Ma, as the Paleobiology Database gives it for the Sharon Springs Member of the Pierre Shale at the find’s ranch.',
      sources: ['okeefe2019', 'pbdb'],
    },
    what: {
      text: 'LACM 129639, the mother and her fetus, studied again: “the fetal material is certainly from a single individual, and is large, estimated at 28% of maternal length at the time of death” (pp. 1–2); “no propodials are present in the fetal skeleton …, so we sampled the left scapula” (p. 5). “The maternal femur measures 501 mm in greatest length, 25 mm longer than the maternal humerus” (p. 7).',
      sources: ['okeefe2019'],
    },
    size: {
      text: 'The fetus was 28% of its mother’s length at death (pp. 1–2); “The birth line indicates that the neonate was about 40% of maternal length when born” (p. 1).',
      sources: ['okeefe2019'],
    },
    argued: {
      text: 'Pregnancy, or something else: “the LACM specimen is one fossil, and other hypotheses are possible to explain the cooccurrence, such as intrataxic predation or chance preservation” (p. 2), that is, the young eaten by one of its kind, or the two buried together by chance.',
      sources: ['okeefe2019'],
    },
    unread: {
      text: 'Its first description, [O’Keefe & Chiappe (2011)](doi:10.1126/science.1205689), could not be read here; a later study of the same mother and fetus stands in.',
      sources: ['okeefe2019'],
    },
    where: pbdb('for the Charles Bonner Ranch, set within Logan County, Kansas, not at the find'),
  },
  {
    id: 'leviathanochelys',
    name: 'Leviathanochelys, Europe’s giant sea turtle',
    animal:
      'Leviathanochelys aenigmatica, a giant sea turtle (a chelonioid), not of Archelon’s kin',
    stage: 'shore',
    inferred: true,
    row: 'turtles',
    sea: {
      text: `Inferred: its paper does not discuss nesting, and no limb bone is kept. To its authors, “anatomical, histological, and myological evidence suggest that Leviathanochelys was one of the largest pelagic marine turtles to ever roam the Earth’s oceans” ([Castillo-Visa et al. 2022](castilloVisa2022), p. 7). ${TURTLE_EGGS}`,
      sources: ['castilloVisa2022', 'motani2009'],
    },
    when: {
      text: '“Middle Campanian, Upper Cretaceous” (p. 3), dated by benthic foraminifera (p. 2). 77.9 Ma here, the middle of the Campanian’s middle third on the ICS chart.',
      sources: ['castilloVisa2022', 'ics'],
    },
    what: {
      text: 'The holotype MCD9884: “Posterior portion of the carapace including the neural plates 5–8, both left and right fragmentary costals 5–8 and a putative vertebral centra … and a partial pelvic girdle”, from “Cal Torrades, Coll de Nargó (Lleida Province, Catalonia, North-eastern Spain). Lower part of the Perles Formation” (p. 3).',
      sources: ['castilloVisa2022'],
    },
    size: {
      text: '“The maximum width of the pelvis of Leviathanochelys was established at 889 mm … slightly larger than that of Archelon (810 mm wide)”; it “could be as large as Archelon, achieving a body length of up to 3.74 m”, though with “there not being any allometric correlation between the pelvis size and the total body length in marine turtles” (p. 7).',
      sources: ['castilloVisa2022'],
    },
    argued: {
      text: 'Giants more than once: “gigantism in marine turtles was acquired independently, by different lineages over time” (p. 7). And its pelvis’s odd process: “Although there is still some room for speculation, a plausible hypothesis is that the accessory pubic process could have served Leviathanochelys as an additional insertion point of the RA” (rectus abdominis) (p. 7).',
      sources: ['castilloVisa2022'],
    },
    where: pbdb('for Cal Torrades, estimated from a map'),
  },
  {
    id: 'archelon',
    name: 'Archelon, the giant sea turtle',
    animal: 'Archelon ischyros, a giant Late Cretaceous sea turtle (a protostegid)',
    stage: 'shore',
    inferred: true,
    row: 'turtles',
    sea: {
      text: `Inferred: no paper read says where Archelon laid its eggs. Its forelimbs were great flippers, “the massive forearms, which had a spread of from 16 to 20 feet”, the ulna part of “the huge forelimb that formed the propeller of the largest known marine testudinate” ([Wieland 1896](wieland1896), pp. 410, 408). ${TURTLE_EGGS}`,
      sources: ['wieland1896', 'motani2009'],
    },
    when: {
      text: 'Late Cretaceous, “the Fort Pierre Cretaceous of South Dakota” (p. 399), “the uppermost Fort Pierre” (p. 411). The paper gives no age in millions of years: 74.8 Ma here, the middle of the Campanian to Early Maastrichtian, 83.6–66 Ma, as the Paleobiology Database gives it for the site.',
      sources: ['wieland1896', 'pbdb'],
    },
    what: {
      text: '“The skeleton consists of carapace complete with ribs nearly entire, the procoraco scapulars and coracoids, one humerus complete, both femurs, radius and ulna, tibia and fibula one each, …, the pelvis entire” (p. 399); “The excavation of the ravine had no doubt broken down the portion containing the head and right forearm but a year or two since” (p. 411). It lay with “scales of a fish allied to Beryx … and a shark’s tooth—a very broad-toothed Lamna” (p. 412).',
      sources: ['wieland1896'],
    },
    size: {
      text: '“3·52 or 11 ft. 4 in.” long, “a very little less than the actual length” (p. 410), counting a head that was not found: “·60m is certainly the lowest cranial length that can be assigned” (p. 410). Of its arm span, “I favor the lower estimate” (p. 410).',
      sources: ['wieland1896'],
    },
    argued: {
      text: 'A rival in size: Leviathanochelys “could be as large as Archelon” ([Castillo-Visa et al. 2022](castilloVisa2022), p. 7).',
      sources: ['castilloVisa2022'],
    },
    where: {
      text: 'It was “obtained near the South Fork of the Cheyenne River, about 35 miles southeast of the Black Hills” ([Wieland 1896](wieland1896), p. 411); its point is the Paleobiology Database’s, based on a nearby landmark.',
      sources: ['wieland1896', 'pbdb'],
    },
  },
  {
    id: 'prognathodon',
    name: 'Prognathodon with a two-lobed tail fin',
    animal: 'Prognathodon, a mosasaur, probably a young one',
    stage: 'sea',
    row: 'mosasaurs',
    sea: {
      text: 'It keeps “a virtually complete, hydrofoil-like forelimb surrounded by skin impressions” (p. 2): “This specimen provides the first indisputable evidence that derived mosasaurs were propelled by hypocercal tail fins” (p. 1).',
      sources: ['lindgren2013'],
    },
    when: {
      text: 'Late Cretaceous: “the oldest fossils from the MCMF are early to mid-Maastrichtian in age, although the age of the remaining Cretaceous part of the formation is unknown (including its precise age in the Harrana area …)” (p. 2). 69.1 Ma here, the middle of the Maastrichtian on the ICS chart.',
      sources: ['lindgren2013', 'ics'],
    },
    what: {
      text: 'ERMNH HFV 197, “a largely articulated mosasaur skeleton that is complete, save for the head and distal fourth of the tail”, from “the Upper Cretaceous (Maastrichtian) Konservat-Lagerstätte of Harrana in central Jordan”: “the fossil preserves in great fidelity a gentle ventral tailbend and large portions of integument, revealing, for the first time in a mosasaur, the soft tissue outline of a tail fin” (p. 2).',
      sources: ['lindgren2013'],
    },
    size: {
      text: '“as preserved, ∼1.5 m in length” (p. 2), “conspicuously small by Prognathodon standards, a genus in which adult individuals sometime exceed 10 m in body length … here assumed to represent a juvenile” (p. 6).',
      sources: ['lindgren2013'],
    },
    argued: {
      text: 'Earlier claims of crescent tail flukes in mosasaurs “were dismissed as being based on poorly preserved specimens, or viewed as in conflict with existing skeletal evidence” (p. 2); a prediction of “an asymmetric hypocercal tail fluke” is “verified by the preserved soft tissues in ERMNH HFV 197”, though using its proportions for other mosasaurs “must be approached with caution” (p. 6).',
      sources: ['lindgren2013'],
    },
    where: {
      text: 'The paper gives no coordinates. Its point is the Paleobiology Database’s for the Harrana fauna, estimated from a map: the Harrana area, not the specimen’s quarry.',
      sources: ['lindgren2013', 'pbdb'],
    },
  },
] as const satisfies readonly SeaFind[];
