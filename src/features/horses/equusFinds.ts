/**
 * The horses' last finds (#1772), from the first Equus to today: the Hagerman horse, Equus or
 * Plesippus; Montopoli, Equus reaching Europe, told from the papers that cite its unread
 * description; the stilt-legged horse, its own genus or Equus; horse DNA in Yukon and Alaskan
 * permafrost after the last bones; Botai, herded or hunted; DOM2, today's domestic horses; and
 * horses among the Indigenous peoples of the Plains and Rockies by the 1600s, told from a paper
 * co-authored with Lakota, Pawnee and Comanche knowledge keepers, with no image of remains. Wally's
 * Beach has no card: its jaws are the Botai card's wild comparison. The third part of
 * `HORSE_FINDS`: see `finds.ts`. Pure.
 */

import type { HorseFind } from './finds';
import { mapped, pbdb } from './places';

export const EQUUS_FINDS = [
  {
    id: 'equus-simplicidens-hagerman',
    name: 'The Hagerman horse: the first Equus, or Plesippus',
    animal:
      'Equus simplicidens, or Plesippus simplicidens, as papers disagree; first described from Hagerman as Plesippus shoshonensis',
    stage: 4,
    stageSaid: {
      text: 'Stage 4, quoted in part. Gazin, of the Hagerman feet: “The feet are comparatively small, and the splint bones are reduced but with their average length relatively greater than in Equus” ([Gazin 1936](gazin1936), p. 290). Its crowns: the skull’s “infraorbital foramen is placed high on the maxilla reflecting the horses great cheek tooth crown height” ([Bernor et al. 2019](bernor2019), p. 2). One toe and long crowns are also in Matthew’s diagnosis of Plesippus, from the Blanco of Texas, as Gazin quotes it (p. 290).',
      sources: ['gazin1936', 'bernor2019'],
    },
    row: 'equus',
    standing: 'placement',
    when: {
      text: 'About 3.2–3.3 Ma: [Bernor et al.](bernor2019) give the quarry “3.3 Ma” (p. 2) and “roughly 3.19 Ma” (p. 13) without a source ([Bernor et al. 2019](bernor2019)); the only sourced figure is the beds’, which “range from 4.18 to 3.11 Ma (Ruez Jr., 2009a)” (p. 13). 3.25 Ma here, the middle of 3.2–3.3.',
      sources: ['bernor2019'],
    },
    what: {
      text: '“over 130 skulls and a large quantity of other skeletal material … About a quarter to a third of the skulls include lower jaws, and 8 or 10 specimens are comprised of the greater part of the skeleton” ([Gazin 1936](gazin1936), p. 284). A trace of a fifth finger: “A fifth metacarpal has been observed in only one specimen, and in this case it was smaller than the trapezium that was also present. The bone is nodular in shape and about 11.5 mm long” (p. 311). A watery land: “Such an assemblage suggests a well-watered area with lakes or streams and possibly swampy sections” (p. 285).',
      sources: ['gazin1936'],
    },
    size: {
      text: '“the fossil species compares favorably in size of skull and limb proportions with E. grevyi” ([Gazin 1936](gazin1936), p. 294), Grévy’s zebra.',
      sources: ['gazin1936'],
    },
    argued: {
      text: 'Inside Equus or outside. “North American Pliocene Equus simplicidens represents the likely ancestral stock for the origin of Eurasian stenonine horses … Our results do not support Plesippus and Allohippus at either the generic or subgeneric ranks” ([Cirilli et al. 2021](cirilli2021), p. 8); against, “E. idahoensis, E. simplicidens, and E. stenonis lie outside of crown group Equus” ([Barrón-Ortiz et al. 2019](barronOrtiz2019), p. 5). A zebra? “McDonald (1996) was justified in referring to Hagerman horse Equus simplicidens as a zebra”, from “an initial evaluation of a restricted sample” ([Bernor et al. 2019](bernor2019), p. 16); others, as [Cirilli et al.](cirilli2022) report them, held that the likeness to Grévy’s zebra “might be allometrically related to the large skull size” ([Cirilli et al. 2022](cirilli2022), p. 6). How the herd died: they “accumulated naturally around a water hole, aided possibly by bog trapping” ([Gazin 1936](gazin1936), p. 284), or a flood, or drought then a flash flood, the later views [Bernor et al.](bernor2019) report (p. 13).',
      sources: ['cirilli2021', 'barronOrtiz2019', 'bernor2019', 'cirilli2022', 'gazin1936'],
    },
    where: pbdb('collection 19808, Hagerman (Gidley Horse Quarry), Twin Falls County'),
  },
  {
    id: 'equus-datum-montopoli',
    name: 'Montopoli: Equus reaches Europe',
    animal: 'Equus cf. livenzovensis, a stenonine horse',
    stage: 4,
    stageSaid: {
      text: 'Stage 4, inferred: only toe bones of its middle digit are described. For the genus, quoted: “Hoof without soft pad, 3rd phalanx is strong and broad”, and side metapodials “Reduced up to the diaphysis and the proximal epiphysis” ([Cirilli et al. 2021](cirilli2021), Table 1, p. 5).',
      sources: ['cirilli2021'],
    },
    row: 'equus',
    standing: 'claim',
    when: {
      text: '“ca. 2.6 Ma” ([Bernor et al. 2019](bernor2019), p. 2). 2.6 Ma here. The event: “The Old World Equus Datum is a widely recognized biochronological event by geochronologists, correlative with the beginning of the Pleistocene, 2.58 Ma” ([Cirilli et al. 2021](cirilli2021), p. 1).',
      sources: ['bernor2019', 'cirilli2021'],
    },
    what: {
      text: 'Second-hand: the paper that describes it could not be read, and its age and claim here come from the later papers that cite it, by three of its four authors among others. “Bernor et al. (2018) reported the first occurring Equus in Italy at the locality of Montopoli, ca. 2.6 Ma which they referred to E. cf. livenzovensis. This sample is represented by very large anterior and posterior 1st and 2nd phalanges III closely comparable to E. livenzovensis from Khapry, near the Azov Sea” ([Bernor et al. 2019](bernor2019), p. 2). “The species represents the Equus Datum in Western Eurasia” ([Cirilli et al. 2022](cirilli2022), p. 17).',
      sources: ['bernor2019', 'cirilli2022'],
    },
    argued: {
      text: 'A one-toed newcomer beside a three-toed survivor? From the same locality, not the same layer: “The ‘Hipparion’ sp. from Montopoli is represented by a single incomplete upper cheek tooth that, however, shows some morphological features distinct from the first Equus, E. livenzovensis occurring in the same locality … the Montopoli specimen represents one of the last occurrences of three-toed horses in Europe and may, in fact, be a small species of Cremohipparion” ([Cirilli et al. 2022](cirilli2022), p. 17); “at the present time the effective co-existance of Equus and hipparion is found in the localities of Montopoli (Italy) and Roca-Neyra (France)” (p. 27). Equus spread fast: at Longdan, China, “magnetically dated to 2.55 Ma” (p. 26), and in Africa from 2.44 Ma (p. 20).',
      sources: ['cirilli2022'],
    },
    unread: {
      text: 'Its description, Bernor, Cirilli, Wang & Rook 2018, in the Bollettino della Società Paleontologica Italiana 57, could not be read; the later papers stand in.',
      sources: ['bernor2019'],
    },
    where: pbdb(
      'collection 44089, Montopoli, Lower Valdarno, which records Equus cf. livenzovensis',
    ),
  },
  {
    id: 'haringtonhippus-stilt-legged',
    name: 'The stilt-legged horse: its own genus, or Equus',
    animal:
      'Haringtonhippus francisci, as its genus’s describers name it, or Equus francisci; first named in 1915',
    stage: 4,
    stageSaid: {
      text: 'Stage 4, inferred: its paper describes “slender, stilt-like distal limb bones with narrow hooves reminiscent of extant Eurasian hemionines” ([Heintzman et al. 2017](heintzman2017), p. 2), but no toe count or crown height.',
      sources: ['heintzman2017'],
    },
    row: 'haringtonhippus',
    standing: 'placement',
    when: {
      text: 'Its holotype, from the Lissie Formation of Wharton County, Texas, is “~125–780 ka BP” ([Heintzman et al. 2017](heintzman2017), p. 9), and “has no direct date” (p. 9); 0.4525 Ma here, the middle of that range. Its last records are uncalibrated radiocarbon ages, so not on this story’s axis: “~14.4 14C ka BP” from a Yukon metacarpal, YG 401.235, [Heintzman et al.’s](heintzman2017) own date, and “~13.1 14C ka BP from Gypsum Cave, Nevada”, Weinstock et al. 2005’s, as they report it (p. 8).',
      sources: ['heintzman2017'],
    },
    what: {
      text: 'The holotype, TMM 34–2518: “A partial skeleton consisting of a complete cranium, mandible, and a stilt-legged third metatarsal (MTIII)” ([Heintzman et al. 2017](heintzman2017), p. 6), which gave no DNA. The genus is defined from genomes of other bones: “We analyzed 26 full mitochondrial genomes and 17 partial nuclear genomes from late Pleistocene NWSL equids” (p. 3), from the Yukon, Wyoming, Nevada and New Mexico (p. 8). It lived beside caballine horses: “populations of stilt-legged Haringtonhippus and stout-legged caballine Equus were sympatric, both north and south of the continental ice sheets, through the late Pleistocene and became extinct at roughly the same time” (p. 10).',
      sources: ['heintzman2017'],
    },
    argued: {
      text: 'Its own genus: it “falls outside of crown group Equus. We therefore propose a new genus, Haringtonhippus” ([Heintzman et al. 2017](heintzman2017), p. 1), “the sister genus to Equus” (p. 8). Or inside Equus: “our results suggest that Haringtonhippus should be considered a synonym of Equus” ([Barrón-Ortiz et al. 2019](barronOrtiz2019), p. 10), a rejection [Cirilli et al.](cirilli2022) report as “not accepted by other authors on philosophical grounds” ([Cirilli et al. 2022](cirilli2022), p. 45). Earlier anatomists put it with the Asian wild asses: “That the cues of morphology have turned out to be misleading in this case underlines a recurrent problem” ([Heintzman et al. 2017](heintzman2017), p. 10). Drawn beside Equus, a dashed bracket into it.',
      sources: ['heintzman2017', 'barronOrtiz2019', 'cirilli2022'],
    },
    where: mapped(
      'Wharton County, Texas, where the holotype was found, approximate: the paper gives no coordinates',
    ),
  },
  {
    id: 'klondike-sedadna',
    name: 'The Klondike cores: horse DNA after the last bones',
    animal: 'Equus, “specifically limited to caballine horse”, known from DNA in frozen silt',
    stage: 4,
    stageSaid: {
      text: 'Stage 4, inferred: DNA, no bones ([Murchie et al. 2021](murchie2021), p. 4).',
      sources: ['murchie2021'],
    },
    row: 'equus',
    standing: 'claim',
    when: {
      text: '“The persistence of Equus and Mammuthus until ~9200 cal BP and perhaps as late as ~5700 cal BP … lies well beyond the last dated macrofossils” ([Murchie et al. 2021](murchie2021), p. 10). 0.0092 Ma here, about 9,200 calendar years ago.',
      sources: ['murchie2021'],
    },
    what: {
      text: 'DNA from 21 samples of permafrost silt at four sites in the Klondike goldfields, “dating to ca. 30,000–4000 calibrated (calendar) years before present (cal BP)” ([Murchie et al. 2021](murchie2021), p. 2; Table 1, p. 4). As willows spread, “ca. 13,500 and 10,000 cal BP, Asteraceae and Poaceae correspondingly decline in relative sedaDNA abundance while grazing megafaunal DNA largely disappears” (p. 7).',
      sources: ['murchie2021'],
    },
    argued: {
      text: 'How late. Of the ~5700 cal BP signal: “Although the authenticity of the identifications is not in question …, the wide temporal gap between these sedaDNA molecules and dated bones is concerning” ([Murchie et al. 2021](murchie2021), p. 11), and “reworking of older sediments can be an inherent problem when assessing last appearance dates” (p. 10). Why they went: “the rise of mesic-hydric woody shrub DNA during the Allerød oscillation (13,900–12,900 cal BP) and early Holocene are clearly associated with an abrupt decline in megafaunal sedaDNA” (p. 10), yet the same paragraph finds “potential support in this dataset for both bottom-up and top-down pressures” (p. 10), and “evidence of anthropogenic contributions to the ecological turnover in eastern Beringia remain functionally absent” (p. 10). Its odd-toed DNA could also be “Equus (or its familial relative, Haringtonhippus [stilt-legged horse])” (p. 4).',
      sources: ['murchie2021'],
    },
    where: mapped(
      'Hunker Creek, by the Bear Creek Subdivision near Dawson, a point for the Klondike goldfields, approximate: the paper maps its sites but prints no coordinates',
    ),
  },
  {
    id: 'stevens-village-sedadna',
    name: 'Stevens Village: horse DNA in Alaskan permafrost',
    animal: 'Equus, caballine, known from short mitochondrial DNA in a frozen layer',
    stage: 4,
    stageSaid: {
      text: 'Stage 4, inferred: DNA, no bones ([Haile et al. 2009](haile2009), p. 22354).',
      sources: ['haile2009'],
    },
    row: 'equus',
    when: {
      text: '“mtDNA of mammoth and horse could be obtained from a single layer dated to between ≈10,500 and 7,600 yr BP” ([Haile et al. 2009](haile2009), p. 22354), calendar years, from luminescence and radiocarbon dates on plants (p. 22353). 0.00905 Ma here, the middle of that span.',
      sources: ['haile2009'],
    },
    what: {
      text: 'Duplicates of “15 permafrost core samples for sedaDNA analysis” ([Haile et al. 2009](haile2009), p. 22353); the horse DNA is short fragments of its 16S gene, from one layer (Table 1, p. 22354). “The recovery of mammoth and horse DNA from the 10,500- to 7,600-year-old sediments suggests that both species survived in interior Alaska for at least 2,600 and 3,700 years longer, respectively, than established from macrofossil surveys” (p. 22354). The controls held none: their reads “derive from common laboratory contaminants—cow, pig, or mouse” (p. 22354).',
      sources: ['haile2009'],
    },
    argued: {
      text: 'Could the DNA have moved from older layers? The authors argue not: it “would require the DNA to have migrated more than 8 m upward through frozen sediments” ([Haile et al. 2009](haile2009), p. 22354). And of people: “our finding that mammoth and horse overlapped with humans for several millennia in the region where people initially entered the Americas challenges theories that megafaunal extinction occurred within centuries of human arrival” (p. 22352).',
      sources: ['haile2009'],
    },
    where: {
      text: 'Its point is the paper’s, “65° 59’N, 148° 57’W”, near Stevens Village on the Yukon River ([Haile et al. 2009](haile2009), p. 22353).',
      sources: ['haile2009'],
    },
  },
  {
    id: 'botai-przewalski-horses',
    name: 'Botai: the first herded horses, or hunted wild ones',
    animal: 'The horses of Botai, Eneolithic Kazakhstan, ancestors of Przewalski’s horses',
    stage: 5,
    stageSaid: {
      text: 'Argued: 5, herded, or 4, wild and hunted, as the papers on its card disagree. Drawn as 5, dashed ([Gaunitz et al. 2018](gaunitz2018); [Taylor & Barrón-Ortiz 2021](taylorBarronOrtiz2021)).',
      sources: ['gaunitz2018', 'taylorBarronOrtiz2021'],
    },
    row: 'przewalski',
    standing: 'stage',
    when: {
      text: '“dated to ~3,500BC” ([Gaunitz et al. 2018](gaunitz2018), supplement, HAL PDF p. 18); “around 3500 bce” ([Librado et al. 2024](librado2024), p. 819). 0.0055 Ma here, about 5,500 years ago.',
      sources: ['gaunitz2018', 'librado2024'],
    },
    what: {
      text: 'Over 300,000 horse bone fragments from four Botai settlements ([Gaunitz et al. 2018](gaunitz2018), supplement, HAL PDF p. 18). Genomes: “We generated 42 ancient horse genomes, including 20 from Botai” (HAL PDF p. 3), and “our data indicate that Przewalski’s horses are the feral descendants of horses herded at Botai and not truly wild horses” (p. 3); “All domestic horses dated from ~4,000 ya to present only show ~2.7% of Botai-related ancestry” (p. 3). One horse “likely showed limited un-pigmented areas and leopard spots” (p. 4). A likely corral: an enclosure at Botai like one at Krasnyi Yar “likely corresponding to a horse corral”, “showing close-set post molds, merging to form a palisade trench” (p. 4). Later, in 36 Botai horses, “we found no evidence for close-kin mating, but we did find shortened generation times” ([Librado et al. 2024](librado2024), p. 822).',
      sources: ['gaunitz2018', 'librado2024'],
    },
    argued: {
      text: 'Herded or hunted. Hunted: “we suggest that archaeological materials from Botai are most effectively explained through the regularized mass harvesting of wild Przewalski’s’ horses—meaning that the origins of horse domestication may lie elsewhere” ([Taylor & Barrón-Ortiz 2021](taylorBarronOrtiz2021), p. 1); the tooth damage read as bit wear “is likely generated by natural disturbances in dental development and wear, rather than through contact with bridle equipment” (p. 1), no commoner than in wild North American horses (p. 6); and, from earlier analyses of the Botai horses’ ages and sexes as they report them, “at face value, the overall mortality patterns found at Botai appear fundamentally inconsistent with pastoral management” (p. 3). Their wild comparison includes six jaws from Wally’s Beach, Alberta, one scored like the Botai teeth (pp. 5, 8). Herded, in the original authors’ rebuttal, an unreviewed preprint: the critique “misrepresents key methodologies applied in the original analyses” ([Outram et al. 2021](outram2021), p. 1), and “We suggest that it went through a period of husbandry in the early processes of horse domestication” (p. 4). Between: Botai peoples “may have exercised husbandry practices involving corralling and horse reproductive control through shortened generation times, in line with the prey domestication pathway” ([Librado et al. 2024](librado2024), p. 822), and the bit wear “was initially identified as bit wear, but this interpretation has since been challenged” (p. 819).',
      sources: ['taylorBarronOrtiz2021', 'outram2021', 'librado2024'],
    },
    unread: {
      text: 'The first Botai bit-wear and milk paper ([Outram et al. 2009](doi:10.1126/science.1168594)), quoted only as later papers summarise it; and the paper on hunting at Wally’s Beach ([Waters et al. 2015](doi:10.1073/pnas.1420650112)).',
      sources: ['librado2021'],
    },
    where: mapped(
      'the village of Botai, North Kazakhstan, approximate: no paper read gives the site’s coordinates',
    ),
  },
  {
    id: 'dom2-lower-volga-don',
    name: 'DOM2: where today’s horses come from',
    animal: 'Equus caballus, the DOM2 lineage of today’s domestic horses',
    stage: 5,
    stageSaid: {
      text: 'Stage 5, domestic: their genomes show close-kin mating “in some of the earliest DOM2 sequenced” ([Librado et al. 2024](librado2024), p. 821).',
      sources: ['librado2024'],
    },
    row: 'domestic',
    when: {
      text: 'Their ancestors “lived in the Western Eurasia steppes, especially the lower Volga-Don, but not in Anatolia, during the late fourth and early third millennia bc” ([Librado et al. 2021](librado2021), p. 636); their numbers grew from “about 2190 (2310–2160) bce for the rise of widespread horse-based mobility” ([Librado et al. 2024](librado2024), p. 821). 0.0042 Ma here, about 2200 BCE.',
      sources: ['librado2021', 'librado2024'],
    },
    what: {
      text: 'Genomes: “273 ancient horse genomes” ([Librado et al. 2021](librado2021), p. 634), then “475 ancient horse genomes” ([Librado et al. 2024](librado2024), p. 819). The closest to DOM2: “three horses from the western lower Volga-Don region … associated with Steppe Maykop (Aygurskii), Yamnaya (Repin) and Poltavka (Sosnovka) contexts, dated to about 3500 to 2600 bc” ([Librado et al. 2021](librado2021), p. 635). “By around 2200–2000 bc, the typical DOM2 ancestry profile appeared outside the Western Eurasia steppes in Bohemia (Holubice), the lower Danube (Gordinesti II) and central Anatolia (Acemhöyük)” (p. 636). Their selected genes suggest “shifting use toward horses that were more docile, more resilient to stress and involved in new locomotor exercise” (p. 637).',
      sources: ['librado2021', 'librado2024'],
    },
    argued: {
      text: 'Did horses carry the Yamnaya into Europe? “Our results reject the commonly held association between horseback riding and the massive expansion of Yamnaya steppe pastoralists into Europe around 3000 bc” ([Librado et al. 2021](librado2021), p. 634); “Yamnaya-related steppe migrations and the spread of DOM2 horses are, thus, chronologically incompatible” ([Librado et al. 2024](librado2024), p. 821). The other side, horses of the Corded Ware culture with about a fifth DOM2 ancestry and signs of riding in about one in twenty Carpathian skeletons, is known here only as [Librado et al.](librado2024) report it (p. 819). Chariots or riding first: the profiles’ rise “before the earliest evidence for chariots supports horseback riding fuelling the initial dispersal of DOM2 horses” ([Librado et al. 2021](librado2021), p. 636).',
      sources: ['librado2021', 'librado2024'],
    },
    where: mapped(
      'Volgograd, a point for the lower Volga–Don, approximate: the sites’ coordinates are in the papers’ supplements, which were not read',
    ),
  },
  {
    id: 'plains-horses-17th-century',
    name: 'Horses back in the Americas, with people',
    animal:
      'Equus caballus, the horses of Indigenous peoples of the Plains and the northern Rockies',
    stage: 5,
    stageSaid: {
      text: 'Stage 5, quoted: the Kaw River horse shows “characteristic damage linked to the use of a metal bit” ([Taylor et al. 2023](taylor2023), p. 1319), and “early plains horses were already used for mounted riding” (p. 1320).',
      sources: ['taylor2023'],
    },
    row: 'domestic',
    standing: 'claim',
    when: {
      text: '“by the first half of the 17th century CE at the latest” ([Taylor et al. 2023](taylor2023), p. 1321), earlier than the colonial texts’ model of a spread after the Pueblo Revolt of 1680 (pp. 1316, 1322). A Bayesian model gives “a date of between 1516 and 1599 CE (2σ modeled range) for the initial adoption of horses by Indigenous societies in western North America, with a median boundary date of ~1544 CE” (p. 1317); a plateau in the calibration curve “prevents easy discrimination between horses dating between 1670 CE and the early 20th century CE” (p. 1317). 0.0004 Ma here, about 400 years ago.',
      sources: ['taylor2023'],
    },
    what: {
      text: 'A paper written with Lakota, Pawnee and Comanche knowledge keepers among its authors, joining dating, genomes, isotopes and Indigenous oral history. “A horse phalanx from an Indigenous-affiliated context at Paa’ko Pueblo, New Mexico, and a metacarpal from American Falls Reservoir, Idaho, demonstrate the presence of horses among Native communities as far north as Idaho by the first half of the 17th century CE” ([Taylor et al. 2023](taylor2023), p. 1318). Their ancestry: “Archaeological and modern North American horses show strong Iberian genetic affinities, with later influx from British sources, but no Viking proximity” (p. 1316), and they “do not share an excess of genetic ancestry with Late Pleistocene North American horses” (p. 1322). Their care: a foal from Blacks Fork, Wyoming, had healed from “a severe, healed cranial fracture” (p. 1318), and a winter diet is suggested by a carbon value “potentially reflecting winter foddering with the Indigenous domestic crop maize” (p. 1321).',
      sources: ['taylor2023'],
    },
    argued: {
      text: 'Whose history. “Historical models … are almost exclusively derived from textual sources written by European observers” ([Taylor et al. 2023](taylor2023), p. 1316). From Lakota knowledge, as the paper gives it: “Given that the Horse Nation is foundational to Lakota lifeways (16), one possible implication of this finding is that relationships of the kind developed by Lakota peoples could have already been in place by the Late Pleistocene … Testing these implications requires further paleontological, archaeological, genetic, and ethnographic research” (p. 1322).',
      sources: ['taylor2023'],
    },
    where: mapped(
      'American Falls Reservoir, Idaho, where one of the dated bones was found, approximate: the paper gives no coordinates in its main text',
    ),
  },
] as const satisfies readonly HorseFind[];
