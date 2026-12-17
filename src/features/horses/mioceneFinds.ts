/**
 * The horses' Miocene and Pliocene finds (#1772): “Parahippus” leonensis, just before the high
 * crowns; “Merychippus” primus, at the base of the high-crowned horses; Anchitherium, the
 * three-toed browsers in Madrid; Ashfall, a waterhole buried in ash, and its Pliohippus, the "first
 * one-toed horse" that was sometimes three-toed; Hippotherium in Asia and in a German forest; the
 * three-toed tracks of Laetoli; and Dinohippus, close to Equus. The second part of `HORSE_FINDS`:
 * see `finds.ts`. Pure.
 */

import type { Claim, HorseFind } from './finds';
import { mapped, pbdb } from './places';

/** Ashfall's age, for its two cards. */
const ASHFALL_AGE: Claim = {
  text: 'Argued by method. “Our new zircon U-Pb age of 11.86 ± 0.13 Ma substantiates correlation of the Ashfall Fossil Beds deposit to tuffs originating from the Bruneau-Jarbidge caldera (~12.7–10.5 Ma)” ([Smith et al. 2018](smith2018Ashfall), p. 1), a date “interpreted as a crystallization age and the maximum depositional age (MDA)” (p. 10), “the first absolute age constraint for the Ashfall Konservat-Lagerstätte” (p. 14). From its fauna, “early Clarendonian, Cl-2 ca. 11Ma” ([Janis & Bernor 2019](janisBernor2019), p. 9). 11.86 Ma here, the zircon age.',
  sources: ['smith2018Ashfall', 'janisBernor2019'],
};

/** Ashfall's point, for its two cards. */
const ASHFALL_PLACE: Claim = {
  text: 'Its point is Ashfall Fossil Beds, “(42.420, -98.156)” ([Smith et al. 2018](smith2018Ashfall), p. 6).',
  sources: ['smith2018Ashfall'],
};

export const MIOCENE_FINDS = [
  {
    id: 'parahippus-leonensis-thomas-farm',
    name: '“Parahippus” leonensis, just before the high crowns',
    animal: '“Parahippus” leonensis Sellards, 1916, the genus in quotes as its paper writes it',
    stage: 2,
    stageSaid: {
      text: 'Stage 2. Its teeth: “relatively high crowned teeth, presence of cement” ([Hulbert & MacFadden 1991](hulbertMacFadden1991), p. 20), yet with “a HI of 2.02, slightly greater than that of the earlier Parahippus pawniensis (HI = 1.59)” ([Damuth & Janis 2011](damuthJanis2011), p. 753): middling, not yet high-crowned. Its toes, for the genus: “three-toed horses as late as Parahippus” ([McHorse, Biewener & Pierce 2017](mchorse2017), MS p. 2, l. 18).',
      sources: ['hulbertMacFadden1991', 'damuthJanis2011', 'mchorse2017'],
    },
    row: 'stem-equines',
    when: {
      text: '“Late early Hemingfordian of Florida, Texas, and Nebraska (ca. 18 to 19 Ma)” ([Hulbert & MacFadden 1991](hulbertMacFadden1991), p. 20). 18.5 Ma here, the middle of that range.',
      sources: ['hulbertMacFadden1991'],
    },
    what: {
      text: 'Its type tooth is lost: “The holotype was not in the FGS collection when it was transferred to UF, and is apparently lost” ([Hulbert & MacFadden 1991](hulbertMacFadden1991), p. 20). The species is known from the Thomas Farm quarry: “Five relatively complete crania, UF 43613, 44778, 56000, 103753, and UF/FGS V-6604, were used to determine facial and other cranial character states” (p. 20). Its place in the bush: “the most likely sister group for all merychippines and more advanced equids is ‘Parahippus’ leonensis” (p. 51).',
      sources: ['hulbertMacFadden1991'],
    },
    size: {
      text: 'Its paper gives no body mass; its mean muzzle width is 32.2 mm ([Hulbert & MacFadden 1991](hulbertMacFadden1991), p. 23).',
      sources: ['hulbertMacFadden1991'],
    },
    argued: {
      text: 'Did its side toes bear weight? “side toes were critical for load-bearing to some extent through at least Parahippus, the genus at the base of the grazing adaptive radiation” ([McHorse, Biewener & Pierce 2017](mchorse2017), MS p. 14, l. 293–294). Its habitat, from its limbs: “‘P.’ leonensis more adapted for forested or ecotone environments …, and ‘M.’ primus an open-country, cursorial form” ([Hulbert & MacFadden 1991](hulbertMacFadden1991), p. 32). One species or three at Thomas Farm: Bader (1956) “concluded that P. barbouri was a junior synonym of P. leonensis” (p. 11).',
      sources: ['mchorse2017', 'hulbertMacFadden1991'],
    },
    where: pbdb('collection 18597, Thomas Farm, Gilchrist County'),
  },
  {
    id: 'merychippus-primus-sheep-creek',
    name: '“Merychippus” primus, at the base of the high-crowned horses',
    animal: '“Merychippus” primus, a merychippine: of a grade, not one lineage',
    stage: 3,
    stageSaid: {
      text: 'Stage 3. Its teeth, quoted: “over 50 percent greater unworn cheektooth crown height” than “Parahippus” leonensis ([Hulbert & MacFadden 1991](hulbertMacFadden1991), p. 32). Its toes, quoted for the grade, not this specimen: “most of the Equinae retained the tridactyly seen in basal ‘Merychippus’ species, monodactyly evolved only within the Equini” ([Janis & Bernor 2019](janisBernor2019), p. 4).',
      sources: ['hulbertMacFadden1991', 'janisBernor2019'],
    },
    row: 'merychippines',
    when: {
      text: '“Late Hemingfordian of Nebraska (ca. 16.5 to 17.5 Ma)” ([Hulbert & MacFadden 1991](hulbertMacFadden1991), p. 32). 17 Ma here. The high-crowned horses begin about then: “The first occurrence of both the Hipparionini and the Equini is late Hemingfordian, ca. 17.5 to 17.0 Ma” (p. 2).',
      sources: ['hulbertMacFadden1991'],
    },
    what: {
      text: 'F:AM 69700, from Greenside Quarry in the Sheep Creek Fauna (Fig. 6, p. 21), and the quarry’s sample, with “very different limb proportions … ‘M.’ primus has longer, more slender distal limb bones (radius, metacarpals, and metatarsals), but shorter proximal limb elements (femur and humerus)” than “Parahippus” leonensis ([Hulbert & MacFadden 1991](hulbertMacFadden1991), p. 32); “Radinsky (1984) determined that the relative skull proportions of ‘M.’ primus had attained those of a fully hypsodont horse such as Equus” (p. 32).',
      sources: ['hulbertMacFadden1991'],
    },
    argued: {
      text: 'Ancestor, or side twig? In Stirton’s scheme “‘M.’ primus was regarded as the most primitive species of the subgenus Protohippus (and thus broadly ancestral to Calippus, Pliohippus, and Equus)”; [Hulbert & MacFadden’s](hulbertMacFadden1991) cladogram “tends to falsify the hypotheses of Stirton and Quinn”, and its own traits “diminish the likelihood that ‘M.’ primus was directly ancestral to any younger clade of horses” ([Hulbert & MacFadden 1991](hulbertMacFadden1991), p. 41). How high-crowned: “Merychippus represents the first hypsodont horse” ([Semprebon, Rivals & Janis 2019](semprebon2019), p. 2), though “the microwear of the various species of Merychippus indicates that they were mixed feeders at best, not specialized grazers” ([Damuth & Janis 2011](damuthJanis2011), p. 753).',
      sources: ['hulbertMacFadden1991', 'semprebon2019', 'damuthJanis2011'],
    },
    where: pbdb('collection 17920, Greenside Quarry, Sioux County'),
  },
  {
    id: 'anchitherium-carpetana',
    name: 'Anchitherium, three-toed browsers in Madrid',
    animal: 'Anchitherium, an anchitheriine; its paper names no species',
    stage: 2,
    stageSaid: {
      text: 'Stage 2, quoted from its paper’s introduction: “The genus Anchitherium von Meyer [2] (Equidae, Anchitheriinae), a tridactyl, brachydont equid” ([Calderón et al. 2026](calderon2026), p. 1).',
      sources: ['calderon2026'],
    },
    row: 'anchitheriines',
    when: {
      text: '“The material from the Carpetana site (Central Spain, Madrid Basin, local biozone F, ca. 13.8 Ma)” ([Calderón et al. 2026](calderon2026), p. 10). 13.8 Ma here.',
      sources: ['calderon2026'],
    },
    what: {
      text: 'Teeth, cut to count their growth: seven molars from Spain and Germany, among them Carpetana’s m3 8/17/0212.HC.3 (Table 1, p. 3); “the pace of growth is similar and stable across all populations” ([Calderón et al. 2026](calderon2026), p. 1). The genus “originated in North America, entered Eurasia via Beringia during the Early Miocene (MN3, ca. 20 Ma)” (p. 1), “shortly coexisted with other tridactyl, albeit hypsodont equids, the hipparionines” (p. 2), and “became extinct during the late Middle/early Late Miocene (MN7/8-MN9; ca. 11 Ma)” (pp. 1–2).',
      sources: ['calderon2026'],
    },
    argued: {
      text: 'Why it died out: “the interpretation that the extinction of the genus was caused solely by the direct effect of climate on the environment [41] seems unlikely. Other factors, such as the competition with the newly-arrived equid Hipparion, which fed in the same ecological niche … may also have played a role” ([Calderón et al. 2026](calderon2026), p. 9), with the authors’ own caveat that “our sample covers a period dating back approximately 2 Ma prior to the extinction” (p. 9). How many species: “of the 12 species described in Eurasia, 9 are suggested to be endemic to the Iberian Peninsula” (p. 1), and the results support “a more inclusive, less speciose genus” (p. 9).',
      sources: ['calderon2026'],
    },
    where: pbdb('collection 235631, Carpetana, in Madrid'),
  },
  {
    id: 'ashfall-fossil-beds',
    name: 'Ashfall: a waterhole buried in volcanic ash',
    animal:
      'Five horse species, three of them three-toed hipparionines; Cormohipparion occidentale is the one pictured',
    stage: 3,
    stageSaid: {
      text: 'Stage 3 for the three hipparionines, as reported: “The three hipparionine species retained the ancestral three-toed foot morphology, while Protohippus had reduced side toes, and Pliohippus had vestigial side toes” ([Ward 2023](ward2023), p. 18), Ward summarising earlier work; their crowns, “tall cheek teeth (i.e., high hypsodonty index values …)” (p. 18).',
      sources: ['ward2023'],
    },
    row: 'hipparionines',
    when: ASHFALL_AGE,
    what: {
      text: '“The five horse species represent two tribes: Hipparionini (Cormohipparion occidentale, Neohipparion affine, and Pseudhipparion gratum) and Equini (Protohippus cf. supremus and Pliohippus pernix)” ([Ward 2023](ward2023), p. 18, citing earlier work). How they died: “successive die-offs according to different body sizes … the larger ungulates succumbed only after several weeks or months of exposure to the ash after the initial airfall event” ([Smith et al. 2018](smith2018Ashfall), p. 6); “Less severe bone growths on horse and camel skeletons suggest they lasted two to three weeks” ([Ward 2023](ward2023), p. 18).',
      sources: ['ward2023', 'smith2018Ashfall'],
    },
    size: {
      text: '“Pseudhipparion, at ca. 90 kg, was smaller than the other species, which likely weighed between 150 and 180 kg” ([Ward 2023](ward2023), p. 18).',
      sources: ['ward2023'],
    },
    argued: {
      text: 'What they ate. Ward’s own enamel isotopes: “Carbon isotope data indicate that all seven taxa foraged in open habitats dominated by C3 plants (ca. -10‰ to -7‰ VPDB)” ([Ward 2023](ward2023), p. ii); “Hypsodont molars and microwear patterns suggest that both of these taxa consumed at least some grass … but the d13C values we obtained do not definitively support consumption of C4 grasses at Ashfall” (pp. 28–29). Beside them, his summary of earlier work: “All five species probably consumed coarse, gritty grasses” (p. 18). A thesis, not peer-reviewed.',
      sources: ['ward2023'],
    },
    where: ASHFALL_PLACE,
  },
  {
    id: 'pliohippus-pernix-ashfall',
    name: 'Pliohippus, the “first one-toed horse”, sometimes three-toed',
    animal: 'Pliohippus pernix, an equin',
    stage: 4,
    stageSaid: {
      text: 'Argued between 3 and 4, drawn as 4. One toe was “first apparent in the early late Miocene (Clarendonian) in derived species of Pliohippus” ([Janis & Bernor 2019](janisBernor2019), p. 4), but the Ashfall herd is reported, by Voorhies 1994 and Tucker et al. 2014, to hold both: “the population of Pliohippus pernix from Ashfall, the source of our specimen, contains both tridactyl and monodactyl individuals” ([McHorse, Biewener & Pierce 2017](mchorse2017), MS p. 13, l. 266–268).',
      sources: ['janisBernor2019', 'mchorse2017'],
    },
    row: 'equins',
    standing: 'stage',
    when: ASHFALL_AGE,
    what: {
      text: 'A herd died at the waterhole: “individuals of a single death assemblage of Pliohippus pernix from the Ashfall Fossil Beds in Nebraska … although the limb morphology of these fossils has not been studied in a quantitative fashion” ([Janis & Bernor 2019](janisBernor2019), p. 9). [McHorse et al.’s](mchorse2017) specimen, UNSM 52297, is “presumably one of the tridactyl individuals as its recorded TRI is barely less than the included hipparionins” (p. 12). Elsewhere, F:AM 60803, of the “earliest Clarendonian, Cl-1, ca. 13 Ma”, “is quite definitely tridactyl, even though the medial and lateral digits are small” (p. 10), by [Janis & Bernor’s](janisBernor2019) own observation.',
      sources: ['janisBernor2019'],
    },
    size: {
      text: '“Pliohippus pernix (BM ∼175kg)” ([Janis & Bernor 2019](janisBernor2019), p. 13).',
      sources: ['janisBernor2019'],
    },
    argued: {
      text: 'Whether its side toes bore weight: “Our results do not definitively show that the side digits of Pliohippus at Ashfall were without weight support function, but support the possibility” ([McHorse, Biewener & Pierce 2017](mchorse2017), MS p. 13, l. 274–275). How often one toe evolved: “We consider that functional monodactyly evolved only once within the Equidae, in the common ancestor of Pliohippus and the more derived members of the Equini. However, the complete loss of the medial and lateral digits … evidently occurred convergently at least twice” ([Janis & Bernor 2019](janisBernor2019), p. 10), against Azzaroli 1992, who “claimed that monodactyly evolved on four separate occasions” (p. 10). And Pliohippus is “excluded from ancestry of more derived equins” (p. 9): a side branch.',
      sources: ['mchorse2017', 'janisBernor2019'],
    },
    where: ASHFALL_PLACE,
  },
  {
    id: 'hippotherium-weihoense-linxia',
    name: 'Hippotherium weihoense: three-toed horses reach Asia',
    animal: 'Hippotherium weihoense, a hipparionine, named in 1978',
    stage: 3,
    stageSaid: {
      text: 'Stage 3, inferred: its paper does not count toes; hipparionines “remained persistently tridactyl over their duration (17–1 Ma)” ([Janis & Bernor 2019](janisBernor2019), p. 1), and the Old World hipparions kept “pre-adaptations to feeding in open environments, such as hypsodont dentitions” ([Sun et al. 2022](sun2022), p. 6).',
      sources: ['janisBernor2019', 'sun2022'],
    },
    row: 'hipparionines',
    standing: 'claim',
    when: {
      text: 'The species lived “Late Miocene, Bahean, 11.5–7.25 Ma” ([Sun et al. 2022](sun2022), p. 3). Its earliest record in the Linxia Basin is in the Guonigou Fauna, whose lower boundary is 11.5 Ma (pp. 3, 5), but there it is only “A potential record … represented by an isolated M3 … but more proofs are required for certainty” (p. 3). 11.5 Ma here, that boundary’s age; its limbs from Niugou are “9.7–8.7 Ma” (p. 4).',
      sources: ['sun2022'],
    },
    what: {
      text: 'Its holotype is “A nearly complete skull, the posterior part of the orbit lost, IVPP V 3113.1”, from Shuijiazui, Lantian ([Sun et al. 2022](sun2022), p. 3); the new Linxia material is “a well–preserved skull found at the Shuanggongbei locality …; a broken skull accompanied by fore– and hindlimbs from the Niugou locality” (p. 1). Built for open country: “H. weihoense was able to run fast and stand persistently, which is beneficial in open habitats” (p. 4).',
      sources: ['sun2022'],
    },
    size: {
      text: '“basal length range 410–440 mm; cheek tooth row length range 130–160 mm” ([Sun et al. 2022](sun2022), p. 3).',
      sources: ['sun2022'],
    },
    argued: {
      text: 'When and where the three-toed horses reached the Old World, three ways. [Sun et al.](sun2022): “According to the current dating of its occurrence in East Asia, Hippotherium weihoense represents the earliest hipparionine in the Old World” ([Sun et al. 2022](sun2022), p. 7), the genus “likely in East Asia (not, as traditionally considered, Europe)” (p. 6). [Janis & Bernor](janisBernor2019): Hippotherium is “known from ca. 11.2Ma in Europe and China” ([Janis & Bernor 2019](janisBernor2019), p. 5), the Old World’s “oldest occurrence being in the Pannonian Basin Zone C between 11.4 and 11.0 Ma” (p. 4). [Sun et al.](sun2022) set them side by side: “Vienna Basin Pannonian C: 11.3 Ma; 11.4–11 Ma; Guonigou fauna: 11.5 Ma” (p. 5). How they came is uncertain: “due to the scarcity of occurrences of these earliest Old World hipparionines, particularly along the possible dispersal routes via Northern Eurasia, this scenario should be seen as hypothetical” (p. 7).',
      sources: ['sun2022', 'janisBernor2019'],
    },
    where: mapped(
      'the city of Linxia, a point for the Linxia Basin, approximate: neither the paper nor the Paleobiology Database gives coordinates for its localities',
    ),
  },
  {
    id: 'hippotherium-primigenium-howenegg',
    name: 'Höwenegg: a three-toed horse in a forest',
    animal: 'Hippotherium primigenium, a hipparionine',
    stage: 3,
    stageSaid: {
      text: 'Stage 3. Its toes, quoted from its paper’s Italian abstract: “L’equide tridattilo Hippotherium primigenium (von Meyer, 1829) è il secondo taxon più comune”, the three-toed horse is the second commonest animal there ([Wolf, Semprebon & Bernor 2012](wolf2012), p. 185). Its crowns, for the group.',
      sources: ['wolf2012'],
    },
    row: 'hipparionines',
    when: {
      text: '“The fossil-bearing lake bed sediments of this site have been dated ca. 10.3 Ma in age using the 40Ar/39Ar dating method (Swisher, 1996)” ([Wolf, Semprebon & Bernor 2012](wolf2012), p. 185). 10.3 Ma here.',
      sources: ['wolf2012'],
    },
    what: {
      text: '“nearly fifty skeletons of fossil mammals including the hipparionine horse … (as the second most common mammal after the antelope Miotragocerus)”, and “The skeletons are believed to have been deposited over a very short period of time” ([Wolf, Semprebon & Bernor 2012](wolf2012), p. 185). Twelve of its skulls, three maxillae and five teeth were studied for wear (p. 186).',
      sources: ['wolf2012'],
    },
    size: {
      text: 'From Bernor et al. 1997, as [Janis & Bernor](janisBernor2019) report it: “Hippotherium primigenium, a basal Old World hipparionin from Höwenegg (late Miocene of Germany), was of a similar size (BM ∼295kg) to a common zebra (Equus quagga burchelli)” ([Janis & Bernor 2019](janisBernor2019), p. 13).',
      sources: ['janisBernor2019'],
    },
    argued: {
      text: 'What it ate, and in what land. Its wear points “to an at most moderately abrasive paleodiet”, with “low amounts of dust and grit ingested with the hipparions’ food items” ([Wolf, Semprebon & Bernor 2012](wolf2012), p. 188), and “Höwenegg Hippotherium primigenium consumed more grass than expected when considering only the results of our mesowear analyses” (p. 189): “It had a mixed diet that included grass and browse and maybe hard endocarp fruits (such as Celtis)” (p. 190), in “subtropical to warm-temperate mesophytic forests” (p. 190). A three-toed, high-crowned horse eating some grass with little grit. Its running, beside the Linxia horse’s: “The running abilities of H. primigenium and C. africanum were weaker and more suited to slower movement in closed habitats” ([Sun et al. 2022](sun2022), p. 4).',
      sources: ['wolf2012', 'sun2022'],
    },
    where: pbdb('collection 22681, Höwenegg, about 2.5 km south of Immendingen'),
  },
  {
    id: 'dinohippus-mexicanus-rancho-el-ocote',
    name: 'Dinohippus mexicanus, close to Equus',
    animal: 'Dinohippus mexicanus, an equin, named in 1950',
    stage: 4,
    stageSaid: {
      text: 'Stage 4, argued. Its teeth, quoted: “The height of the crown in upper and lower molars is greater than 82.34 mm … Always the cement covers the crown” ([Carranza-Castañeda 2019](carranza2019), p. 14). No toes are known from Dinohippus mexicanus itself; for the genus, one toe in [Solounias et al.’s](solounias2018) specimen, “There is one dominant central digit III and two lateral splint bones” ([Solounias et al. 2018](solounias2018), p. 6), against “some evidence for the retention of side toes in Dinohippus” ([Janis & Bernor 2019](janisBernor2019), p. 10).',
      sources: ['carranza2019', 'solounias2018', 'janisBernor2019'],
    },
    row: 'equins',
    standing: 'stage',
    when: {
      text: 'The Rhino layer at Rancho El Ocote: “fission track in zircons gave the result of 4.8 ± 0.2 My” ([Carranza-Castañeda 2019](carranza2019), p. 6). 4.8 Ma here. Its oldest Mexican record, at Juchipila, lies between ashes of “6.95 ± 0.27 My in the lower and 5.59 ± 011 in the upper” (p. 4), as printed.',
      sources: ['carranza2019'],
    },
    what: {
      text: 'Skulls and jaws: skull IGM 7596 and jaws such as MPGJ 3946 at Rancho El Ocote, whose “premolars and molars are straight and hypsodont” ([Carranza-Castañeda 2019](carranza2019), p. 6). In two late skulls “the affinity with Equus is noticeable” (p. 14), and the teeth of the GTO 2 site F suggest “a transitional group between the late Hemphillian Dinohippus and early Blancan Equus” (p. 7).',
      sources: ['carranza2019'],
    },
    size: {
      text: '“Dinohippus (BM ∼170–500 kg) also tends to be of larger body size than Pliohippus” ([Janis & Bernor 2019](janisBernor2019), p. 9); the cheek tooth row of skull IGM 7596, P2–M3, is 157.9 mm ([Carranza-Castañeda 2019](carranza2019), p. 13).',
      sources: ['janisBernor2019', 'carranza2019'],
    },
    argued: {
      text: 'Ancestor or grade, and its toes. “Dinohippus represents the direct ancestor of Equus” ([Solounias et al. 2018](solounias2018), p. 3), the ladder’s wording; “Dinohippus (paraphyletic with respect to Equus)” ([Janis & Bernor 2019](janisBernor2019), p. 4). Its side toes: “A UNSM specimen (27855) definitively referred to as Dinohippus evidences lateral and medial first phalanges”, and F:AM 116128 “evidences complete (but very slender) medial and lateral metapodials”, though “From its age, it seems more likely that this individual would represent a specimen of Pliohippus” (p. 10). And its genus: [Barrón-Ortiz et al.](barronOrtiz2019) would have “‘Dinohippus’ mexicanus assigned to a new genus” ([Barrón-Ortiz et al. 2019](barronOrtiz2019), p. 10).',
      sources: ['solounias2018', 'janisBernor2019', 'barronOrtiz2019'],
    },
    where: pbdb('collection 18737, Rancho El Ocote (Basal), the Rhino layer'),
  },
  {
    id: 'laetoli-hipparion-trackway',
    name: 'Laetoli: three-toed footprints beside the hominins’',
    animal: 'Trackway B, made by “the tridactyl Hipparion sp. (now assigned to Eurygnathohippus)”',
    stage: 3,
    stageSaid: {
      text: 'Stage 3, quoted: “the famous Laetoli footprints of the tridactyl (three-toed) equid Hipparion” ([Vincelette et al. 2023](vincelette2023), p. 1). Crowns are not part of a track: the stage rests on its maker being a hipparionine.',
      sources: ['vincelette2023'],
    },
    row: 'hipparionines',
    standing: 'claim',
    traces: true,
    when: {
      text: '“Laetoli Hipparion trackway B formed approximately 3.66 Ma” ([Vincelette et al. 2023](vincelette2023), p. 6); “approx. 4Ma, Pliocene” ([Solounias et al. 2018](solounias2018), p. 12). 3.66 Ma here.',
      sources: ['vincelette2023', 'solounias2018'],
    },
    what: {
      text: 'A trackway at the site “that also contains footprints of the hominin Australopithecus” ([Vincelette et al. 2023](vincelette2023), p. 6). Side toes and the ground: “the side digits of tridactyl spring-footed equines probably did not contact the ground during standard, slow locomotion over firm substrates, they were positioned close enough to the ground (often approximately 5–6 cm above it) to make contact during locomotion in softer substrates, or in faster gaits” (p. 7). The three-toed horses lasted: “Tridactyl equines became extinct in North America at ca. 2 Ma, and at <1 Ma in southern Asia and Africa” ([Janis & Bernor 2019](janisBernor2019), p. 15).',
      sources: ['vincelette2023', 'janisBernor2019'],
    },
    argued: {
      text: 'What the side marks are, argued in print. [Solounias et al.](solounias2018): “We propose an alternative interpretation of the Laetoli footprints, where the side impressions represent expansions of the wings of the distal phalanx (our proposed digits I and V)”, the rear impression “was created by a posterior paw” ([Solounias et al. 2018](solounias2018), p. 18). Answered by [Vincelette et al.](vincelette2023): “we argue that the apparent side hoof impressions in the Laetoli equid trackway do indeed represent digits II and IV” ([Vincelette et al. 2023](vincelette2023), p. 6), and the rear impression “may relate to the particular substrate of Laetoli (soft ash)” (p. 7). C. M. Janis is an author of both that answer and [Janis & Bernor 2019](janisBernor2019); E. Renders, another of its authors, described the Laetoli horse prints in 1984.',
      sources: ['solounias2018', 'vincelette2023'],
    },
    where: pbdb(
      'collection 21800, Laetoli Loc. 8, used only as a point at Laetoli: which locality holds trackway B is not stated in the papers read',
    ),
  },
] as const satisfies readonly HorseFind[];
