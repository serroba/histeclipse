/**
 * What the horses story says beside its finds (#1772): what the finds show, the story's plain
 * points, each with its backing; and what could not be read. The disputes, both ways, are
 * `disputes.ts`'s.
 *
 * Pure.
 */

import type { Claim } from './finds';

/** What the finds show: the story's plain points, each with its backing. */
export const SHOWN: readonly Claim[] = [
  {
    text: 'A bush, not a ladder. In the late 1800s horse evolution was drawn as a straight line from a small “dawn horse” to Equus; by the early 1900s paleontologists saw a bush ([MacFadden 2005](macfadden2005), p. 1728; [Cirilli et al. 2022](cirilli2022), p. 2): “some three dozen extinct genera and a few hundred extinct species”, most of them on side branches, and one genus alive today ([MacFadden 2005](macfadden2005), p. 1729). The first horses “classically have been compared in size to a small dog (~10 to 20 kg)” (p. 1730).',
    sources: ['macfadden2005', 'cirilli2022'],
  },
  {
    text: 'Three-toed horses did well for a long time. The hipparionines lived from about 17 to 1 million years ago, from North America to Europe, Africa and China; they were “more taxonomically diverse in the late Miocene than the emerging monodactyl Equini lineage”, and “many Old World hipparionins were as large or larger than modern and fossil members of Equus” ([Janis & Bernor 2019](janisBernor2019), pp. 1, 2, 5, 15).',
    sources: ['janisBernor2019'],
  },
  {
    text: 'The bigger change was the springy foot. The step from a padded foot to a “spring foot” standing on its tips mattered most ([Janis & Bernor 2019](janisBernor2019), p. 1). One toe came later, in one line only, from Pliohippus “in the middle Miocene around 15 Ma” (p. 15), and its loss “may not necessarily be adaptive per se” (p. 15).',
    sources: ['janisBernor2019'],
  },
  {
    text: 'Teeth grew taller after the grass came, and grit may be why. Grasslands had spread in North America by about 22 million years ago ([Damuth & Janis 2011](damuthJanis2011), p. 752), but really tall horse teeth are “not known until the late middle Miocene, around 14 Ma” (p. 753), and the scratches on them point to dust and grit as much as to grass ([Semprebon, Rivals & Janis 2019](semprebon2019), p. 1).',
    sources: ['damuthJanis2011', 'semprebon2019'],
  },
  {
    text: 'Horses vanished from the Americas, then came back with people. Equids “likely originated in the Old World”, but most of their early history was in North America ([Janis & Bernor 2019](janisBernor2019), p. 2). They died out there at the end of the Ice Age, their DNA lingering in frozen Alaskan and Yukon soils thousands of years after the last bones ([Haile et al. 2009](haile2009), p. 22352; [Murchie et al. 2021](murchie2021), p. 10); whether hunters or a warmer, shrubbier land ended them is argued ([Sandom et al. 2014](sandom2014), p. 1; [Murchie et al. 2021](murchie2021), p. 10). People brought them back in the 16th century ([MacFadden 2005](macfadden2005), p. 1729), and they were among Indigenous peoples of the Plains and Rockies by the first half of the 17th century ([Taylor et al. 2023](taylor2023), p. 1318).',
    sources: [
      'janisBernor2019',
      'haile2009',
      'murchie2021',
      'sandom2014',
      'macfadden2005',
      'taylor2023',
    ],
  },
  {
    text: 'The first tamed horses are not our horses’ ancestors. The horses of Botai, about 5,500 years ago, gave rise to Przewalski’s horses; whether they were herded or hunted wild, the papers disagree ([Gaunitz et al. 2018](gaunitz2018), HAL PDF p. 3; [Taylor & Barrón-Ortiz 2021](taylorBarronOrtiz2021), p. 1). Today’s domestic horses come from another lineage, on the lower Volga–Don, which spread from about 2000 BCE ([Librado et al. 2021](librado2021), p. 634).',
    sources: ['gaunitz2018', 'taylorBarronOrtiz2021', 'librado2021'],
  },
];

/** What could not be read, so is not used: named, never quoted. */
export const UNREAD: Claim = {
  text: 'Not read in full, so not used, or named only: the PETM shrinking study ([Secord et al. 2012](doi:10.1126/science.1213859)), [D’Ambrosia et al.](dambrosia2017) standing in; Froehlich’s revision of the first horses ([Froehlich 2002](doi:10.1046/j.1096-3642.2002.00005.x)), known only as later papers report it; the early horses’ limbs ([Wood et al. 2011](doi:10.1007/s10914-010-9145-7)), so their toe stages are inferred; the Messel and Geiseltal stomach contents (Franzen 1985; [Wilde & Hellmund 2010](doi:10.1007/s12549-010-0028-y)), so what the Messel horses ate is left out; any paper on Mesohippus’s White River fossils, so it has no card; the forefoot across horse history ([MacLaren 2021](doi:10.1098/rspb.2020.2465)); Strömberg 2006 on grasslands and crowns, given only as [Damuth & Janis](damuthJanis2011) give it; tooth wear over 55 million years ([Mihlbachler et al. 2011](doi:10.1126/science.1196166)); the rise and fall of horse diversity ([Cantalapiedra et al. 2017](doi:10.1126/science.aag1772)); the authors’ own review of toe loss ([McHorse, Biewener & Pierce 2019](doi:10.1093/icb/icz050)); the first descriptions of the Ashfall horses (Voorhies 1994; Tucker et al. 2014), reported by [Janis & Bernor](janisBernor2019) and by [McHorse et al.](mchorse2017); the Höwenegg monograph (Bernor et al. 1997), reported by [Janis & Bernor](janisBernor2019); the first study of the Laetoli horse prints ([Renders 1984](doi:10.1038/308179a0)); the Montopoli Equus’s description (Bernor, Cirilli, Wang & Rook 2018), later papers standing in; the Thistle Creek genome ([Orlando et al. 2013](doi:10.1038/nature12323)), given only as [Cirilli et al.](cirilli2022) report it; the Hagerman beds’ dating (Ruez 2009), given only through [Bernor et al.](bernor2019); the Wally’s Beach hunting paper ([Waters et al. 2015](doi:10.1073/pnas.1420650112)), so Wally’s Beach has no card; the first Botai evidence ([Outram et al. 2009](doi:10.1126/science.1168594)); and the shrinking of Alaska’s last horses ([Guthrie 2003](doi:10.1038/nature02098)).',
  sources: ['janisBernor2019', 'damuthJanis2011'],
};
