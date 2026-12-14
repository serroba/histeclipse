/**
 * What the horses story shows both ways (#1772): a ladder or a bush, the story's own question; is
 * the first "horse" a horse; grass or grit, why the crowns grew tall; why the side toes were lost;
 * whether all five fingers are still there; what Equus is; why horses vanished from the Americas;
 * and Botai, herded or hunted. Each side in its own papers' words. The ladder is Marsh's, Matthew's
 * and Stirton's; no paper read calls Simpson's scheme a ladder, and [Janis & Bernor](janisBernor2019) and MacFadden
 * put him with the bush. Strömberg 2006 was not read: it is given only as [Damuth & Janis](damuthJanis2011) give it.
 *
 * Pure.
 */

import type { Claim } from './finds';

export interface Dispute {
  readonly id:
    | 'ladder'
    | 'first-horse'
    | 'crowns'
    | 'side-toes'
    | 'five-digits'
    | 'what-is-equus'
    | 'extinction'
    | 'botai';
  readonly title: string;
  readonly claims: readonly Claim[];
}

export const DISPUTES: readonly Dispute[] = [
  {
    id: 'ladder',
    title: 'A ladder or a bush?',
    claims: [
      {
        text: 'The ladder. “In Marsh’s time, horse phylogeny was thought to be linear (orthogenetic), implying a teleological destiny for descendant species to progressively improve, culminating in modern-day Equus” ([MacFadden 2005](macfadden2005), p. 1728). “Marsh [1] produced an early orthogenetic scheme … Matthew [4], however, did produce a phylogeny detailing 10 stages, actual morphological grades, ascending from Eohippus to Equus. Stirton [5] provided a widely accepted augmentation of Matthew’s earlier work with his revised orthogonal scheme” ([Cirilli et al. 2022](cirilli2022), p. 2). It lives on in sentences such as “Orohippus gave rise to Epihippus in the earliest Uintan and the latter gave rise to Duchesnehippus” ([Kelly & Murphey 2016](kellyMurphey2016), p. 8, summarising MacFadden 1998).',
        sources: ['macfadden2005', 'cirilli2022', 'kellyMurphey2016'],
      },
      {
        text: 'The bush. “Since the early 20th century, however, paleontologists have understood that the pattern of horse evolution is a more complex tree with numerous ‘side branches,’ some leading to extinct species and others leading to species closely related to Equus” ([MacFadden 2005](macfadden2005), p. 1728); “the originally-perceived linear pattern of horse evolution has been reinterpreted as a bushy, branching one (Simpson, 1951; MacFadden, 1992)” ([Janis & Bernor 2019](janisBernor2019), p. 1). The anchitheriines and the hipparionines, off the line to Equus, “have been sidelined in the evolutionary narratives” (p. 2). These papers put Simpson with the bush; none read calls his scheme a ladder.',
        sources: ['macfadden2005', 'janisBernor2019'],
      },
      {
        text: 'What the finds show. “Merychippus” primus, “broadly ancestral to Calippus, Pliohippus, and Equus” in Stirton’s scheme, is a side twig in a cladogram that “tends to falsify the hypotheses of Stirton and Quinn” ([Hulbert & MacFadden 1991](hulbertMacFadden1991), p. 41); Pliohippus, the first one-toed horse, is “excluded from ancestry of more derived equins” ([Janis & Bernor 2019](janisBernor2019), p. 9); and body size went through “two distinctly different phases”, not “a linear progression toward larger body size” ([MacFadden 2005](macfadden2005), p. 1730). Yet “the story of horse evolution remains one of some degree of ‘progression’” ([Janis & Bernor 2019](janisBernor2019), pp. 1–2).',
        sources: ['hulbertMacFadden1991', 'janisBernor2019', 'macfadden2005'],
      },
    ],
  },
  {
    id: 'first-horse',
    title: 'Is the first “horse” a horse?',
    claims: [
      {
        text: 'A palaeothere. Froehlich 2002, as [Bronnert & Métais](bronnertMetais2023) report it, “suggested that Hyracotherium leporinum from the MP8-9 of England may be the most basal paleotheriid that diversified subsequently and exclusively in Europe, whereas equids would have originated and diversified in North America during the early Eocene” ([Bronnert & Métais 2023](bronnertMetais2023), p. 313).',
        sources: ['bronnertMetais2023'],
      },
      {
        text: 'An equoid, possibly a horse. [Bronnert & Métais](bronnertMetais2023) place Hyracotherium as an equoid of uncertain family, “suggesting that this taxon might be a North American equid not closely related to European paleotheriids” ([Bronnert & Métais 2023](bronnertMetais2023), p. 313), and keep Sifrhippus in the horse family (p. 289).',
        sources: ['bronnertMetais2023'],
      },
      {
        text: 'Not a horse. “Our analysis shows that Hyracotherium and many taxa previously referred to as Hyracotherium must be excluded from Equoidea, and even from Hippomorpha (even in the strict consensus tree)” ([Tissier & Smith 2026](tissierSmith2026), p. 4), and “Pliolophus, senior synonym of Sifrhippus and Arenahippus, is now considered as a stem-perissodactyl instead” (p. 4). Others, they note, “favor the view of a single lineage of Hyracotherium in North America, arguing against the use of cladotaxonomy for early perissodactyls” (p. 1).',
        sources: ['tissierSmith2026'],
      },
    ],
  },
  {
    id: 'crowns',
    title: 'Grass or grit: why the crowns grew tall',
    claims: [
      {
        text: 'Grass. “many other clades of horses evolved high-crowned teeth adapted for grazing on the extensive grasslands of more open-country biomes, which spread during the Miocene (25 to 15 Ma)” ([MacFadden 2005](macfadden2005), p. 1730).',
        sources: ['macfadden2005'],
      },
      {
        text: 'The timing. Strömberg 2006, not read here, as [Damuth & Janis](damuthJanis2011) give it: “Strömberg (2006) provides palaeobotanical evidence from plant phytoliths for the presence of extensive grasslands in North America considerably earlier in the Miocene, at around 22 Ma. This discovery resulted in a perceived problem … an apparent ‘adaptive lag’” ([Damuth & Janis 2011](damuthJanis2011), p. 752). They answer that “moderate hypsodonty in equids is indeed coincident with the appearance of grasslands, but the acquisition of a greater degree of hypsodonty occurs considerably later than the initial radiation of the Equinae” (p. 753), and that “soil consumption, rather than the consumption of grass plants per se, may be the missing piece of the puzzle” (p. 733).',
        sources: ['damuthJanis2011'],
      },
      {
        text: 'Grit. Mirroring other studies, “the overall pattern of the timing of the attainment of hypsodonty is inconsistent with grazing as the main impetus for the ‘Great Transition’ within equids”; “Microwear patterns, particularly high degrees of enamel pitting (particularly large pits) and unusually coarse scratch textures in all five families, are consistent with exposure to exogenous grit as the main driver of hypsodonty acquisition prior to the consumption of significant levels of grass”. For horses, both: “grass was a much more common dietary item for equids than for the other families, and when combined with exogenous grit … may explain the more extreme acquisition of hypsodonty in equids” ([Semprebon, Rivals & Janis 2019](semprebon2019), p. 1).',
        sources: ['semprebon2019'],
      },
      {
        text: 'Two finds add to it without settling it. At Ashfall, about 11.86 Ma, high-crowned horses fed in open land on C3 plants, with no definite sign of C4 grass ([Ward 2023](ward2023), pp. ii, 28–29). At Höwenegg, about 10.3 Ma, a three-toed horse ate grass and browse in a forest with little grit ([Wolf, Semprebon & Bernor 2012](wolf2012), pp. 188–190).',
        sources: ['ward2023', 'wolf2012'],
      },
    ],
  },
  {
    id: 'side-toes',
    title: 'Why the side toes were lost',
    claims: [
      {
        text: 'Strength, then lightness. “Our results support the hypothesis that increasing body mass was a potential driver of digit reduction because a single, robust digit could resist the increased bending forces better than three smaller digits of the same total bone area. However, other factors were likely involved … Thus, selection may have been for a combination of increased strength and decreased inertia, or one followed by the other” ([McHorse, Biewener & Pierce 2017](mchorse2017), MS p. 15, l. 317–324).',
        sources: ['mchorse2017'],
      },
      {
        text: 'Not body size: big hipparionines kept three toes. “Eurygnathohippus hasumensis (BM ∼500 kg …) and Proboscidipparion sinense (BM ∼465 …) are both fully tridactyl, and thus body size increase cannot be the major driver of monodactyly”; instead “the transition to monodactyly is correlated with selection for greater efficiency of locomotion” ([Janis & Bernor 2019](janisBernor2019), pp. 12–13), and the loss “may not necessarily be adaptive per se” (p. 15). “In terms of monodactyly, at least, Equus was fundamentally a lucky genus” (p. 16).',
        sources: ['janisBernor2019'],
      },
      {
        text: 'The bigger change. “the most important change was the transformation of the original ‘pad foot’ into the more derived ‘spring foot,’ with the acquisition of an unguligrade limb posture” ([Janis & Bernor 2019](janisBernor2019), p. 1).',
        sources: ['janisBernor2019'],
      },
    ],
  },
  {
    id: 'five-digits',
    title: 'Are all five fingers still there?',
    claims: [
      {
        text: 'A claim: [Solounias et al.](solounias2018) “propose that all five digits are partially present in the modern adult forelimb”: “Metacarpals II and IV each exhibit a ventral ridge, which we suggest represents the undifferentiated digits I and V” ([Solounias et al. 2018](solounias2018), p. 1), in “an hourglass pattern of reduction where the proximal- and distal-most parts of the digits are retained” (p. 2).',
        sources: ['solounias2018'],
      },
      {
        text: 'Answered in part. “This supports the insightful conjecture [18] that, although there are no obviously visible remnants of the proximal portions of digits one and five, these are preserved as ridges on the plantar surface of metapodials two and four” ([Vincelette et al. 2023](vincelette2023), p. 5); but “The embryological evidence and the anatomy of the equid pedal nerves and blood vessels do not support the hypothesis of [18] regarding the retention of distal remnants of the side digits in modern horses” (p. 17). C. M. Janis is an author of this answer.',
        sources: ['vincelette2023'],
      },
      {
        text: 'Old traces, and atavisms. At Hagerman, “A fifth metacarpal has been observed in only one specimen” ([Gazin 1936](gazin1936), p. 311). “occasional individuals of modern Equus possess complete additional digits as an atavism” ([Janis & Bernor 2019](janisBernor2019), p. 2).',
        sources: ['gazin1936', 'janisBernor2019'],
      },
    ],
  },
  {
    id: 'what-is-equus',
    title: 'What is Equus?',
    claims: [
      {
        text: 'One genus from the Hagerman horse on: “North American Pliocene Equus simplicidens represents the likely ancestral stock for the origin of Eurasian stenonine horses … Our results do not support Plesippus and Allohippus at either the generic or subgeneric ranks” ([Cirilli et al. 2021](cirilli2021), p. 8).',
        sources: ['cirilli2021'],
      },
      {
        text: 'Equus as its crown group: “The taxonomic implications of delimiting Equus to clade 6 in our phylogenetic tree include elevation of Allohippus and Plesippus to generic rank, assignment of a new genus to ‘Dinohippus’ mexicanus, and synonymy of Haringtonhippus with Equus” ([Barrón-Ortiz et al. 2019](barronOrtiz2019), p. 1).',
        sources: ['barronOrtiz2019'],
      },
      {
        text: 'From genomes, the stilt-legged horse “falls outside of crown group Equus. We therefore propose a new genus, Haringtonhippus” ([Heintzman et al. 2017](heintzman2017), p. 1).',
        sources: ['heintzman2017'],
      },
    ],
  },
  {
    id: 'extinction',
    title: 'Why did horses vanish from the Americas?',
    claims: [
      {
        text: 'Several causes. “Equus became extinct in the New World ~10,000 years ago, probably as a result of multiple factors including climate change and hunting by early humans” ([MacFadden 2005](macfadden2005), p. 1729).',
        sources: ['macfadden2005'],
      },
      {
        text: 'People. “We show that the severity of extinction is strongly tied to hominin palaeobiogeography, with at most a weak, Eurasia-specific link to climate change … strong support for modern humans as the primary driver of the worldwide megafauna losses” ([Sandom et al. 2014](sandom2014), p. 1).',
        sources: ['sandom2014'],
      },
      {
        text: 'One event, quickly, of unnamed cause. “Our results leave open the possibility for a small level of background extinctions (0–8 genera) followed by a surge in extinction rates that wiped out the remaining taxa (23–31 genera) between 12,000 and 10,000 radiocarbon years B.P.”; “Whether or not background extinctions took place, that a catastrophic event or process occurred at the end of the Pleistocene is abundantly clear” ([Faith & Surovell 2009](faithSurovell2009), p. 20644). Both horse groups “became extinct at roughly the same time” ([Heintzman et al. 2017](heintzman2017), p. 10).',
        sources: ['faithSurovell2009', 'heintzman2017'],
      },
      {
        text: 'Long after the people came. Horses “overlapped with humans for several millennia in the region where people initially entered the Americas” ([Haile et al. 2009](haile2009), p. 22352). In the Yukon, “the rise of mesic-hydric woody shrub DNA during the Allerød oscillation (13,900–12,900 cal BP) and early Holocene are clearly associated with an abrupt decline in megafaunal sedaDNA”, with “potential support in this dataset for both bottom-up and top-down pressures” ([Murchie et al. 2021](murchie2021), p. 10).',
        sources: ['haile2009', 'murchie2021'],
      },
    ],
  },
  {
    id: 'botai',
    title: 'Botai: herded or hunted?',
    claims: [
      {
        text: 'Herded. “our data indicate that Przewalski’s horses are the feral descendants of horses herded at Botai and not truly wild horses” ([Gaunitz et al. 2018](gaunitz2018), HAL PDF p. 3); the original authors’ rebuttal, a preprint, keeps that Botai “went through a period of husbandry in the early processes of horse domestication” ([Outram et al. 2021](outram2021), p. 4).',
        sources: ['gaunitz2018', 'outram2021'],
      },
      {
        text: 'Hunted. “we suggest that archaeological materials from Botai are most effectively explained through the regularized mass harvesting of wild Przewalski’s’ horses—meaning that the origins of horse domestication may lie elsewhere” ([Taylor & Barrón-Ortiz 2021](taylorBarronOrtiz2021), p. 1).',
        sources: ['taylorBarronOrtiz2021'],
      },
      {
        text: 'Between. Milk on the pots “is supported by residue analysis of fatty acids absorbed into pottery shards (n = 5), but this is not corroborated by the palaeo-proteomic analysis of human dental calculus (n = 2)”, and the bit wear “has since been challenged” ([Librado et al. 2024](librado2024), p. 819); yet the Botai horses show “shortened generation times” (p. 822), so Botai peoples “may have exercised husbandry practices” (p. 822).',
        sources: ['librado2024'],
      },
    ],
  },
];
