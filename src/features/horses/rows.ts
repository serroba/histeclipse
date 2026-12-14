/**
 * The rows of the horses' figure (#1772): the horse family as a bush, coarse, from the early
 * horse-like perissodactyls of the PETM to today. Its base row is dashed, as argued: where the
 * horses begin among the odd-toed hoofed mammals is disputed. The Eocene equids are dashed, a grade
 * and argued, with a dashed second bracket to the base, as [Tissier & Smith](tissierSmith2026) place Sifrhippus and
 * Arenahippus; the merychippines are dashed, a grade; and the stilt-legged horse is dashed, beside
 * Equus as its describers place it, with a dashed second bracket into Equus as [Barrón-Ortiz et al.](barronOrtiz2019)
 * place it. The rows that end before today, the palaeotheres, the anchitheriines, the
 * hipparionines, Hippidion and the stilt-legged horse, are the bush's side branches; the ladder
 * drew none of them.
 *
 * Pure.
 */

import type { Claim, HorseRow } from './finds';

export type RowId = HorseRow | 'equids' | 'equines' | 'hippidion';

export interface Row {
  readonly id: RowId;
  readonly name: string;
  readonly parent?: RowId;
  /** The alternative placement's parent: a dashed bracket joins it there too. */
  readonly altParent?: RowId;
  /** Whether its place is argued: its bracket is dashed. */
  readonly argued?: true;
  /** What the papers say of it: what it is, when it lived, and what is argued. */
  readonly about: Claim;
}

export const ROWS: readonly Row[] = [
  {
    id: 'perissodactyls',
    name: 'Early horse-like perissodactyls',
    argued: true,
    about: {
      text: 'The odd-toed hoofed mammals, which “first appear during the Paleocene–Eocene Thermal Maximum (PETM; 56 Ma)” ([Tissier & Smith 2026](tissierSmith2026), p. 1). Where the horses begin among them is argued: “many species that were named as ‘Hyracotherium’ in the past (or sometimes ‘Eohippus’, the ‘dawn-horse’) and considered as ‘horses’, are not actually closely related to horses (Hippomorpha), including Hyracotherium itself, but can be considered as basal perissodactyls” (p. 1). Hyracotherium leporinum is drawn here, its placements on its card; the base is dashed.',
      sources: ['tissierSmith2026'],
    },
  },
  {
    id: 'palaeotheres',
    name: 'Palaeotheres: the horses’ European cousins',
    parent: 'perissodactyls',
    about: {
      text: '“their sister taxon, Palaeotheriidae, was entirely European” ([Janis & Bernor 2019](janisBernor2019), p. 2); “Palaeotheriidae are endemic to Europe (except some very rare exceptions)” ([Tissier & Smith 2026](tissierSmith2026), p. 6), and “may be paraphyletic” (p. 4). The Messel horses are drawn here, as [Smith et al. 2024](smith2024Messel) and [Remy et al. 2019](remy2019) place them; [Franzen et al.](franzen2015) call the mare an equoid.',
      sources: ['janisBernor2019', 'tissierSmith2026'],
    },
  },
  {
    id: 'equids',
    name: 'The horse family, Equidae',
    parent: 'perissodactyls',
    about: {
      text: '“The Equidae consists of three subfamilies: a basal (Eocene) Hyracotheriinae, the late Eocene to latest Miocene Anchitheriinae, and the early Miocene to Recent Equinae. The first two subfamilies are paraphyletic” ([Janis & Bernor 2019](janisBernor2019), p. 2). “Equids likely originated in the Old World …; but equid Paleogene evolutionary history was largely confined to North America” (p. 2). Of “some three dozen extinct genera and a few hundred extinct species”, one genus lives ([MacFadden 2005](macfadden2005), p. 1729).',
      sources: ['janisBernor2019', 'macfadden2005'],
    },
  },
  {
    id: 'hyracotheres',
    name: 'Eocene equids: the hyracotheres',
    parent: 'equids',
    altParent: 'perissodactyls',
    argued: true,
    about: {
      text: '“Recent work reveals that Eocene ‘hyracothere’ horses, previously known as ‘eohippus’ or Hyracotherium, include an early diversification of a half-dozen genera that existed between 55 and 52 Ma in North America and Europe” ([MacFadden 2005](macfadden2005), p. 1729), with “low crowned teeth (i.e., are brachydont)” ([Semprebon, Rivals & Janis 2019](semprebon2019), p. 5). A grade, dashed; to [Tissier & Smith](tissierSmith2026), Sifrhippus and Arenahippus are stem perissodactyls, the dashed second bracket to the base ([Tissier & Smith 2026](tissierSmith2026), p. 4). Epihippus, of the middle Eocene, is drawn here too.',
      sources: ['macfadden2005', 'semprebon2019', 'tissierSmith2026'],
    },
  },
  {
    id: 'basal-anchitheres',
    name: 'Mesohippus and Miohippus',
    parent: 'equids',
    about: {
      text: 'The basal anchitheres, “Mesohippus, Miohippus” in [Damuth & Janis’s](damuthJanis2011) key ([Damuth & Janis 2011](damuthJanis2011), p. 752, Fig. 2); “Miohippus (not shown) is crownward of Mesohippus and basal to the Anchitheriini” ([Janis & Bernor 2019](janisBernor2019), p. 3). Three toes: “Mesohippus where the digits are reduced to three” ([Solounias et al. 2018](solounias2018), p. 2). Mesohippus has no card: no paper on its White River fossils was read.',
      sources: ['damuthJanis2011', 'janisBernor2019', 'solounias2018'],
    },
  },
  {
    id: 'anchitheriines',
    name: 'Anchitheriines: big three-toed browsers',
    parent: 'basal-anchitheres',
    about: {
      text: '“anchitheriines (large-bodied, specialized browsers)” crossed to the Old World in the early Miocene ([Janis & Bernor 2019](janisBernor2019), p. 2). “This parallel radiation of anchitheriines alongside of the equines persisted until around 12 Ma, when climatic changes in North America resulted in the decline of many browsing taxa” ([Damuth & Janis 2011](damuthJanis2011), p. 753): a decline from about 12 Ma in North America, their last date there open; in Eurasia Anchitherium died out about 11 Ma ([Calderón et al. 2026](calderon2026), pp. 1–2). “these equids are a different branch from the lineage leading to the modern horse, and thus never played an important role in classic stories of horse evolution” ([Damuth & Janis 2011](damuthJanis2011), p. 753).',
      sources: ['janisBernor2019', 'damuthJanis2011', 'calderon2026'],
    },
  },
  {
    id: 'stem-equines',
    name: 'Parahippus and kin',
    parent: 'basal-anchitheres',
    about: {
      text: 'The stem equine anchitheres, “Archaeohippus, Desmatippus, Parahippus” in [Damuth & Janis’s](damuthJanis2011) key ([Damuth & Janis 2011](damuthJanis2011), p. 752, Fig. 2): “A slight increase in crown height (i.e., mesodonty) is observed in the early Miocene in some parahippine-grade taxa” ([Semprebon, Rivals & Janis 2019](semprebon2019), p. 5).',
      sources: ['damuthJanis2011', 'semprebon2019'],
    },
  },
  {
    id: 'equines',
    name: 'Equines: the high-crowned horses',
    parent: 'stem-equines',
    about: {
      text: '“The subfamily Equinae is diagnosed by a number of dental characters, including hypsodont cheek teeth with cementum, and a characteristic feature is the ‘spring foot’ (although, as later discussed, this had its origin in derived anchitheriines)” ([Janis & Bernor 2019](janisBernor2019), p. 2). “The first occurrence of both the Hipparionini and the Equini is late Hemingfordian, ca. 17.5 to 17.0 Ma” ([Hulbert & MacFadden 1991](hulbertMacFadden1991), p. 2).',
      sources: ['janisBernor2019', 'hulbertMacFadden1991'],
    },
  },
  {
    id: 'merychippines',
    name: '“Merychippus” and kin, a grade',
    parent: 'equines',
    argued: true,
    about: {
      text: 'One of the hypotheses “The resultant cladogram supports”: “Merychippus as traditionally used is a paraphyletic assemblage … Merychippus sensu stricto is a hipparionine” ([Hulbert & MacFadden 1991](hulbertMacFadden1991), p. 2). Of “‘Merychippus’ sensu stricto”, “none persist past the middle Miocene” ([Janis & Bernor 2019](janisBernor2019), p. 4). Dashed: a grade, not one branch.',
      sources: ['hulbertMacFadden1991', 'janisBernor2019'],
    },
  },
  {
    id: 'hipparionines',
    name: 'Hipparionines: three toes to the end',
    parent: 'equines',
    about: {
      text: '“Hipparionini was by far the richest tribe for most of the Neogene … but hipparionins remained persistently tridactyl over their duration (17–1 Ma)” ([Janis & Bernor 2019](janisBernor2019), p. 1); “Tridactyl equines became extinct in North America at ca. 2 Ma, and at <1 Ma in southern Asia and Africa” (p. 15). [Janis & Bernor](janisBernor2019) count the protohippines with them (p. 5).',
      sources: ['janisBernor2019'],
    },
  },
  {
    id: 'equins',
    name: 'Equins: Pliohippus, Dinohippus and kin',
    parent: 'equines',
    about: {
      text: '“Full monodactyly (complete loss of medial and lateral digits) was first apparent in the early late Miocene (Clarendonian) in derived species of Pliohippus”; “Dinohippus (paraphyletic with respect to Equus)” ([Janis & Bernor 2019](janisBernor2019), p. 4). “Only a few of the Miocene taxa survived into the Pliocene: out of the Equini, Dinohippus, Astrohippus, Onohippidium and Hippidion” (p. 5); no last date is quoted.',
      sources: ['janisBernor2019'],
    },
  },
  {
    id: 'hippidion',
    name: 'Hippidion, South America’s horse',
    parent: 'equins',
    about: {
      text: '“Hippidion is shown by mitochondrial DNA to be the likely sister taxon to Equus” ([Janis & Bernor 2019](janisBernor2019), p. 4), “the latter taxon surviving until the end of the Pleistocene in South America” (p. 5). When it first appears has no date in the papers read; [Janis & Bernor](janisBernor2019) count it among the Miocene taxa that survived into the Pliocene (p. 5). No find here.',
      sources: ['janisBernor2019'],
    },
  },
  {
    id: 'haringtonhippus',
    name: 'Haringtonhippus, the stilt-legged horse',
    parent: 'equins',
    altParent: 'equus',
    argued: true,
    about: {
      text: 'Its own genus, “the sister genus to Equus” ([Heintzman et al. 2017](heintzman2017), p. 8), drawn beside Equus; or, as [Barrón-Ortiz et al.](barronOrtiz2019) find, “a synonym of Equus” ([Barrón-Ortiz et al. 2019](barronOrtiz2019), p. 10), the dashed bracket into Equus. Its last records are radiocarbon ages, about 13,100 radiocarbon years at Gypsum Cave ([Heintzman et al.](heintzman2017), p. 8), not calendar years.',
      sources: ['heintzman2017', 'barronOrtiz2019'],
    },
  },
  {
    id: 'equus',
    name: 'Equus',
    parent: 'equins',
    about: {
      text: '“The genus Equus is first known from the earliest Pliocene” ([Janis & Bernor 2019](janisBernor2019), p. 5); from a genome, [Orlando et al. 2013](doi:10.1038/nature12323) placed its last common ancestor at about 4.5–4.0 Ma in North America, as [Cirilli et al.](cirilli2022) report it ([Cirilli et al. 2022](cirilli2022), p. 45). “Equus was first known in the Old World in Eurasia at 2.6 Ma … The genus first appeared in Africa at around 2.3 Ma” ([Janis & Bernor 2019](janisBernor2019), p. 5). “Equus became extinct in the New World ~10,000 years ago” ([MacFadden 2005](macfadden2005), p. 1729), and came back with people.',
      sources: ['janisBernor2019', 'cirilli2022', 'macfadden2005'],
    },
  },
  {
    id: 'przewalski',
    name: 'Botai and Przewalski’s horses',
    parent: 'equus',
    about: {
      text: '“PH form a highly-drifted, monophyletic group, unambiguously nested within Botai/Borly4 horses. All remaining domesticates cluster within a second, highly-supported monophyletic group (DOM2)” ([Gaunitz et al. 2018](gaunitz2018), HAL PDF p. 4). A side branch: “modern domesticated breeds do not descend from the earliest domestic horse lineage associated with archaeological evidence of bridling, milking and corralling at Botai” ([Librado et al. 2021](librado2021), p. 634).',
      sources: ['gaunitz2018', 'librado2021'],
    },
  },
  {
    id: 'domestic',
    name: 'DOM2: today’s domestic horses',
    parent: 'equus',
    about: {
      text: 'The lineage of today’s domestic horses, “a sister population to the C-PONT horses” of the steppe ([Librado et al. 2021](librado2021), p. 635), which “expanded rapidly across Eurasia from about 2000 bc” (p. 634).',
      sources: ['librado2021'],
    },
  },
];

/** A row's name, as the bush and the cards name it. */
export function rowName(row: RowId): string {
  return ROWS.find((each) => each.id === row)?.name ?? row;
}
