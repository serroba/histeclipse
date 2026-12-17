/**
 * The horses' first finds (#1772), Eocene and Oligocene: Sifrhippus, shrinking in the PETM;
 * Arenahippus, shrinking again at ETM2; Hyracotherium, the name and the question whether it is a
 * horse at all; the Messel mare with her unborn foal and the larger Messel horse; Epihippus in
 * California; the palaeotheres of Aumelas, the European side branch; and Miohippus, one species,
 * not eight. Mesohippus has no card: no White River paper was read. The first part of
 * `HORSE_FINDS`: see `finds.ts`. Pure.
 */

import type { HorseFind } from './finds';
import { MESSEL_AGE, mapped, pbdb, pbdbAge } from './places';

export const EARLY_FINDS = [
  {
    id: 'sifrhippus-sandrae-petm',
    name: 'Sifrhippus, the horse that shrank in the PETM',
    animal:
      'Sifrhippus sandrae, first named Hyracotherium sandrae; Pliolophus sandrae in a 2026 analysis',
    stage: 1,
    stageSaid: {
      text: 'Stage 1, inferred: no paper read gives its toes or the height of its tooth crowns, and the paper on early horses’ limbs could not be read.',
      sources: ['dambrosia2017'],
    },
    row: 'hyracotheres',
    standing: 'placement',
    when: {
      text: 'The Paleocene–Eocene Thermal Maximum, “which occurred approximately 56 million years ago (Ma) and lasted about 180,000 years” ([D’Ambrosia et al. 2017](dambrosia2017), p. 1). 56 Ma here.',
      sources: ['dambrosia2017'],
    },
    what: {
      text: 'Teeth, measured through the PETM. The study that measured them could not be read, and [D’Ambrosia et al.](dambrosia2017) stand in for it: “A high-resolution study focusing on the earliest equid Sifrhippus demonstrated a decrease of at least 30% in body size during the first 130,000 years of the PETM, followed by a 76% rebound in body size during the recovery phase of the PETM” ([D’Ambrosia et al. 2017](dambrosia2017), p. 2). Only “Assuming pre- and post-PETM environmental conditions were equal” does the shrinking reach “~44%” (p. 2). Why: “Secord et al. (10) suggested that temperature change might have been the strongest driver of body size change in equids during the PETM” (p. 5).',
      sources: ['dambrosia2017'],
    },
    argued: {
      text: 'Is it a horse? To [Bronnert & Métais](bronnertMetais2023) it is in the horse family, under “Family Equidae Gray, 1821 / Genus Sifrhippus Froehlich, 2002” ([Bronnert & Métais 2023](bronnertMetais2023), p. 289). To [Tissier & Smith](tissierSmith2026), Sifrhippus is a junior synonym of Pliolophus, and “Pliolophus, senior synonym of Sifrhippus and Arenahippus, is now considered as a stem-perissodactyl instead” ([Tissier & Smith 2026](tissierSmith2026), p. 4): an early odd-toed hoofed mammal, not a horse. Its name is kept here as its own papers give it. The Paleobiology Database files these teeth under Sifrhippus index.',
      sources: ['bronnertMetais2023', 'tissierSmith2026', 'pbdb'],
    },
    unread: {
      text: 'The PETM study itself ([Secord et al. 2012](doi:10.1126/science.1213859)), [D’Ambrosia et al.](dambrosia2017) standing in for its figures; and the early horses’ limbs ([Wood et al. 2011](doi:10.1007/s10914-010-9145-7)), so its toes are not known here.',
      sources: ['dambrosia2017'],
    },
    where: pbdb(
      'collection 154251, “WW-71”, at Sand Creek Divide in the southern Bighorn Basin, which lists Hyracotherium sandrae; the PETM study’s own sites could not be read',
    ),
  },
  {
    id: 'arenahippus-etm2-dwarfing',
    name: 'Arenahippus, shrinking again at ETM2',
    animal: 'Arenahippus pernix; Pliolophus pernix in a 2026 analysis',
    stage: 1,
    stageSaid: {
      text: 'Stage 1, inferred: its paper does not mention its toes, and its “relatively high molar crowns” are said beside the other mammals sampled, for enough enamel to sample, not as high-crowned teeth ([D’Ambrosia et al. 2017](dambrosia2017), pp. 6–7).',
      sources: ['dambrosia2017'],
    },
    row: 'hyracotheres',
    standing: 'placement',
    when: {
      text: '“ETM2, occurred about 2 million years after the PETM (approximately 53.7 Ma)” ([D’Ambrosia et al. 2017](dambrosia2017), p. 1). 53.7 Ma here.',
      sources: ['dambrosia2017'],
    },
    what: {
      text: 'First lower molars and other cheek teeth, kept at the University of Michigan Museum of Paleontology ([D’Ambrosia et al. 2017](dambrosia2017), p. 6); “A. pernix, the best-sampled taxon in our study (n = 57)” (p. 4). “Arenahippus decreases in size by ~14% going into the −3.8‰ ETM2 CIE, which is less than the ~30% decrease in body size going into the −5.9‰ PETM CIE” (p. 4).',
      sources: ['dambrosia2017'],
    },
    size: {
      text: 'From its tooth area, “an estimated body size of ~7.70 kg … Arenahippus then dwarfs in size by ~14% to … ~6.60 kg as the ETM2 CIE peaks … Arenahippus rebounds ~20% in size to … ~7.93 kg” ([D’Ambrosia et al. 2017](dambrosia2017), p. 3).',
      sources: ['dambrosia2017'],
    },
    argued: {
      text: 'Why it shrank is open: the authors weigh warmth (Bergmann’s rule), smaller animals moving in against change within one lineage, and nutrients or drought (p. 5), and “use the term ‘dwarfing’ to simply describe an observed size decrease, whether it be an evolutionary response or a response that involves other processes as well (for example, migration and ecophenotypic change)” ([D’Ambrosia et al. 2017](dambrosia2017), p. 1). Its name too: “Some disagreement exists over the best taxonomy to use for some of these taxa” (p. 6), and [Tissier & Smith](tissierSmith2026) take Arenahippus out of the horses with Sifrhippus ([Tissier & Smith 2026](tissierSmith2026), p. 4).',
      sources: ['dambrosia2017', 'tissierSmith2026'],
    },
    where: {
      text: 'Its point is the base of the WT stratigraphic section in the McCullough Peaks, northern Bighorn Basin, “N44.5297712, W108.6757226” ([D’Ambrosia et al. 2017](dambrosia2017), p. 6).',
      sources: ['dambrosia2017'],
    },
  },
  {
    id: 'hyracotherium-leporinum',
    name: 'Hyracotherium: the first name, and is it a horse?',
    animal:
      'Hyracotherium leporinum Owen, 1841, the type species of Hyracotherium, which has “also called ‘Eohippus’”, the dawn horse',
    stage: 'unknown',
    stageSaid: {
      text: 'Not shown: only its skull and teeth are described in the papers read, so its toes are not known; stage 1 is at most inferred.',
      sources: ['bronnertMetais2023'],
    },
    row: 'perissodactyls',
    standing: 'placement',
    when: {
      text: `MP8-9, early Eocene (Ypresian), for its holotype ([Bronnert & Métais 2023](bronnertMetais2023), p. 288), with no age in millions of years. ${pbdbAge(52.04, 'Ypresian range, 56–48.07 Ma,', 35533)}`,
      sources: ['bronnertMetais2023', 'pbdb'],
    },
    what: {
      text: '“Holotype. — BMNH M16336, skull with right P2-M3 and left P4-M2” ([Bronnert & Métais 2023](bronnertMetais2023), p. 288). Where it was found is printed two ways: “Type locality. — Herne Bay (Kent, United-Kingdom), MP8-9” (p. 288), and “the holotype partial skull of Hyracotherium leporinum from Kyson (England)” (p. 280). Its teeth come also from Mutigny and Avenay, in France (Fig. 7, p. 289). “Hyracotherium is larger than Sifrhippus sandrae” (p. 289). Its name: “Hyracotherium (also called ‘Eohippus’) has long been considered to be the oldest known horse” ([Tissier & Smith 2026](tissierSmith2026), p. 1).',
      sources: ['bronnertMetais2023', 'tissierSmith2026'],
    },
    argued: {
      text: 'Three positions in the papers read. Froehlich 2002, as [Bronnert & Métais](bronnertMetais2023) report it, “suggested that Hyracotherium leporinum from the MP8-9 of England may be the most basal paleotheriid” ([Bronnert & Métais 2023](bronnertMetais2023), p. 313). [Bronnert & Métais](bronnertMetais2023) place it as an equoid of uncertain family (Equoidea, Family incertae sedis), possibly a North American equid: its P2 “lacks the lingual cusps as in most basal equids in North America, suggesting that this taxon might be a North American equid not closely related to European paleotheriids” (p. 313). [Tissier & Smith](tissierSmith2026): “Hyracotherium and many taxa previously referred to as Hyracotherium must be excluded from Equoidea, and even from Hippomorpha (even in the strict consensus tree)” ([Tissier & Smith 2026](tissierSmith2026), p. 4); “The earliest hippomorphs appear slightly later in the Wasatchian with Systemodon or Xenicohippus in North America” (p. 1).',
      sources: ['bronnertMetais2023', 'tissierSmith2026'],
    },
    unread: {
      text: 'Froehlich’s revision of the early horses ([Froehlich 2002](doi:10.1046/j.1096-3642.2002.00005.x)), known here only as later papers report it.',
      sources: ['bronnertMetais2023'],
    },
    where: pbdb(
      'collection 35533, the Mutigny quarry, one of the two French places its teeth come from; its type locality is printed as both Herne Bay and Kyson, so neither is used',
    ),
  },
  {
    id: 'eurohippus-messel-fetus',
    name: 'The Messel mare and her unborn foal',
    animal:
      'Eurohippus messelensis, as its paper names it; Eurohippus parvulus messelensis to others',
    stage: 1,
    stageSaid: {
      text: 'Stage 1, inferred: her front toes are not described. The foal’s hind foot has three toes, quoted, “The right metatarsals II-IV originate near the distal end of the right tibia” ([Franzen, Aurich & Habersetzer 2015](franzen2015), p. 5), but stages 1 and 2 both have three hind toes.',
      sources: ['franzen2015'],
    },
    row: 'palaeotheres',
    standing: 'placement',
    when: MESSEL_AGE,
    what: {
      text: 'SMF-ME-11034, dug up by a Senckenberg team in 2000: “The skeleton is virtually complete and mostly articulated. The soft tissue is outstandingly well preserved” ([Franzen, Aurich & Habersetzer 2015](franzen2015), p. 2). “The postcranial fetal skeleton is almost complete and largely articulated, allowing the conclusion that the pregnant mare was in late gestation”, and “Soft tissue interpreted as the uteroplacenta and a broad uterine ligament are preserved due to bacterial activity” (p. 1): “the oldest but also the best preserved fetus of a primitive equoid. It represents the earliest fossil record of the uterus of a placental mammal” (p. 12). Birth was near: “the stage of ossification of long bones and the development of the deciduous dentition (dP4 already erupted) indicate that birth was imminent” (p. 10). Of the Messel skeletons, “15 of 39 skeletons of Eurohippus messelensis from Messel were classified as females … eight of the 15 mares were pregnant” (p. 12).',
      sources: ['franzen2015'],
    },
    size: {
      text: '“The body mass of Eurohippus messelensis has been estimated as 5–6.5 kg [22]” ([Franzen, Aurich & Habersetzer 2015](franzen2015), p. 11); the foal’s right femur is 45 mm long, the mare’s 137.8 mm (Table 1, p. 6). “We assume that gestation in Eurohippus messelensis lasted for at least 200 days” (p. 11).',
      sources: ['franzen2015'],
    },
    argued: {
      text: 'Its name and its family. [Franzen et al.](franzen2015) call it a “European Eocene equoid” (title); [Smith et al.](smith2024Messel) list it among the palaeotheres, and note that “E. messelensis is sometimes alternatively considered a sub-species of E. parvulus (Laurillard 1849)” ([Smith et al. 2024](smith2024Messel), p. 933); [Remy et al.](remy2019) head the Messel sample “Eurohippus parvulus messelensis” ([Remy et al. 2019](remy2019), p. 568). The palaeotheres themselves “may be paraphyletic” ([Tissier & Smith 2026](tissierSmith2026), p. 4).',
      sources: ['franzen2015', 'smith2024Messel', 'remy2019', 'tissierSmith2026'],
    },
    where: pbdb('collection 22701, Messel'),
  },
  {
    id: 'propalaeotherium-hassiacum-messel',
    name: 'Propalaeotherium, the larger Messel horse',
    animal: 'Propalaeotherium hassiacum Haupt, 1925, a palaeothere',
    stage: 1,
    stageSaid: {
      text: 'Stage 1, inferred: its toes are not described in the papers read; its genus’s teeth are low-crowned, “brachylophodont” (the genus’s diagnosis, emended in 2016, in [Remy et al. 2019](remy2019), p. 528).',
      sources: ['remy2019'],
    },
    row: 'palaeotheres',
    standing: 'placement',
    when: MESSEL_AGE,
    what: {
      text: '“even the primitive ‘horse’ taxa Eurohippus messelensis and Propalaeotherium hassiacum are each known by >50 specimens” ([Smith et al. 2024](smith2024Messel), p. 871). Its genus: “Small to large equoids with estimated skull length from 120 to about 250 millimeters; dental formula: 3.1.4.3/3.1.4.3; brachylophodont dentition” ([Remy et al. 2019](remy2019), p. 528), which lists “Pr. hassiacum Haupt, 1925” among its species.',
      sources: ['smith2024Messel', 'remy2019'],
    },
    argued: {
      text: 'Its genus needs redoing: “The genus Propalaeotherium is here paraphyletic … and should thus be entirely revised” ([Tissier & Smith 2026](tissierSmith2026), p. 4).',
      sources: ['tissierSmith2026'],
    },
    unread: {
      text: 'What it ate is left out: the papers on the stomach contents of the Messel and Geiseltal horses (Franzen 1985; [Wilde & Hellmund 2010](doi:10.1007/s12549-010-0028-y)) could not be read, and which Messel horse the grape seeds belong to is not settled in what was read.',
      sources: ['smith2024Messel'],
    },
    where: pbdb('collection 22701, Messel'),
  },
  {
    id: 'epihippus-rancho-mission-viejo',
    name: 'Epihippus, a middle Eocene horse in California',
    animal: 'Epihippus gracilis (Marsh, 1871), an Eocene equid',
    stage: 2,
    stageSaid: {
      text: 'Stage 2 at best, inferred: “The upper cheek teeth are relatively low-crowned with a quadrate occlusal outline” ([Kelly & Murphey 2016](kellyMurphey2016), p. 16), but its toes are not in its paper.',
      sources: ['kellyMurphey2016'],
    },
    row: 'hyracotheres',
    when: {
      text: 'Early Uintan, middle Eocene: “the Rancho Mission Viejo Local Fauna, which is the first fauna of the early Uintan North American Land Mammal Age recorded from Orange County” ([Kelly & Murphey 2016](kellyMurphey2016), p. 8). “The Bridgerian-Uintan transition is regarded by most recent investigators as occurring within Chron C21n at about 47 Ma” (p. 10). The paper dates the formation’s member B, “about 48-45.5 Ma”, in northwestern San Diego County, not this site (pp. 9–10). 47 Ma here, the Uintan’s start, as the site has no date of its own.',
      sources: ['kellyMurphey2016'],
    },
    what: {
      text: 'Teeth only: “RM1 or 2, OCPC 76439, 80084; LM1 or 2, OCPC 76440, 80097; partial right upper cheek teeth, OCPC 80087, 85391 …” ([Kelly & Murphey 2016](kellyMurphey2016), pp. 15–16). “Occurrences of middle Eocene horses are extremely rare in southern California” (p. 8).',
      sources: ['kellyMurphey2016'],
    },
    size: {
      text: 'Its first or second upper molars are 7.36, 7.95, 8.19 and 8.50 mm long ([Kelly & Murphey 2016](kellyMurphey2016), Table 7, p. 19).',
      sources: ['kellyMurphey2016'],
    },
    argued: {
      text: 'The ladder in one sentence, [Kelly & Murphey](kellyMurphey2016) summarising MacFadden 1998: “Orohippus gave rise to Epihippus in the earliest Uintan and the latter gave rise to Duchesnehippus Peterson, 1931, in the Duchesnean. During the late Duchesnean Duchesnehippus gave rise to Mesohippus Marsh, 1875” ([Kelly & Murphey 2016](kellyMurphey2016), p. 8). One species or two: “Hanson (1996) also regarded E. uintensis as a junior synonym of E. gracilis”, but “we follow MacFadden (1980, 1998) and tentatively recognize E. uintensis as specifically distinct from E. gracilis” (p. 18).',
      sources: ['kellyMurphey2016'],
    },
    where: mapped(
      'Rancho Mission Viejo, Orange County, approximate: the paper withholds its localities’ coordinates, and the site is not in the Paleobiology Database',
    ),
  },
  {
    id: 'propalaeotherium-sudrei-aumelas',
    name: 'The palaeotheres of Aumelas, Europe’s side branch',
    animal: 'Propalaeotherium sudrei, named in 2016, a palaeothere',
    stage: 'unknown',
    stageSaid: {
      text: 'Not shown: its teeth are low-crowned, “brachylophodont” (the genus’s diagnosis, [Remy et al. 2019](remy2019), p. 528), but “The post-cranial skeleton is not documented” (p. 555), so whether it had four front toes or three is not known.',
      sources: ['remy2019'],
    },
    row: 'palaeotheres',
    when: {
      text: 'Argued. “Escarguel et al. (1997) also considered the fauna close to the MP 13, assuming an age of 43.4 MA” ([Remy et al. 2019](remy2019), p. 555); the authors find it older: “this fauna is certainly older than the opinion so far accepted. It should likely be assigned to a level between MP 10 and MP 12” (p. 556), with no age in years. 43.4 Ma here, the older view’s, since the authors give none.',
      sources: ['remy2019'],
    },
    what: {
      text: '“Holotype. — AUM 181, a palate bearing right (P1/)-P2/-M3/ and left (P4/-M1/)-M2-3/” ([Remy et al. 2019](remy2019), p. 528), at the Université de Montpellier. The commonest of about 180 equoid specimens there: “Propalaeotherium sudrei with 26% of the specimens” (p. 555). Its place: “near the base of the lineage leading to the Palaeotheriinae” (p. 556).',
      sources: ['remy2019'],
    },
    size: {
      text: '“All were animals of a rather small size, ranging from an estimate average weight of 11 kg (for Lophiotherium sp.) to 34 kg (for Propalaeotherium cf. gaudryi)” ([Remy et al. 2019](remy2019), p. 555).',
      sources: ['remy2019'],
    },
    argued: {
      text: 'Its family. “Several recent cladistic analyzes conclude that the subfamily Pachynolophinae must be considered as para- or even polyphyletic”, and “The concept is nevertheless used here, for convenience” ([Remy et al. 2019](remy2019), p. 528); against, “Palaeotheriidae may be paraphyletic, or limited to Metanchilophus and Palaeotherium” ([Tissier & Smith 2026](tissierSmith2026), p. 4). Where they lived: “Palaeotheriidae are endemic to Europe (except some very rare exceptions) (58), whereas Equidae remain endemic to North America during the Eocene” (p. 6).',
      sources: ['remy2019', 'tissierSmith2026'],
    },
    where: pbdb('collection 31717, “Aumelas 1”, about 20 km west of Montpellier'),
  },
  {
    id: 'miohippus-annectens-turtle-cove',
    name: 'Miohippus: one species, not eight',
    animal: 'Miohippus annectens Marsh, 1874, the type species of its genus, an anchithere',
    stage: 2,
    stageSaid: {
      text: 'Stage 2. Its teeth, quoted: “lower-crowned anchitherine equids like Miohippus” ([Famoso 2017](famoso2017), p. 1066); its toes are not counted in its paper, so inferred.',
      sources: ['famoso2017'],
    },
    row: 'basal-anchitheres',
    when: {
      text: '“the Turtle Cove Member (30.8–25.9 Ma)”, of the Whitneyan and Arikareean, in the Oligocene ([Famoso 2017](famoso2017), p. 1061). 28.35 Ma here, the middle of that range.',
      sources: ['famoso2017'],
    },
    what: {
      text: '“I measured and examined 202 equid teeth (173 original specimens and 29 casts)” ([Famoso 2017](famoso2017), p. 1062). The result, in its abstract: “Only two species of equid, one Miohippus and one Mesohippus, in the Turtle Cove Member can be identified, therefore only Miohippus annectens, the genotype and first species described from the region, can be recognized as the sole Miohippus species known from the Turtle Cove assemblage” (p. 1060).',
      sources: ['famoso2017'],
    },
    size: {
      text: '“Miohippus is a genus of relatively moderate-sized equid (~53.8 kg, M1-3 length = 34–50 mm)” ([Famoso 2017](famoso2017), p. 1061).',
      sources: ['famoso2017'],
    },
    argued: {
      text: 'Splitting against lumping: “eight species have been named from the John Day Formation” ([Famoso 2017](famoso2017), p. 1061), but “there is no statistically significant evidence for the presence of more than a single species of Miohippus” (p. 1066), and the hypostyle used to split them “was dependent on wear stage … the validity of the hypostyle as a character is called into doubt” (p. 1066). Mesohippus and Miohippus themselves “are difficult to distinguish (Stirton, 1940)” (p. 1061).',
      sources: ['famoso2017'],
    },
    where: pbdb('collection 17349, “John Day Unit A”, in the Turtle Cove Member, Grant County'),
  },
] as const satisfies readonly HorseFind[];
