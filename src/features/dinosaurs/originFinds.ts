/**
 * The dinosaurs' first finds (#1767), from the Early Triassic to the end of the Carnian: the
 * footprints of their first kin in Poland; Teleocrater, Asilisaurus and Nyasasaurus in the Manda
 * Beds; the Dolomites' footprints across the Carnian Pluvial Episode; Gnathovorax, Saturnalia and
 * Buriolestes in Brazil; a beetle-filled dropping from Krasiejów; and Ischigualasto, its fauna
 * counted, with Eoraptor, Herrerasaurus, Eodromaeus and Pisanosaurus. The first part of
 * `DINOSAUR_FINDS`: see `finds.ts`. Pure.
 */

import type { DinosaurFind } from './finds';
import { MANDA_AGE, pbdb, pbdbAge } from './places';

/** The Ischigualasto biozone's age, for the fauna and its dinosaurs. */
const BIOZONE = {
  text: '“All of the early dinosaurs from the Ischigualasto Formation thrived during what we identify here as the Scaphonyx-Exaeretodon-Herrerasaurus biozone, a narrow temporal interval from 231.5 to 229 Ma in the latter half of the Carnian stage” ([Martinez et al. 2011](martinez2011), p. 209). 230.25 Ma here, the middle of that biozone.',
  sources: ['martinez2011'],
} as const;

export const ORIGIN_FINDS = [
  {
    id: 'prorotodactylus-tracks',
    name: 'Prorotodactylus tracks, the dinosaurs’ first kin',
    animal: 'Prorotodactylus and Sphingopus, footprints of dinosauromorphs, not of dinosaurs',
    lineage: 'early',
    row: 'dinosauromorphs',
    traces: true,
    when: {
      text: 'The footprints shift “the origin of the dinosaur stem lineage back to the Early Olenekian ( ca 249–251 Ma)” ([Brusatte et al. 2011](brusatte2011), Abstract). 250 Ma here, the middle of that range.',
      sources: ['brusatte2011'],
    },
    what: {
      text: 'Footprints and trackways, no bones, from three sites in the Holy Cross Mountains. Prorotodactylus is “small (maximum track length 40 mm)”, “attributed to a quadrupedal basal dinosauromorph closely related to Lagerpeton” ([Brusatte et al. 2011](brusatte2011), §2(a)); Sphingopus is “a new, larger (120–140 mm) ichnospecies”, and “these prints therefore represent the oldest known bipedal dinosauromorph trackways” (§2(c)). They are rare: they “comprise no more than 2 and 3 per cent, respectively, of total vertebrate tracks discovered at those sites” (§3(b)).',
      sources: ['brusatte2011'],
    },
    argued: {
      text: 'Footprints are “often ignored or largely dismissed by workers focusing on body fossils”, the authors write, and answer that “the archosaur and dinosauromorph affinities of the Polish tracks are secure” ([Brusatte et al. 2011](brusatte2011), §1, §3(a)). A later study accepts them: “These early dates have been confirmed by reports of non-dinosaurian dinosauromorph tridactyl footprints from the late Olenekian and Anisian of Poland” ([Bernardi et al. 2018](bernardi2018), p. 2).',
      sources: ['brusatte2011', 'bernardi2018'],
    },
    where: pbdb(
      'collection 175800, the Stryczowice tracksite, one of the paper’s three sites; the paper gives no coordinates',
    ),
  },
  {
    id: 'teleocrater',
    name: 'Teleocrater, the earliest of the bird line',
    animal: 'Teleocrater rhadinus, an aphanosaur: kin of the dinosaurs, not one',
    lineage: 'early',
    row: 'bird-line',
    when: {
      text: `“Anisian based on biostratigraphical correlations with the Cynognathus subzone B assemblage zone of South Africa … stratigraphically below the formerly oldest stemavian Asilisaurus kongwe” ([Nesbitt et al. 2017](nesbitt2017), p. 485). ${MANDA_AGE}`,
      sources: ['nesbitt2017'],
    },
    what: {
      text: 'The holotype, “NHMUK … PV R6795, a disassociated skeleton of one individual, including: cervical, trunk, and caudal vertebrae, partial pectoral and pelvic girdles, partial forelimb and hindlimbs” ([Nesbitt et al. 2017](nesbitt2017), p. 485). “Aphanosaurs were long-necked, non-cursorial and carnivorous”, and “Osteohistology of the Teleocrater humerus and fibula suggest sustained, elevated growth rates” (p. 486).',
      sources: ['nesbitt2017'],
    },
    size: {
      text: 'The paper gives no body length; the scale bar of its skeletal reconstruction reads “skeleton, 25 cm” ([Nesbitt et al. 2017](nesbitt2017), Fig. 2 caption, p. 485).',
      sources: ['nesbitt2017'],
    },
    argued: {
      text: 'Not a dinosaur, but it changes what marks one: “several anatomical features long thought to characterize Dinosauria and dinosauriforms evolved much earlier” ([Nesbitt et al. 2017](nesbitt2017), p. 484). “Analyses of dinosaur origins have usually assumed that their immediate ancestors resembled highly cursorial taxa such as Marasuchus and Lagerpeton. This assumption is challenged” (p. 487).',
      sources: ['nesbitt2017'],
    },
    where: pbdb(
      'collection 185533, “B9, west of Mkongoleko”, one of the two that hold Teleocrater, not checked as the holotype’s; the paper names the Lifua Member of the Manda Beds and gives no coordinates',
    ),
  },
  {
    id: 'asilisaurus',
    name: 'Asilisaurus, a silesaurid',
    animal: 'Asilisaurus kongwe, a silesaurid: dinosaur kin, or an early ornithischian, argued',
    lineage: 'early',
    row: 'silesaurids',
    standing: 'placement',
    when: {
      text: `“The Lifua Member is considered Middle Triassic in age … No radiometric dates are known from the Manda Beds at this time, so the Middle Triassic age must be considered our best estimate” ([Nesbitt, Langer & Ezcurra 2020](nesbitt2020Asilisaurus), p. 3); another study puts the silesaurid’s beds at “the mid Anisian, about 245 Ma” ([Bernardi et al. 2018](bernardi2018), p. 2). ${MANDA_AGE}`,
      sources: ['nesbitt2020Asilisaurus', 'bernardi2018'],
    },
    what: {
      text: 'The holotype is “NMT RB9, the anterior portion of a left dentary with associated tooth”, and a later skeleton, NMT RB159, “contains a disarticulated cranium … vertebrae … pectoral girdle … forelimb … pelvic girdle … and hindlimb” ([Nesbitt, Langer & Ezcurra 2020](nesbitt2020Asilisaurus), p. 3). It had “a unique skull that was short and had both a premaxillary and dentary edentulous margin, but retained … a crocodylianlike ankle configuration” (p. 1).',
      sources: ['nesbitt2020Asilisaurus'],
    },
    argued: {
      text: 'Its describers find it “more closely related to Silesaurus opolensis than to dinosaurs” ([Nesbitt, Langer & Ezcurra 2020](nesbitt2020Asilisaurus), pp. 1–2), and give the other side themselves: other analyses “still found a ‘core’ Silesauridae, but this clade fell into Dinosauria at the base of Ornithischia” (p. 2). See the silesaurids, in the notes.',
      sources: ['nesbitt2020Asilisaurus'],
    },
    unread: {
      text: 'Its first description ([Nesbitt et al. 2010](doi:10.1038/nature08718)) could not be read; the later monograph, read in full, stands in for it, in its early-view pages.',
      sources: ['nesbitt2020Asilisaurus'],
    },
    where: pbdb('collection 94651, “Litumba Ndyosi (NMT Z34)”, the holotype’s locality, Z34'),
  },
  {
    id: 'nyasasaurus',
    name: 'Nyasasaurus: the oldest dinosaur?',
    animal: 'Nyasasaurus parringtoni, a dinosaur or the dinosaurs’ nearest kin, argued',
    lineage: 'early',
    row: 'early-dinosaurs',
    standing: 'placement',
    when: {
      text: `“The Lifua Member is late Anisian (Middle Triassic) in age, on the basis of biostratigraphic comparisons with the tetrapod fauna of the Cynognathus Assemblage Zone (subzone C)” ([Nesbitt et al. 2013](nesbitt2013), §2(c)). ${MANDA_AGE}`,
      sources: ['nesbitt2013'],
    },
    what: {
      text: 'The holotype, “NHMUK R6856 … right humerus, three partial presacral vertebrae and three sacral vertebrae”, and a referred specimen, “SAM-PK-K10654 … three cervical vertebrae and two posterior presacral vertebrae” ([Nesbitt et al. 2013](nesbitt2013), §2(b)). “Humeral histology indicates rapid growth characterized by complex vascularization, highly woven bone tissue and the absence of any lines of arrested growth” (§2(d)).',
      sources: ['nesbitt2013'],
    },
    size: {
      text: '“a 2–3 metre long (estimated from vertebral dimensions) dinosauriform” ([Nesbitt et al. 2013](nesbitt2013), §2(d)).',
      sources: ['nesbitt2013'],
    },
    argued: {
      text: '“identified as either the earliest known member of, or the sister–taxon to, Dinosauria” ([Nesbitt et al. 2013](nesbitt2013), Abstract), its authors hedging their own trees: they “do not consider the phylogenetic positions within Dinosauria as a robust portrayal of the available evidence” (§4). See Nyasasaurus, in the notes, for the other readings, and for where it was found.',
      sources: ['nesbitt2013'],
    },
    where: pbdb(
      'collection 136890, “Parrington locality B36, near Mkongoleko”, the paper’s single locality, B36',
    ),
  },
  {
    id: 'carnian-pluvial-tracks',
    name: 'The Dolomites’ footprints: dinosaurs after the rains',
    animal: 'Footprints of dinosaurs and their contemporaries in the Southern Alps',
    lineage: 'early',
    row: 'dinosaurs',
    traces: true,
    when: {
      text: 'The Carnian Pluvial Episode, “dated to 234–232 Ma” ([Bernardi et al. 2018](bernardi2018), p. 1), lasted “an interval of about 1.6/1.7 myr around 234–232 Ma” (p. 5); “dinosaurs are absent in the Julian formations, which are older than the CPE … ca. 236 Ma), and appear in the overlying Heiligkreuz-Travenanzes formations … (ca. 234 Ma) to become dominant just a few million years later, at the base of the Dolomia Principale (ca. 230 Ma)” (p. 7). 234 Ma here, when the paper has them appear.',
      sources: ['bernardi2018'],
    },
    what: {
      text: 'Three assemblages of footprints, “a Crurotarsi-dominated assemblage in the Julian, early Carnian (A1), a mixed assemblage in the Tuvalian, late Carnian (A2) and a dinosaur-dominated assemblage in the late Tuvalian–Norian (A3)” ([Bernardi et al. 2018](bernardi2018), p. 5): in the second, “40% of specimens being dinosaur tracks, 10% non-dinosaurian dinosauromorph tracks, and 50% crurotarsan tracks”, in the third, “>90% of tracks being assignable to dinosaurian trackmakers” (p. 6). And “no single dinosaur footprint has ever been found below the CPE in the Southern Alps” (p. 6).',
      sources: ['bernardi2018'],
    },
    size: {
      text: '“Large dinosaur footprints (foot length = 26–27 cm), attributed to Eubrontes … These specimens indicate the presence of large dinosaurs, ca. 5 m long” ([Bernardi et al. 2018](bernardi2018), p. 6).',
      sources: ['bernardi2018'],
    },
    argued: {
      text: '“We argue then that dinosaurs diversified explosively in the mid Carnian, at a time of major climate and floral change and the extinction of key herbivores, which the dinosaurs opportunistically replaced” ([Bernardi et al. 2018](bernardi2018), Abstract), with the authors’ own caution: “More studies are needed to demonstrate a causal link between the CPE and the DDE, but we note that the link is plausible” (p. 8). Three-toed prints “cannot in fact be unambiguously assigned to dinosaurs as at least some non-dinosaurian dinosauromorphs possessed a functionally tridactyl pes”, though “Dinosaur tracks are however recognised on the basis of several synapomorphies” (p. 8). See the rise, in the notes.',
      sources: ['bernardi2018'],
    },
    where: pbdb(
      'collection 68833, the Monte Pelmetto tracksite, one of the sites the paper names; the paper gives no coordinates, and the point stands for its Southern Alps sites',
    ),
  },
  {
    id: 'gnathovorax',
    name: 'Gnathovorax, the most complete herrerasaurid',
    animal: 'Gnathovorax cabreirai, a herrerasaurid, its place argued',
    lineage: 'early',
    row: 'herrerasaurids',
    standing: 'placement',
    when: {
      text: '“stratigraphically correlated beds from a nearby site were dated as mid-Carnian (ca 233.23 ± 0.73), Late Triassic” ([Pacheco et al. 2019](pacheco2019), p. 4). 233.23 Ma here, that date.',
      sources: ['pacheco2019'],
    },
    what: {
      text: 'The holotype, “CAPPA/UFSM 0009 … an almost complete and partially articulated skeleton (lacking only part of the left shoulder girdle and part of the left forelimb)” ([Pacheco et al. 2019](pacheco2019), p. 4), “preserved almost entirely articulated …, lying on its right side in a mudstone layer, ridden with mudcracks” (p. 5): “the most complete and best preserved herrerasaurid dinosaur ever found”, its brain endocast showing “well-developed floccular and parafloccular lobes of the cerebellum” (p. 17).',
      sources: ['pacheco2019'],
    },
    size: {
      text: 'The paper gives no body length; in the hand, “digit and metacarpal IV measure 40 mm …, contrasting with 160 mm for digit and metacarpal III” ([Pacheco et al. 2019](pacheco2019), p. 13).',
      sources: ['pacheco2019'],
    },
    argued: {
      text: 'Its describers find that “Herrerasauridae nests external to the Theropoda/Sauropodomorpha dichotomy” ([Pacheco et al. 2019](pacheco2019), p. 16); other trees place the herrerasaurids elsewhere (see the herrerasaurids, in the notes).',
      sources: ['pacheco2019'],
    },
    unread: {
      text: 'The dating paper the date comes from ([Langer, Ramezani & Da Rosa 2018](doi:10.1016/j.gr.2018.01.005)) could not be read; its date is quoted as this paper gives it.',
      sources: ['pacheco2019'],
    },
    where: {
      text: 'Its point is the Marchezan site’s, as the paper prints it, 29°37′52″S, 53°27′02″W ([Pacheco et al. 2019](pacheco2019), p. 4).',
      sources: ['pacheco2019'],
    },
  },
  {
    id: 'saturnalia',
    name: 'Saturnalia, an early sauropodomorph',
    animal: 'Saturnalia tupiniquim, a sauropodomorph of the Carnian',
    lineage: 'sauropodomorphs',
    row: 'sauropodomorphs',
    when: {
      text: '“Late Triassic (Carnian–c. 233 Ma) Santa Maria Formation” ([Bronzati, Müller & Langer 2019](bronzati2019), Abstract); the earlier paper says “Carnian in age (c. 230 Ma)” ([Bronzati et al. 2017](bronzati2017), p. 1). 233 Ma here, the later paper’s.',
      sources: ['bronzati2019', 'bronzati2017'],
    },
    what: {
      text: '“three fairly complete specimens [MCP 3844-PV (holotype), 3845-PV, and MCP 3946-PV], but skull elements are only preserved in MCP 3845-PV” ([Bronzati et al. 2017](bronzati2017), p. 1), whose braincase gave “the first braincase endocast of a Carnian dinosaur” (Abstract); “a reduced skull (i.e. two thirds of the femoral length)” ([Bronzati, Müller & Langer 2019](bronzati2019), Abstract).',
      sources: ['bronzati2017', 'bronzati2019'],
    },
    argued: {
      text: 'Its place is not argued: “the nesting of Saturnalia tupiniquim within sauropodomorphs has been consistently confirmed by independent studies” ([Bronzati et al. 2017](bronzati2017), p. 5). Its diet is: “based on tooth morphology alone, faunivorous or omnivorous diet reconstructions are equally likely for S. tupiniquim, but its large volume of FFL provides potential additional evidence of its predatory behaviour” (p. 4).',
      sources: ['bronzati2017'],
    },
    unread: {
      text: 'Its first description, of 1999, was not sought; the two later papers, read in full, stand in for it.',
      sources: ['bronzati2017'],
    },
    where: {
      text: 'Its point is Cerro da Alemoa’s, as the paper prints it, “53°45′ W; 29°40′ S” ([Bronzati et al. 2017](bronzati2017), p. 1).',
      sources: ['bronzati2017'],
    },
  },
  {
    id: 'silesaurus-coprolite',
    name: 'A beetle-filled dropping, likely Silesaurus’s',
    animal: 'Coprolite ZPAL AbIII/3520, its maker likely Silesaurus opolensis, a silesaurid',
    lineage: 'early',
    row: 'silesaurids',
    traces: true,
    when: {
      text: `“Biostratigraphic data support a late Carnian age of the Krasiejów biota” ([Qvarnström et al. 2021](qvarnstrom2021), p. 3378). ${pbdbAge(230.45, 'Tuvalian, 233.6–227.3 Ma,', 61449)}`,
      sources: ['qvarnstrom2021', 'pbdb'],
    },
    what: {
      text: '“Specimen ZPAL AbIII/3520 is 17 mm long and cylindrical, with a diameter of 21 mm” ([Qvarnström et al. 2021](qvarnstrom2021), p. 3374), holding “3D-preserved minute beetle remains of Triamyxa coprolithica gen. et sp. nov.” (p. 3374), of “Body length 1.4–1.7 mm” (p. 3378). “That the beetles are found in various degrees of disarticulation clearly shows that they were ingested” (p. 3379).',
      sources: ['qvarnstrom2021'],
    },
    argued: {
      text: 'Its maker is inferred, not known: “likely the dinosauriform Silesaurus opolensis”, which “was not strictly insectivorous”, the beetles perhaps “accidentally ingested with algae rather than targeted prey” ([Qvarnström et al. 2021](qvarnstrom2021), p. 3379); hence “putative” in the paper’s title.',
      sources: ['qvarnstrom2021'],
    },
    where: pbdb('collection 61449, “Krasiejów locality (upper)”, the clay pit the paper names'),
  },
  {
    id: 'ischigualasto-fauna',
    name: 'Ischigualasto, the dawn of the dinosaurs, counted',
    animal: 'The Ischigualasto Formation’s vertebrates, its first dinosaurs among them',
    lineage: 'early',
    row: 'dinosaurs',
    when: {
      text: `The radioisotopic ages “bracket the formation between 231.4 and 225.9 million years ago (Ma)” ([Martinez et al. 2011](martinez2011), p. 209), “laid down over a period of approximately 6 million years during the late Carnian to early Norian” ([Martínez et al. 2013](martinez2013), p. 10). ${BIOZONE.text}`,
      sources: ['martinez2011', 'martinez2013'],
    },
    what: {
      text: 'Three different tallies, each what it is: “we logged nearly 800 vertebrate specimens” ([Martinez et al. 2011](martinez2011), p. 209); a later census, “of 848 fossil specimens representing 26 vertebrate taxa logged to stratigraphic intervals of 50 m” ([Martínez et al. 2013](martinez2013), p. 10), all from the southern outcrops (p. 19); and all collected, “The approximately 2000 vertebrate specimens collected from the Ischigualasto Formation” (p. 19). Of them, “dinosaurs account for 11% of recorded vertebrate specimens, which is about twice that previously estimated”, and “Herrerasaurids and Eodromaeus, however, represent ~70% of all nonaquatic carnivores” ([Martinez et al. 2011](martinez2011), p. 209).',
      sources: ['martinez2011', 'martinez2013'],
    },
    argued: {
      text: 'The upper date: an earlier study “conjectured that the sample upon which this age is based was contaminated with the crystals older than the true depositional age of the formation. Without any additional evidence to the contrary, however, we regard the sample as valid” ([Martínez et al. 2013](martinez2013), p. 17). And the rise: “The extinction of nondinosaurian herbivores is sequential and is not linked to an increase in dinosaurian diversity, which weakens the predominant scenario for dinosaurian ascendancy as opportunistic replacement” ([Martinez et al. 2011](martinez2011), p. 206); see the rise, in the notes.',
      sources: ['martinez2013', 'martinez2011'],
    },
    where: {
      text: 'Its point is the Eodromaeus type locality’s, in Ischigualasto Provincial Park, the only coordinates the papers print ([Martinez et al. 2011](martinez2011), note 7, p. 210), standing for the formation.',
      sources: ['martinez2011'],
    },
  },
  {
    id: 'eoraptor',
    name: 'Eoraptor, placed and moved',
    animal:
      'Eoraptor lunensis, an early dinosaur: a theropod, a sauropodomorph, or neither, argued',
    lineage: 'early',
    row: 'early-dinosaurs',
    standing: 'placement',
    when: BIOZONE,
    what: {
      text: 'The holotype, “PVSJ 512, a nearly complete articulated skeleton lacking the distal caudal vertebrae” ([Martínez et al. 2013](martinez2013), p. 28). Its teeth: “the form of the crowns (basal constriction, lateral crest, larger inclined denticles) strongly suggests that Eoraptor had an omnivorous, if not wholly herbivorous, diet” ([Martinez et al. 2011](martinez2011), p. 208).',
      sources: ['martinez2013', 'martinez2011'],
    },
    size: {
      text: 'Its skull is 114 mm and its femur 152 mm long, in the paper’s Table 1 ([Martinez et al. 2011](martinez2011), p. 206).',
      sources: ['martinez2011'],
    },
    argued: {
      text: '“Eoraptor was initially considered a basal theropod … Other studies positioned Eoraptor outside other saurischians” ([Martínez et al. 2013](martinez2013), p. 28); the 2011 paper “positions the contemporaneous and similar-sized Eodromaeus and Eoraptor at the base of Theropoda and Sauropodomorpha, respectively” ([Martinez et al. 2011](martinez2011), p. 207), “requiring nine additional steps to reposition Eoraptor at the base of Theropoda” (p. 208). Its diet is argued too: others count it among the “Carnian faunivorous sauropodomorphs” ([Pacheco et al. 2019](pacheco2019), p. 17). See Eoraptor, in the notes.',
      sources: ['martinez2013', 'martinez2011', 'pacheco2019'],
    },
    unread: {
      text: 'Its full osteology ([Sereno, Martínez & Alcober 2013](doi:10.1080/02724634.2013.820113)) could not be read, nor its first description of 1993; the two Ischigualasto papers, read in full, stand in.',
      sources: ['martinez2011', 'martinez2013'],
    },
    where: pbdb(
      'collection 24877, “northeast edge, Cancha de Bochas”, which holds Eoraptor; a rough point',
    ),
  },
  {
    id: 'herrerasaurus',
    name: 'Herrerasaurus, the hunter of Ischigualasto',
    animal: 'Herrerasaurus ischigualastensis, a herrerasaurid, its place argued',
    lineage: 'early',
    row: 'herrerasaurids',
    standing: 'placement',
    when: BIOZONE,
    what: {
      text: 'The holotype, “PVL 2566, an articulated skeleton including articulated vertebral column from seventh dorsal to the most distal caudal vertebrae, almost complete pelvis, nearly complete right hind limb, left astragalus, metatarsals, and several pedal phalanges”, from the “Cancha de Bochas Member … in southern outcrops of the Ischigualasto Formation” ([Martínez et al. 2013](martinez2013), p. 28).',
      sources: ['martinez2013'],
    },
    size: {
      text: 'A femur of 345 mm (PVSJ 373) and a skull of about 282 mm, estimated “based on the comparably sized specimen PVSJ 407”, in the paper’s Table 1 ([Martinez et al. 2011](martinez2011), p. 206).',
      sources: ['martinez2011'],
    },
    argued: {
      text: '“The clade has been positioned among basal theropods (…), as outgroups to other saurischians (…), or as non-dinosaur dinosauriforms (…)” ([Martínez et al. 2013](martinez2013), p. 28); the 2011 paper still calls it “the basal theropod Herrerasaurus” ([Martinez et al. 2011](martinez2011), p. 206). See the herrerasaurids, in the notes.',
      sources: ['martinez2013', 'martinez2011'],
    },
    unread: {
      text: 'Its first descriptions, of 1963, 1992 and 1994, were not sought; the two Ischigualasto papers, read in full, stand in.',
      sources: ['martinez2013'],
    },
    where: pbdb(
      'collection 24877, “northeast edge, Cancha de Bochas”, in the member that holds the holotype and one of the collections with Herrerasaurus; not checked as the holotype’s own',
    ),
  },
  {
    id: 'eodromaeus',
    name: 'Eodromaeus, an early theropod?',
    animal: 'Eodromaeus murphi, an early dinosaur, a theropod or not, argued',
    lineage: 'early',
    row: 'early-dinosaurs',
    standing: 'placement',
    when: {
      text: '“Some 230 million years ago in the Late Triassic (mid Carnian)” ([Martinez et al. 2011](martinez2011), p. 206); “Ages range from ~232 to 229 Ma” (note 7, p. 210). 230 Ma here. Its horizon is given two ways, each shown: “Valle de la Luna Member (PVSJ 560 to 563), ~200 m from base of the formation. Two referred specimens (PVSJ 534, 877) were found in the underlying La Peña and Cancha de Bochas Members” (note 7, p. 210); and “Cancha de Bochas Member” ([Martínez et al. 2013](martinez2013), p. 28).',
      sources: ['martinez2011', 'martinez2013'],
    },
    what: {
      text: 'The holotype, “PVSJ 560, articulated skeleton lacking only the scapulocoracoids, most of the right forelimb, some cervical and dorsal ribs, gastralia, four anterior caudal vertebrae, and most chevrons. Fusion of all neurocentral sutures suggests that the holotype has reached adult size” ([Martinez et al. 2011](martinez2011), note 7, p. 210). It breathed with air sacs: “Invaginated pleurocoels are present in posterior cervicals, indicative of the presence of pneumatic invasion by parasagittal cervical air sacs” (p. 206).',
      sources: ['martinez2011'],
    },
    size: {
      text: 'A femur of 160 mm and an estimated skull of 120 mm (PVSJ 562), in the paper’s Table 1 ([Martinez et al. 2011](martinez2011), p. 206).',
      sources: ['martinez2011'],
    },
    argued: {
      text: 'Its describers place it “at the base of Theropoda” ([Martinez et al. 2011](martinez2011), p. 207), “more derived than herrerasaurids but basal to Neotheropoda” ([Martínez et al. 2013](martinez2013), p. 28); another tree puts it with the herrerasaurids outside the theropods and the sauropodomorphs, “as is also the case of some other saurischians (e.g., … Eodromaeus murphi …)” ([Pacheco et al. 2019](pacheco2019), p. 16).',
      sources: ['martinez2011', 'martinez2013', 'pacheco2019'],
    },
    where: {
      text: 'Its point is the type locality’s, as the paper prints it, 30°04′3.5″S, 67°56′11.4″W, Valle de la Luna ([Martinez et al. 2011](martinez2011), note 7, p. 210); the Paleobiology Database’s collection 102380 agrees.',
      sources: ['martinez2011', 'pbdb'],
    },
  },
  {
    id: 'buriolestes',
    name: 'Buriolestes, a meat-eating sauropodomorph',
    animal:
      'Buriolestes schultzi, the most basal sauropodomorph, found with the lagerpetid Ixalerpeton',
    lineage: 'sauropodomorphs',
    row: 'sauropodomorphs',
    when: {
      text: '“Carnian (237–228 mya) Santa Maria Formation” ([Cabreira et al. 2016](cabreira2016), p. 3090), “ca. 230 Ma” (In Brief). 230 Ma here, the paper’s.',
      sources: ['cabreira2016'],
    },
    what: {
      text: 'The holotype, “ULBRA-PVT280. Articulated skeleton including partial skull, few pre-sacral, three sacral, and 42 tail vertebrae, left scapula and forelimb lacking most of the manus, paired ilia and ischia, partial left pubis, and nearly complete left hind limb” ([Cabreira et al. 2016](cabreira2016), p. 3091). “There is evidence of four individuals in the association, two lagerpetids and two dinosaurs”: “This is the first time nearly complete dinosaur and non-dinosaur dinosauromorph remains are found together in the same excavation” (p. 3090). Its teeth were “strictly adapted to faunivory” (p. 3090).',
      sources: ['cabreira2016'],
    },
    size: {
      text: 'The paper gives no body length; its reconstruction’s scale bar is 15 cm ([Cabreira et al. 2016](cabreira2016), Fig. 1).',
      sources: ['cabreira2016'],
    },
    argued: {
      text: '“a novel phylogenetic analysis shows the new dinosaur as the most basal Sauropodomorpha” ([Cabreira et al. 2016](cabreira2016), p. 3090), and “our results consistently show faunivory as the ancestral diet of saurischian dinosaurs” (p. 3094), with a hedge: “the ancestral dinosaur diet is ambiguous if, for example, Silesauridae is both accepted as the sister group to dinosaurs and does not include Lewisuchus admixtus” (p. 3094).',
      sources: ['cabreira2016'],
    },
    where: {
      text: 'Its point is the Buriol ravine’s, as the paper prints it, 29°39′30.78″S, 53°26′08.97″W ([Cabreira et al. 2016](cabreira2016), p. 3090).',
      sources: ['cabreira2016'],
    },
  },
  {
    id: 'pisanosaurus',
    name: 'Pisanosaurus: the first ornithischian, or a silesaurid?',
    animal: 'Pisanosaurus mertii, an ornithischian or a silesaurid, argued',
    lineage: 'early',
    row: 'early-dinosaurs',
    standing: 'placement',
    when: {
      text: '“late Carnian–Early Norian” ([Agnolín & Rozadilla 2018](agnolinRozadilla2018), p. 1); “The uppermost levels of these outcrops have been dated at 225.9 ± 0.9 Ma” (p. 2), and it is “probably from upper levels of the Ischigualasto Formation” ([Martínez et al. 2013](martinez2013), p. 27). 228 Ma here, the age at which, as an ornithischian, it “implied that the two main dinosaurian lineages (Ornithischia and Saurischia) were present” ([Agnolín & Rozadilla 2018](agnolinRozadilla2018), p. 23).',
      sources: ['agnolinRozadilla2018', 'martinez2013'],
    },
    what: {
      text: '“The holotype and only known specimen (PVL 2577 …) consists of a fragmentary skeleton including partial upper and lower jaws, a series of seven articulated dorsal vertebrae, four fragmentary vertebrae of uncertain position …, the impression of the central portion of the pelvis and sacrum, an articulated partial hind limb …, the distal ends of the right and left femora, a left scapular blade (currently lost), a probable metacarpal III, and the impressions of some metacarpals (currently lost)” ([Agnolín & Rozadilla 2018](agnolinRozadilla2018), p. 2).',
      sources: ['agnolinRozadilla2018'],
    },
    argued: {
      text: '“it has invariably been considered the oldest representative of that dinosaurian clade”; the reassessment “suggests that Pisanosaurus may be better interpreted as a member of the non-dinosaurian Silesauridae” ([Agnolín & Rozadilla 2018](agnolinRozadilla2018), p. 1). Others suggested “that the only known specimen may be a chimaera”, which this paper rejects: “we here consider the holotype of Pisanosaurus mertii to be a single individual” (p. 3). See Pisanosaurus, in the notes.',
      sources: ['agnolinRozadilla2018'],
    },
    where: {
      text: 'Its point is the Paleobiology Database’s collection 26452, “Agua de Las Catas, Ischigualasto”, a coarse point at 30° S, 68° W. The papers name its place differently, each given here and none chosen: “the Hoyada de Las Lajas fossiliferous locality, La Rioja province” and “Hoyada de Cerro Las Lajas” ([Agnolín & Rozadilla 2018](agnolinRozadilla2018), pp. 1, 2); “Cerro Bola area in the northern outcrops … La Rioja Province … Exact stratigraphic level unknown” ([Martínez et al. 2013](martinez2013), p. 27).',
      sources: ['pbdb', 'agnolinRozadilla2018', 'martinez2013'],
    },
  },
] as const satisfies readonly DinosaurFind[];
