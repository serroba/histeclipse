/**
 * The road to mammals' therapsid finds (#1759), from the middle Permian across the end-Permian:
 * Anteosaurus, the Kotelnich gorgonopsians, Euchambersia, a young biarmosuchian, Inostrancevia in
 * Mozambique, Lystrosaurus across the boundary, its embryo and its Antarctic tusks, and the early
 * cynodont Thrinaxodon in its burrow. All have a reptile-like jaw joint, stated where the paper
 * describes it, inferred where not, unknown where no jaw is kept. The second part of
 * `SYNAPSID_FINDS`, kept in a file of its own for length: see `finds.ts`. Pure.
 */

import type { SynapsidFind } from './finds';
import { pbdb, pbdbAge, stageAge } from './places';

/** The Kotelnich gorgonopsians' place. */
const KOTELNICH = pbdb(
  'collection 28854, Kotelnich on the Vyatka River, set “estimated from map”: the paper gives no coordinates',
);

/** The Kotelnich gorgonopsians' age, argued. */
const KOTELNICH_AGE = `Argued, latest middle Permian or early late Permian: an earlier study “considered the Kotelnich faunal complex to be latest Guadalupian in age”, while more recent work suggests that “the bulk of the Pristerognathus AZ may actually be early Lopingian” ([Kammerer & Masyutin 2018](kammererMasyutin2018), p. 4). ${pbdbAge(262.07, '264.28–259.857 Ma', 28854)}`;

/** BP/1/9332's place, the Lystrosaurus finds' pin. */
const BP_1_9332 =
  'the GPS of the specimen BP/1/9332, S 30° 20′ 12.8″ E 25° 55′ 41.5″, on the farm Nooitgedacht 68 ([Benoit et al. 2026](benoit2026), p. 5)';

export const THERAPSID_FINDS = [
  {
    id: 'anteosaurus-bp1-7074',
    name: 'A young Anteosaurus, BP/1/7074',
    animal: 'Anteosaurus magnificus, a large dinocephalian predator: a juvenile’s skull',
    stage: 'reptile',
    sure: 'inferred',
    row: 'dinocephalians',
    jaw: {
      text: 'Not described: its paper reads the braincase and the inner ear, not the jaw joint ([Benoit et al. 2021](benoit2021Anteosaurus)), so a reptile-like joint is inferred from its grade.',
      sources: ['benoit2021Anteosaurus'],
    },
    when: {
      text: 'Dinocephalians “are restricted to the middle Permian (265–260 Ma)” ([Benoit et al. 2021](benoit2021Anteosaurus), p. 29); this skull is from the Moordenaars Member, below “a U–Pb zircon date (CA-TIMS method) of 260.259 ± 0.081 Ma from a tuff near the top of the Tapinocephalus AZ” ([Day et al. 2015](day2015), Abstract). 262.5 Ma here, the middle of the dinocephalians’ range.',
      sources: ['benoit2021Anteosaurus', 'day2015'],
    },
    what: {
      text: 'A disarticulated skull, about “one-third the maximum size for Anteosaurus” ([Benoit et al. 2021](benoit2021Anteosaurus), p. 32), its inner ear read too: “No cochlear canal is present” (p. 32). Read as “a more agile and rapidly moving predator than previously considered … far removed from the sluggish amphibious lifestyle that has been proposed for anteosaurids by some authors” (p. 35).',
      sources: ['benoit2021Anteosaurus'],
    },
    size: {
      text: 'The skull 280 mm long, the animal estimated at 71,031 g ([Benoit et al. 2021](benoit2021Anteosaurus), Table 1, p. 31).',
      sources: ['benoit2021Anteosaurus'],
    },
    argued: {
      text: 'Its group’s end: “Our results permit a temporal association between the extinction of dinocephalian therapsids and the LIP volcanism at Emeishan”, though “there is as yet no robust geochemical evidence to support an increased volcanic influence in the Karoo” ([Day et al. 2015](day2015), Abstract, Discussion). Warm or not: oxygen isotopes count Anteosaurus among Permian therapsids, “supporting the ectothermic status of these therapsids” ([Rey et al. 2017](rey2017), p. 4).',
      sources: ['day2015', 'rey2017'],
    },
    where: pbdb(
      'collection 176355, “Buffelsvlei”, an Anteosaurus site in the Beaufort West district, not the skull’s farm, Bullekraal, which the database does not have',
    ),
  },
  {
    id: 'viatkogorgon-kotelnich',
    name: 'Viatkogorgon at Kotelnich',
    animal: 'Viatkogorgon ivakhnenkoi, a gorgonopsian, holotype PIN 2212/61',
    stage: 'reptile',
    sure: 'stated',
    row: 'gorgonopsians',
    jaw: {
      text: '“The quadrate is preserved in articulation with the articular” ([Kammerer & Masyutin 2018](kammererMasyutin2018), p. 17); “The articular is typical of gorgonopsians, with a ventrally-protruding retroarticular process” (p. 17).',
      sources: ['kammererMasyutin2018'],
    },
    when: { text: KOTELNICH_AGE, sources: ['kammererMasyutin2018', 'pbdb'] },
    what: {
      text: '“Holotype: PIN 2212/61, a complete skeleton from the Kotelnich locality” ([Kammerer & Masyutin 2018](kammererMasyutin2018), p. 14), “one of the most complete gorgonopsian specimens in the world, with nearly the entire postcranium preserved intact, including elements very rarely preserved in therapsid specimens, such as the gastralia. Regrettably, the skull is poor by comparison” (p. 14).',
      sources: ['kammererMasyutin2018'],
    },
    argued: {
      text: 'At the base of the gorgonopsians, “they are recovered as the most basal gorgonopsians in our analysis” ([Kammerer & Masyutin 2018](kammererMasyutin2018), p. 26), and kept apart from Africa’s: “Endemism in gorgonopsians was previously unsuspected, and is surprising considering the many Russo-African sister-taxon relationships in other therapsid groups” (p. 25). A later skull argues otherwise: see the disputes.',
      sources: ['kammererMasyutin2018'],
    },
    where: KOTELNICH,
  },
  {
    id: 'nochnitsa-kpm310',
    name: 'Nochnitsa, the earliest-diverging gorgonopsian',
    animal: 'Nochnitsa geminidens, a small gorgonopsian, holotype KPM 310',
    stage: 'reptile',
    sure: 'inferred',
    row: 'gorgonopsians',
    jaw: {
      text: 'Inferred: “Although the articular is not exposed in this specimen, the proximity of the reflected lamina to the ventral part of the squamosal that borders the quadrate necessitates that this taxon would have the reflected lamina very close to the jaw articulation, which is the primitive condition for therapsids” ([Kammerer & Masyutin 2018](kammererMasyutin2018), p. 13).',
      sources: ['kammererMasyutin2018'],
    },
    when: { text: KOTELNICH_AGE, sources: ['kammererMasyutin2018', 'pbdb'] },
    what: {
      text: '“a nearly complete skull and lower jaws with articulated vertebrae, ribs, and partial right forelimb” ([Kammerer & Masyutin 2018](kammererMasyutin2018), p. 5), its “upper postcanine tooth row, composed of pairs of teeth (a small anterior and larger posterior) separated by diastemata” (p. 1).',
      sources: ['kammererMasyutin2018'],
    },
    size: {
      text: '“The skull is relatively small for a gorgonopsian (82 mm dorsal length)” ([Kammerer & Masyutin 2018](kammererMasyutin2018), p. 5).',
      sources: ['kammererMasyutin2018'],
    },
    argued: {
      text: 'Earliest on the tree, not in time: “Nochnitsa representing the earliest-diverging gorgonopsian genus” ([Kammerer & Masyutin 2018](kammererMasyutin2018), p. 1), but “It is unlikely that this is actually indicative of an earlier age for the Kotelnich locality than middle Permian gorgonopsian-bearing strata in South Africa” (p. 26).',
      sources: ['kammererMasyutin2018'],
    },
    where: KOTELNICH,
  },
  {
    id: 'euchambersia-venom',
    name: 'Euchambersia, a venomous therocephalian?',
    animal: 'Euchambersia mirabilis, a therocephalian with a deep pit in front of its eye',
    stage: 'unknown',
    sure: 'unknown',
    row: 'therocephalians',
    jaw: {
      text: '“No lower jaw is known” ([Benoit et al. 2017](benoit2017), p. 3). A reptile-like joint by its grade only.',
      sources: ['benoit2017'],
    },
    when: {
      text: '“from the Late Permian Cistecephalus Assemblage Zone (~257Ma)” ([Benoit et al. 2017](benoit2017), p. 1). 257 Ma here.',
      sources: ['benoit2017'],
    },
    what: {
      text: 'Two skulls, the holotype NHMUK R5696, “a large and distorted skull”, and BP/1/4009, “a smaller, undistorted, but poorly preserved skull” ([Benoit et al. 2017](benoit2017), p. 3); “Euchambersia lacks any postcanine teeth” (p. 10).',
      sources: ['benoit2017'],
    },
    size: {
      text: 'Basal skull lengths of 122 mm for NHMUK R5696 and 80 mm for BP/1/4009 ([Benoit et al. 2017](benoit2017), Table 1, p. 5).',
      sources: ['benoit2017'],
    },
    argued: {
      text: 'Venom or not, in the same paper: the anatomy “supports the venomous Euchambersia hypothesis, though it does not definitively prove it” ([Benoit et al. 2017](benoit2017), p. 16), and “a ganglion could possibly have been present in the maxillary fossa instead of a venom gland” (p. 1). The rest is in the disputes.',
      sources: ['benoit2017'],
    },
    where: {
      text: 'Its point is the Paleobiology Database’s collection 196819, “Farm Vanwyksfontein, Norvalspont”, its one Euchambersia collection; the paper names no farm, only that both skulls “come from the same horizon within the Cistecephalus Assemblage Zone” ([Benoit et al. 2017](benoit2017), p. 3).',
      sources: ['pbdb', 'benoit2017'],
    },
  },
  {
    id: 'rubidgina-rc55',
    name: 'A young biarmosuchian, RC 55',
    animal: 'RC 55, the holotype of Rubidgina angusticeps, now an indeterminate biarmosuchian',
    stage: 'reptile',
    sure: 'stated',
    row: 'biarmosuchians',
    jaw: {
      text: '“the jaw articulation is complete and well preserved in RC 55”: the quadrate has “a smooth surface that articulates with the articular”, and the quadratojugal “participates in the jaw articulation with the quadrate on the skull, and the articular and the angular on the lower jaw” ([Duhamel et al. 2021](duhamel2021), p. 12).',
      sources: ['duhamel2021'],
    },
    when: {
      text: 'Collected in 1940 on the farm Wellwood, in rocks “likely Cistecephalus AZ, ~256 Ma” ([Duhamel et al. 2021](duhamel2021), p. 3). 256 Ma here.',
      sources: ['duhamel2021'],
    },
    what: {
      text: '“an almost complete skull with lower jaws” ([Duhamel et al. 2021](duhamel2021), p. 5), a juvenile’s: young biarmosuchians have “relatively large orbits, open cranial sutures, and incomplete ossification of the braincase and bony labyrinth” (p. 1).',
      sources: ['duhamel2021'],
    },
    size: {
      text: '“The orbit is relatively large (3 cm diameter) in comparison to the skull length (7.5 cm)” ([Duhamel et al. 2021](duhamel2021), p. 5).',
      sources: ['duhamel2021'],
    },
    argued: {
      text: 'Its name: once Rubidgina, then “a potential juvenile of the non-burnetiamorph biarmosuchian Herpetoskylax hopsoni” ([Duhamel et al. 2021](duhamel2021), pp. 3–4), now “indeterminate within this clade because of its juvenile condition and lack of diagnostic characters” (p. 5).',
      sources: ['duhamel2021'],
    },
    unread: {
      text: 'No full description of Biarmosuchus itself could be read; this South African biarmosuchian, its jaw joint described, stands in for it ([Duhamel et al. 2021](duhamel2021)).',
      sources: ['duhamel2021'],
    },
    where: pbdb(
      'collection 174717, “Wellwood (Cistecephalus Assemblage Zone)”, the farm’s point, not tied to RC 55: the paper gives no coordinates',
    ),
  },
  {
    id: 'inostrancevia-africana',
    name: 'Inostrancevia in Mozambique',
    animal: 'Inostrancevia africana, a large gorgonopsian of the “Russian clade”: skull PPM2018-7Z',
    stage: 'unknown',
    sure: 'unknown',
    row: 'gorgonopsians',
    jaw: {
      text: 'This skull keeps “the skull roof, occiput, and a small portion of the posterior part of the basicranium” ([Macungo et al. 2025](macungo2025), p. 3), and “The articular surface for the quadrate is not preserved in PPM2018-7Z” (p. 14). A reptile-like joint by its grade only.',
      sources: ['macungo2025'],
    },
    when: {
      text: `Its member correlates “to the Daptocephalus Assemblage Zone (AZ) of the main Karoo Basin” ([Macungo et al. 2025](macungo2025), p. 2), and the species is known “up to the Lystrosaurus maccaigi-Theriognathus Subzone of the Daptocephalus AZ in South Africa” (p. 17); the paper gives no number. An estimate: ${stageAge(253.02, 'Changhsingian, the Permian’s last stage', '254.14–251.902 Ma')}`,
      sources: ['macungo2025', 'ics'],
    },
    what: {
      text: 'Found “near the Mepoche Locality” and “collected along one of the branches leading to the Maluízo River” ([Macungo et al. 2025](macungo2025), p. 3): “Only the large left canine is preserved” (p. 3), its crown “113 mm long (apicobasally), 32 mm wide at the base” (p. 3).',
      sources: ['macungo2025'],
    },
    size: {
      text: 'The skull’s preserved part is 33.5 cm long ([Macungo et al. 2025](macungo2025), table, p. 3).',
      sources: ['macungo2025'],
    },
    argued: {
      text: 'A newcomer from the north: as the paper sums up one it cites, it “proposed a replacement of large-bodied rubidgeines by immigrant inostranceviines at the onset of the end-Permian mass extinction” ([Macungo et al. 2025](macungo2025), p. 17). The other side is in the disputes.',
      sources: ['macungo2025'],
    },
    unread: {
      text: 'Its first description, [Kammerer et al. 2023](doi:10.1016/j.cub.2023.04.007), could not be read: [Macungo et al. (2025)](macungo2025), on a second skull, stands in.',
      sources: ['macungo2025'],
    },
    where: {
      text: 'Its point is the town of Metangula, from OpenStreetMap: the paper names the Metangula graben and the Lago district but gives no coordinates ([Macungo et al. 2025](macungo2025), p. 3), and the Paleobiology Database has no collection for it.',
      sources: ['openStreetMap', 'macungo2025'],
    },
  },
  {
    id: 'lystrosaurus-across-ptb',
    name: 'Lystrosaurus across the end-Permian',
    animal: 'Lystrosaurus, a tusked dicynodont, the commonest animal of the earliest Triassic',
    stage: 'reptile',
    sure: 'inferred',
    row: 'anomodonts',
    jaw: {
      text: 'Not described: its papers read its bones’ growth and its numbers ([Botha 2020](botha2020)), so a reptile-like joint is inferred from its grade.',
      sources: ['botha2020'],
    },
    when: {
      text: 'Across the end-Permian, whose marine extinction is at “251.902 ± 0.024 Ma” ([Gastaldo et al. 2020](gastaldo2020), Abstract); where the boundary lies in the Karoo is argued (see the disputes). 251.9 Ma here.',
      sources: ['gastaldo2020'],
    },
    what: {
      text: '“It is the only dicynodont found on either side of the PTB and constitutes more than 90% of the vertebrate fauna from the Early Triassic Lystrosaurus declivis Assemblage Zone” ([Botha 2020](botha2020), p. 3), and “L. maccaigi once considered to be solely Permian in South Africa also crossed the boundary” (pp. 3–4). Its Triassic young never stopped growing: “all sampled individuals were still growing rapidly at the time of death, regardless of body size” ([Botha-Brink et al. 2016](bothaBrink2016), p. 2).',
      sources: ['botha2020', 'bothaBrink2016'],
    },
    size: {
      text: 'The largest skulls, “389 mm for L. maccaigi, 246 mm for L. curvatus, 213 mm for L. murrayi, and 226 mm for L. declivis” ([Botha 2020](botha2020), p. 6).',
      sources: ['botha2020'],
    },
    argued: {
      text: 'Booming before the extinction, not after it: “This early Lystrosaurus abundance suggests its expansion was facilitated by environmental changes rather than by ecological opportunity” ([Viglietti et al. 2021](viglietti2021), Abstract). Why it came through is in the disputes, each reading with its papers.',
      sources: ['viglietti2021'],
    },
    where: {
      text: `Its point is ${BP_1_9332}, in the “upper Palingkloof Member of the Balfour Formation, early Induan”: the Karoo’s Lystrosaurus are a basin’s story, not one site’s.`,
      sources: ['benoit2026'],
    },
  },
  {
    id: 'lystrosaurus-embryo',
    name: 'A Lystrosaurus embryo',
    animal: 'Lystrosaurus sp., with affinities to L. murrayi: the curled-up skeleton NMQR 3636',
    stage: 'reptile',
    sure: 'inferred',
    row: 'anomodonts',
    jaw: {
      text: 'Not described as a joint: its jaw “displays an unfinished intermandibular symphysis” ([Benoit et al. 2026](benoit2026), p. 6), its two halves not yet fused. A reptile-like joint inferred from its grade.',
      sources: ['benoit2026'],
    },
    when: {
      text: `“This gives an Induan age for this fossil” ([Benoit et al. 2026](benoit2026), p. 4), “following the most generally accepted dates” of the boundary (p. 3), which are argued. ${stageAge(251.35, 'Induan', '251.902–250.8 Ma')}`,
      sources: ['benoit2026', 'ics'],
    },
    what: {
      text: '“Almost complete curled up skeleton of an early juvenile Lystrosaurus” ([Benoit et al. 2026](benoit2026), p. 3), in a nodule about 7.3 by 5.5 cm, as the paper’s own egg calculation (p. 5) and its Fig. 1 give it; with two others, “the three smallest Lystrosaurus ever found” (p. 5). “No calcified eggshell is preserved, so the egg might have been soft and leathery” (Abstract).',
      sources: ['benoit2026'],
    },
    size: {
      text: 'Skulls “44.0 mm, 43.0 mm and 34.5 mm” long for BP/1/9332, BP/1/4011 and NMQR 3636 ([Benoit et al. 2026](benoit2026), p. 2).',
      sources: ['benoit2026'],
    },
    argued: {
      text: 'In the egg or not, the authors careful: “the curled-up position alone is not enough to conclude that NMQR 3636 was in ovo” ([Benoit et al. 2026](benoit2026), p. 8), yet “all the evidence supports the conclusion that NMQR 3636 is preserved in a curled-up, in ovo position” (p. 9). Why it may matter: “Larger eggs and precociality would have been advantageous in the post-EPME environment” (p. 9).',
      sources: ['benoit2026'],
    },
    where: {
      text: `Its farm, Rheeboksfontein 5 in the Xhariep district, has “No GPS coordinates available” ([Benoit et al. 2026](benoit2026), p. 3): its point is ${BP_1_9332}, the paper’s other small Lystrosaurus, in the same district.`,
      sources: ['benoit2026'],
    },
  },
  {
    id: 'thrinaxodon-burrow',
    name: 'Thrinaxodon in a shared burrow',
    animal: 'Thrinaxodon liorhinus, an early cynodont, BP/1/7199, beside the amphibian Broomistega',
    stage: 'reptile',
    sure: 'inferred',
    row: 'cynodonts',
    jaw: {
      text: 'Inferred from its group, not read in its own joint: “Laterally, the stapes articulated with the quadrate” ([Gaetano & Abdala 2021](gaetanoAbdala2021), p. 59), and “In the synapsid lineage, a middle ear lever system only appeared among mammaliaforms, when the incus and malleus were included in the middle ear, after losing their participation in the suspensorium” (p. 71).',
      sources: ['gaetanoAbdala2021'],
    },
    when: {
      text: `“the lower Lystrosaurus Assemblage Zone” ([Fernandez et al. 2013](fernandez2013), p. 2); “All these records are circumscribed to the Induan” ([Gaetano & Abdala 2021](gaetanoAbdala2021), p. 59). ${stageAge(251.35, 'Induan', '251.902–250.8 Ma')}`,
      sources: ['fernandez2013', 'gaetanoAbdala2021', 'ics'],
    },
    what: {
      text: '“Remarkably, the synchrotron data reveal a unique association of two complete skeletons lying adjacent to each other” ([Fernandez et al. 2013](fernandez2013), p. 1): “Thrinaxodon was likely the primary occupant and most likely the excavator of the burrow” (p. 5), the amphibian injured, with “seven consecutive partially healed broken ribs” (p. 5).',
      sources: ['fernandez2013'],
    },
    size: {
      text: 'A basal skull length of 75 mm, an adult, its stapes 4.55 mm long ([Gaetano & Abdala 2021](gaetanoAbdala2021), Table 1, p. 60).',
      sources: ['gaetanoAbdala2021'],
    },
    argued: {
      text: 'Why the two shared it: “we favour tolerance of the Broomistega by the cynodont” ([Fernandez et al. 2013](fernandez2013), p. 5). Resting, not hibernating: “it is more likely that metabolic plasticity existed in this mammal forerunner rather than the specialised metabolism of a hibernator” (p. 6).',
      sources: ['fernandez2013'],
    },
    where: pbdb(
      'collection 34815, on the Admiralty Estates farm in the Oliviershoek Pass, KwaZulu-Natal: the paper gives no coordinates',
    ),
  },
  {
    id: 'lystrosaurus-antarctic-torpor',
    name: 'Lystrosaurus tusks from Antarctica',
    animal: 'Lystrosaurus, its ever-growing tusks, from the Fremouw Formation',
    stage: 'unknown',
    sure: 'unknown',
    row: 'anomodonts',
    jaw: {
      text: 'Tusks only, “six Antarctic and four South African Lystrosaurus tusks” ([Whitney & Sidor 2020](whitneySidor2020), p. 5).',
      sources: ['whitneySidor2020'],
    },
    when: {
      text: `The Fremouw Formation, “Early to Middle Triassic age (~250–230 million years old)” ([Whitney & Sidor 2020](whitneySidor2020), p. 2). ${pbdbAge(249.45, 'Early Triassic, 251.902–247 Ma,', 87414)}`,
      sources: ['whitneySidor2020', 'pbdb'],
    },
    what: {
      text: '“We find evidence of prolonged stress indicative of torpor when compared to tusk samples from non-polar populations of Lystrosaurus” ([Whitney & Sidor 2020](whitneySidor2020), p. 1): in Antarctica “stressed growth marks akin to previous descriptions of a ‘hibernation zone’”, where South African tusks show “a single stress mark followed by regular growth” (p. 3).',
      sources: ['whitneySidor2020'],
    },
    argued: {
      text: '“These preliminary findings are to our knowledge the oldest instance of torpor yet reported in the fossil record” ([Whitney & Sidor 2020](whitneySidor2020), p. 1), and “dicynodonts like Lystrosaurus were likely endothermic” (p. 3), against the inner ear’s reading: see the disputes.',
      sources: ['whitneySidor2020'],
    },
    where: pbdb(
      'collection 87414, “Collinson Ridge (Fremouw Fm., 85 m above base)”, a Lystrosaurus site near the Shackleton Glacier: the paper gives no site, and that these tusks came from it is not confirmed',
    ),
  },
] as const satisfies readonly SynapsidFind[];
