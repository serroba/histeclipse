/**
 * Flight, four times' Palaeozoic finds (#1763): Rhyniognatha, the argued "oldest flying insect";
 * Delitzschala, among the first winged insects; the Pennsylvanian nymphs and larvae; the
 * griffinflies of Commentry; and the earliest beetle. All but Rhyniognatha are insects, their
 * wings outgrowths of the body wall; Srokalarva's only by its lineage, the larva wingless. The
 * first part of `FLIGHT_FINDS`, kept in a file of its own for length: see `finds.ts`. Pure.
 */

import type { FlightFind } from './finds';
import { pbdb, pbdbAge } from './places';

/** Commentry's two griffinflies' age, as their paper gives it. */
const COMMENTRY_AGE = {
  text: '“approximately 300 Ma (Stephanian B/C)”, from the “Gzhelian outcrop of Commentry (France)” ([Nel et al. 2018](nel2018), p. 1). 300 Ma here, the paper’s.',
  sources: ['nel2018'],
} as const;

export const PALAEOZOIC_FINDS = [
  {
    id: 'rhyniognatha-hirsti',
    name: 'Rhyniognatha, the argued “oldest flying insect”',
    animal: 'Rhyniognatha hirsti, a mandibulate arthropod known from its jaws',
    stage: 'not-flier',
    row: 'rhyniognatha',
    wing: {
      text: 'No wing is kept: “The specimen is fragmentary, mainly preserving parts of the head, most notably the mandibles” ([Haug & Haug 2017](haugHaug2017), p. 2). Its wings were inferred from its jaws alone, and now “Rhyniognatha cannot be placed within crown-group Insecta” ([Long et al. 2026](long2026), p. 1).',
      sources: ['haugHaug2017', 'long2026'],
    },
    flew: {
      text: 'Flight no longer supported. It was “interpreted as the remains of one of the earliest flying insects” ([Haug & Haug 2017](haugHaug2017), p. 1); without it, the change shifts “the minimum age of winged insects by approximately 80 million years” ([Long et al. 2026](long2026), p. 1).',
      sources: ['haugHaug2017', 'long2026'],
    },
    when: {
      text: '“from the Early Devonian Rhynie chert (ca. 408 Ma)” ([Long et al. 2026](long2026), p. 1). 408 Ma here, the paper’s; the Paleobiology Database puts its collection 172777 in the Pragian, 413.0–410.6 Ma, older than the paper’s figure.',
      sources: ['long2026', 'pbdb'],
    },
    what: {
      text: 'Only mouthparts and bits of the head: “symmetrical, short, triangular mandibles, each bearing four teeth (contra two, three and five …)” ([Long et al. 2026](long2026), p. 3), in a single specimen, NHMUK PI In 38234, at the Natural History Museum, London.',
      sources: ['long2026'],
    },
    size: {
      text: 'Microscopic: the scale bars of its paper’s first figure are 50 μm ([Long et al. 2026](long2026), Fig. 1).',
      sources: ['long2026'],
    },
    argued: {
      text: 'What it is, three ways: an insect, “[Engel & Grimaldi (2004)](doi:10.1038/nature02291) argued that Rhynignatha [sic] hirsti is an insect ("hexapod") with certainty, most likely a representative of Pterygota” ([Haug & Haug 2017](haugHaug2017), p. 8); probably a myriapod, “Instead they make the interpretation as a myriapod more likely, possibly as a centipede” (p. 1), though “we cannot fully exclude an insect affinity of R. hirsti” (p. 10); or neither shown, its reading “places Rhyniognatha outside crown-group Dicondylia, but does not unambiguously resolve its affinity between early hexapods and myriapods” ([Long et al. 2026](long2026), p. 8).',
      sources: ['haugHaug2017', 'long2026'],
    },
    unread: {
      text: 'The paper that made it a winged insect, [Engel & Grimaldi 2004](doi:10.1038/nature02291), could not be read: it is given as the papers read quote it.',
      sources: ['haugHaug2017'],
    },
    where: pbdb('collection 172777, the Rhynie chert, set “estimated from map”'),
  },
  {
    id: 'delitzschala-bitterfeldensis',
    name: 'Delitzschala, among the oldest winged insects',
    animal: 'Delitzschala bitterfeldensis, a palaeodictyopteran',
    stage: 'body-wall',
    row: 'insects',
    wing: {
      text: 'Veined wings on the thorax: “right wings (length of mesothoracic wing 11 mm)” ([Brauckmann et al. 1996](brauckmann1996), p. 50). Its venation is described in its first description, which could not be read.',
      sources: ['brauckmann1996'],
    },
    flew: {
      text: 'A winged insect: “Delitzschala bitterfeldensis is the hitherto first exactly datable Lower Carboniferous pterygote insect” ([Brauckmann et al. 1996](brauckmann1996), p. 51), placed in “[Palaeoptera: Palaeodictyoptera: Spilapteridae Handlirsch, 1906]” (p. 49).',
      sources: ['brauckmann1996'],
    },
    when: {
      text: `Arnsbergian: Steinbach “placed this part in the E2 zone of the ammonoid sequence and thus in the Arnsbergian which now represents the uppermost part of the Lower Carboniferous” ([Brauckmann et al. 1996](brauckmann1996), p. 49); the paper gives no number. ${pbdbAge(325.25, 'Arnsbergian, 326.9–323.6 Ma', 132797)}`,
      sources: ['brauckmann1996', 'pbdb'],
    },
    what: {
      text: 'Wings and the end of the body: “right wings …, posterior part of the abdomen with right cercus” ([Brauckmann et al. 1996](brauckmann1996), p. 50), from a “Boring in the northern part of the deposits of the "Sandersdorf-Folge" … (close to Bitterfeld), Germany” (p. 49).',
      sources: ['brauckmann1996'],
    },
    size: {
      text: 'A forewing “11 mm” long ([Brauckmann et al. 1996](brauckmann1996), p. 50).',
      sources: ['brauckmann1996'],
    },
    argued: {
      text: 'The oldest? In 1996, “The oldest hitherto known species” ([Brauckmann et al. 1996](brauckmann1996), p. 47); a later claim of older winged insects in Poland, [Prokop, Nel & Hoch 2005](doi:10.1016/j.geobios.2003.11.006), could not be read, so it is one of the oldest here. Its authors then thought “the evolution of pterygotes started much earlier, at least in the early Devonian” (p. 47); a 2026 study moves the minimum age of winged insects the other way, “by approximately 80 million years” ([Long et al. 2026](long2026), p. 1).',
      sources: ['brauckmann1996', 'long2026'],
    },
    unread: {
      text: 'Its first description, [Brauckmann & Schneider 1996](doi:10.1127/njgpm/1996/1996/17), could not be read: a paper on its age by the same group stands in.',
      sources: ['brauckmann1996'],
    },
    where: pbdb(
      'collection 132797, a borehole in the Sandersdorf beds, set “based on nearby landmark”',
    ),
  },
  {
    id: 'haidilaozhen-cuiae',
    name: 'Haidilaozhen, a slow flier among the dragonflies’ kin',
    animal: 'Haidilaozhen cuiae, a stem relative of the dragonflies',
    stage: 'body-wall',
    row: 'insects',
    wing: {
      text: 'One narrow wing with a subnodus: “The occurrence of a subnodus decisively indicates that the species to which the new specimen belongs is a stem-Odonata” ([Yang, Ren & Béthoux 2023](yangRenBethoux2023), p. 7).',
      sources: ['yangRenBethoux2023'],
    },
    flew: {
      text: 'Slowly, its paper argues: “The repeated acquisition of butter knife-shaped wing can be related to slow speed flight and, in turn, predator avoidance” ([Yang, Ren & Béthoux 2023](yangRenBethoux2023), p. 1).',
      sources: ['yangRenBethoux2023'],
    },
    when: {
      text: '“a new, 315 Ma occurrence” ([Yang, Ren & Béthoux 2023](yangRenBethoux2023), p. 1), of “early Moscovian (Bolsovian), Middle Pennsylvanian” age (p. 7). 315 Ma here, the paper’s.',
      sources: ['yangRenBethoux2023'],
    },
    what: {
      text: 'The holotype CNU-NX1-466, one wing in “two complementary imprints” ([Yang, Ren & Béthoux 2023](yangRenBethoux2023), p. 7), from the “Xiaheyan locality (Ningxia Autonomous Region, Popular Republic of China); Yanghugou Formation” (p. 7).',
      sources: ['yangRenBethoux2023'],
    },
    size: {
      text: '“wing length 21.8 mm, width 3.5 mm; base narrow” ([Yang, Ren & Béthoux 2023](yangRenBethoux2023), p. 7).',
      sources: ['yangRenBethoux2023'],
    },
    where: pbdb('collection 231946, the Peacock 1 outcrop at Xiaheyan'),
  },
  {
    id: 'srokalarva-berthei',
    name: 'Srokalarva, the oldest larva of an insect that metamorphoses',
    animal: 'Srokalarva berthei, a holometabolan larva',
    stage: 'body-wall',
    lineageOnly: true,
    row: 'insects',
    wing: {
      text: 'By its lineage only: the larva has no wings. In its group, “nonreproductive and wingless larvae differ significantly in morphology and life habits from their reproductive and mostly winged adults, separated by a resting stage, the pupa” ([Haug et al. 2015](haug2015), p. 1).',
      sources: ['haug2015'],
    },
    flew: {
      text: 'Not the larva: it had “a caterpillar-like body plan and head structures indicating herbivory” ([Haug et al. 2015](haug2015), p. 1).',
      sources: ['haug2015'],
    },
    when: {
      text: '“a 311 million-year-old specimen, the oldest known holometabolous larva, from the Mazon Creek deposits of Illinois, U.S.A.” ([Haug et al. 2015](haug2015), p. 1); its erratum gives the “late Moscovian Age, ca. 311 Ma” ([Haug et al. 2016](haug2016Erratum)). 311 Ma here, the papers’.',
      sources: ['haug2015', 'haug2016Erratum'],
    },
    what: {
      text: 'One specimen, MCP-322, part and counterpart: “The head is ovoidal, downwardly oriented … The abdomen has ten segments … The anterior eight segments bear clawless leglets” ([Haug et al. 2015](haug2015), p. 1). It “is deposited in the Geology Department of the Field Museum of Natural History, Chicago” ([Haug et al. 2016](haug2016Erratum)).',
      sources: ['haug2015', 'haug2016Erratum'],
    },
    size: {
      text: '“Elongate sclerotized arthropod of about 22 mm length” ([Haug et al. 2016](haug2016Erratum)).',
      sources: ['haug2016Erratum'],
    },
    argued: {
      text: '“The holometabolous identity of the single specimen of Srokalarva berthei repeatedly has been questioned …, but without examination of the fossil” ([Haug et al. 2015](haug2015), p. 2). Its name dates from 2016: the 2015 description “did not fully meet the criteria of availability as defined by the ICZN”, and “The date of publication of the nomenclatural acts is the date that this addendum has been published” ([Haug et al. 2016](haug2016Erratum)).',
      sources: ['haug2015', 'haug2016Erratum'],
    },
    where: pbdb('collection 122493, Pit 11 at Braidwood, Mazon Creek, set “estimated from map”'),
  },
  {
    id: 'mischoptera-douglassi-larva',
    name: 'Mischoptera, a nymph with wing pads',
    animal: 'Mischoptera douglassi, a megasecopteran nymph',
    stage: 'body-wall',
    row: 'insects',
    wing: {
      text: 'Wing pads on the nymph’s thorax: “detail of prothoracic lateral spines, meso- and metathoracic wing pads” ([Prokop et al. 2019](prokop2019), p. 5, Fig. 3a).',
      sources: ['prokop2019'],
    },
    flew: {
      text: 'Argued for its older nymphs: “Megasecopteran and diaphanopterodean nymphs were shrouded in dense dorsal outgrowths …, but also had articulated wings and older nymphs could probably fly” ([Shear & Kukalová-Peck 1990](shearKukalovaPeck1990), p. 1819). The 2019 paper does not say so.',
      sources: ['shearKukalovaPeck1990', 'prokop2019'],
    },
    when: {
      text: `“Late Carboniferous, Mazon Creek, IL, USA” ([Prokop et al. 2019](prokop2019), p. 5). ${pbdbAge(308.6, 'Westphalian D, 309.8–307.4 Ma', 124839)}`,
      sources: ['prokop2019', 'pbdb'],
    },
    what: {
      text: 'The nymph HTP 1232, with “filamentous projections as supposed tracheal gills” ([Prokop et al. 2019](prokop2019), p. 4); “While the presence of tracheal gills was not unequivocally confirmed in this group, the supposed long projections with unknown function were reported and illustrated from early larval instars” (p. 5).',
      sources: ['prokop2019'],
    },
    argued: {
      text: 'Were such nymphs on land or in water, their wing pads free or fused? Both ways, in the disputes.',
      sources: ['prokop2019', 'shearKukalovaPeck1990'],
    },
    where: pbdb('collection 124839, Pit 11 at Benson’s, Mazon Creek, entered for Mischoptera sp.'),
  },
  {
    id: 'katosaxoniapteron-brauneri',
    name: 'Katosaxoniapteron, nymphs with wing pads and gill-like flaps',
    animal: 'Katosaxoniapteron brauneri, a palaeodictyopteran known from its larvae',
    stage: 'body-wall',
    row: 'insects',
    wing: {
      text: 'Wing pads with a joint forming: “mesothorax larger than prothorax with clearly developing articular joint of mesothoracic wing pads consisting of axillary sclerites … and broadly fused posteriorly, forewing pads in perpendicular position relative to the body axis” ([Prokop et al. 2023](prokop2023), p. 3); “The similar form and articulation in larvae of K. brauneri from Piesberg (Fig. 1f), indicate limited mobility” (p. 4).',
      sources: ['prokop2023'],
    },
    flew: {
      text: 'Not as larvae, which had “delicate dorsolateral and lamellate caudal abdominal gills that support an aquatic or at least semiaquatic lifestyle” ([Prokop et al. 2023](prokop2023), p. 1).',
      sources: ['prokop2023'],
    },
    when: {
      text: `“Late Carboniferous (Pennsylvanian: Moscovian - Westphalian D/Asturian)” ([Prokop et al. 2023](prokop2023), p. 8). ${pbdbAge(308.6, 'Westphalian D, 309.8–307.4 Ma', 122518)}`,
      sources: ['prokop2023', 'pbdb'],
    },
    what: {
      text: 'Moulted skins of several instars, the holotype Pal1242ab and nine more ([Prokop et al. 2023](prokop2023), p. 8), placed in their order “based on the form and structure of the wing pads as well as characteristic abdominal outgrowths, although the distinctive haustellate mouthparts are not preserved on any specimen” (p. 4).',
      sources: ['prokop2023'],
    },
    argued: {
      text: 'Wings from gills? “the primary function and driving force for the evolution of the precursors of wing pads and their abdominal homologues could be respiration” ([Prokop et al. 2023](prokop2023), p. 1). The authors give the other view: “Nevertheless, the current scenario widely supports a terrestrial ancestor for pterygotes with terrestrial Zygentoma (silverfish) as a sister group of Pterygota” (p. 2).',
      sources: ['prokop2023'],
    },
    where: pbdb('collection 122518, the Piesberg quarry near Osnabrück'),
  },
  {
    id: 'meganeura-monyi',
    name: 'Meganeura, the griffinfly of Commentry',
    animal: 'Meganeura monyi, a giant griffinfly, a stem relative of the dragonflies',
    stage: 'body-wall',
    row: 'insects',
    wing: {
      text: 'Mostly wings, poorly kept: “Although Meganeura monyi is the iconic giant dragonfly, it is poorly preserved” ([Nel et al. 2018](nel2018), p. 1). The type specimen shows the “Distal part of right wings” ([Yang, Ren & Béthoux 2023](yangRenBethoux2023), p. 7, Fig. 3).',
      sources: ['nel2018', 'yangRenBethoux2023'],
    },
    flew: {
      text: 'A hunter on the wing: “Gigantic Protodonata of the Upper Carboniferous, top aerial predators, superbly adapted to catch large prey on the wing or to snatch them from perches” ([Shear & Kukalová-Peck 1990](shearKukalovaPeck1990), p. 1824, a caption to reconstructions).',
      sources: ['shearKukalovaPeck1990'],
    },
    when: COMMENTRY_AGE,
    what: {
      text: 'The type specimen MNHN.F.R51142, which [Yang, Ren & Béthoux 2023](yangRenBethoux2023) call the holotype (p. 7), and others the lectotype; its legs had “strong spines on the tibiae and tarsi” ([Nel et al. 2018](nel2018), p. 3).',
      sources: ['yangRenBethoux2023', 'nel2018'],
    },
    size: {
      text: 'Its wingspan is given three ways, each in the disputes: “about 63 cm, according to [Carpenter (1960)](doi:10.1155/1960/35196)” ([Shear & Kukalová-Peck 1990](shearKukalovaPeck1990), p. 1820), “exceeding 70 cm” ([Harrison et al. 2010](harrison2010), p. 1937) and “ca. 700 mm” ([Nel et al. 2018](nel2018), p. 3).',
      sources: ['shearKukalovaPeck1990', 'harrison2010', 'nel2018'],
    },
    unread: {
      text: 'Its first description, of 1884, and the revision of the griffinflies, [Nel et al. 2009](doi:10.1127/pala/289/2009/89), could not be read: later papers stand in.',
      sources: ['nel2018'],
    },
    where: pbdb('collection 103635, Commentry, set “based on nearby landmark”'),
  },
  {
    id: 'meganeurites-gracilipes',
    name: 'Meganeurites, a griffinfly with its head: a hawker',
    animal: 'Meganeurites gracilipes, a griffinfly',
    stage: 'body-wall',
    row: 'insects',
    wing: {
      text: 'Long wings without the dragonflies’ nodal flexion: “the absence of nodal flexion structure in Meganeuridae probably prevented them from achieving flight performances similar to those of the true Odonata, viz. with the capacity to twist and make abrupt, directional changes while in flight” ([Nel et al. 2018](nel2018), p. 3).',
      sources: ['nel2018'],
    },
    flew: {
      text: '“Using modern odonates as an analogue, meganeurids would have been ‘hawkers’, patrolling above large rivers, ancient lakes, open forests, or even above the canopy, rather than ‘perchers’” ([Nel et al. 2018](nel2018), p. 3).',
      sources: ['nel2018'],
    },
    when: COMMENTRY_AGE,
    what: {
      text: '“The holotype of M. gracilipes is fairly complete … with the head, thorax, and much of the legs, wings, and basal part of the abdomen complete, albeit compressed” ([Nel et al. 2018](nel2018), p. 1); its jaws were “strong, robust, and with large, sharply acute teeth … The mandibular form and dentition demonstrates that M. gracilipes, and likely all species of the family Meganeuridae, were predators” (p. 3).',
      sources: ['nel2018'],
    },
    size: {
      text: '“the large wingspan of M. gracilipes (ca. 320 mm)” ([Nel et al. 2018](nel2018), p. 3).',
      sources: ['nel2018'],
    },
    argued: {
      text: 'Older heads were drawn from a doctored fossil, “Meganeurula selysii in which the head and thorax are unfortunately artefacts produced by over preparation” ([Nel et al. 2018](nel2018), p. 1), with “false ‘mandibles’ carved in matrix” (p. 2, Fig. 1); the 1990 review drew a “Meganeurula selysii female (France; original reconstructions by J.K.-P., based on the holotypes)” ([Shear & Kukalová-Peck 1990](shearKukalovaPeck1990), p. 1824).',
      sources: ['nel2018', 'shearKukalovaPeck1990'],
    },
    where: pbdb('collection 121979, Commentry, set “based on nearby landmark”'),
  },
  {
    id: 'coleopsis-archaica',
    name: 'Coleopsis, the earliest beetle, its hind wings showing',
    animal: 'Coleopsis archaica, a stem-group beetle',
    stage: 'body-wall',
    row: 'insects',
    wing: {
      text: 'Hind wings under hardened forewings: “The rounded apical part of the membranous hind wings, clearly visible on the right body side (Fig. 1), distinctly projects beyond the elytral apex. The exposed apical wing portion does not show any trace of folding or rolling, and no veins are visible on this region” ([Schädel et al. 2022](schadel2022), p. 501); the elytra “cover the metathorax and abdomen in a loose tent-like manner” (p. 495).',
      sources: ['schadel2022'],
    },
    flew: {
      text: 'Not tested: the paper describes its membranous hind wings, not its flight ([Schädel et al. 2022](schadel2022), p. 501).',
      sources: ['schadel2022'],
    },
    when: {
      text: '“Slightly older sediments (also part of the Meisenheim Formation) have been dated to an age of 297.0 ± 3.2 million years … This suggests a late Asselian or earliest Sakmarian age for the fossil” ([Schädel et al. 2022](schadel2022), p. 497). 293.52 Ma here, the boundary of the Asselian and the Sakmarian on the ICS chart.',
      sources: ['schadel2022', 'ics'],
    },
    what: {
      text: '“the holotype of †C. archaica is the oldest specimen that can unambiguously be identified as a beetle” ([Schädel et al. 2022](schadel2022), p. 497): ZfB 3315, from “a small outcrop near the village Grügelborn near the town St. Wedel in the municipality of Freisen (Saarland, Germany)” (p. 497).',
      sources: ['schadel2022'],
    },
    size: {
      text: '“The slender beetle is 7.8 mm long (including mandibles and elytra) and reaches its maximum width of 2.5 mm” ([Schädel et al. 2022](schadel2022), p. 498).',
      sources: ['schadel2022'],
    },
    argued: {
      text: 'Rearrangements of the stem beetles by others “are not based on shared derived features”, so “they are irrelevant in a phylogenetic and evolutionary context” ([Schädel et al. 2022](schadel2022), p. 495); the length of its hind wings was “clearly underestimated” before (p. 505). Its first description, [Kirejtshuk et al. 2014](doi:10.1080/14772019.2013.821530), could not be read: this redescription stands in.',
      sources: ['schadel2022'],
    },
    where: pbdb('collection 156248, Grügelborn'),
  },
] as const satisfies readonly FlightFind[];
