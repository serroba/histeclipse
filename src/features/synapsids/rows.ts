/**
 * The rows of the road to mammals' figure (#1759): the synapsid tree, coarse, from the amniotes'
 * split to the crown mammals' two lines, eighteen rows. Dashed where argued: the varanopids,
 * synapsids or reptiles; the therapsids, since which was the first is argued; the crown mammals,
 * since how old they are is; and the therians, for Juramaia's age, in the notes, not a find. A
 * row's first appearance is in its notes where a paper read gives one; where none does, the row
 * is left undated.
 *
 * Pure.
 */

import type { Claim, SynapsidRow } from './finds';

export type RowId = SynapsidRow | 'amniotes' | 'synapsids';

export interface Row {
  readonly id: RowId;
  readonly name: string;
  readonly parent?: RowId;
  /** Whether its place or its age is argued: its bracket is dashed. */
  readonly argued?: true;
  /** What the papers say of it: when it first appears, and what is argued. */
  readonly about: Claim;
}

export const ROWS: readonly Row[] = [
  {
    id: 'amniotes',
    name: 'Amniotes',
    about: {
      text: 'The egg-layers of the land: “They originated around 318 million years ago (early late Carboniferous)” ([Ford & Benson 2020](ford2020), AM p. 2), and soon split, “After an early bifurcation into Reptilia and Synapsida (including mammals) 315 Ma” ([Reisz & Fröbisch 2014](reiszFrobisch2014), p. 1).',
      sources: ['ford2020', 'reiszFrobisch2014'],
    },
  },
  {
    id: 'synapsids',
    name: 'Synapsids, the mammal line',
    parent: 'amniotes',
    about: {
      text: 'From about 315 million years ago ([Reisz & Fröbisch 2014](reiszFrobisch2014), p. 1); what belongs is argued, one analysis finding “relatively weak support for some traditionally wellestablished clades, such as Synapsida” ([Ford & Benson 2020](ford2020), AM p. 5).',
      sources: ['reiszFrobisch2014', 'ford2020'],
    },
  },
  {
    id: 'caseasaurs',
    name: 'Caseasaurs: caseids and kin',
    parent: 'synapsids',
    about: {
      text: 'Eocasea is the oldest, Upper Pennsylvanian; the rest of the caseids came later, “largely restricted to the later part of the Early Permian of North America and the Middle Permian of Western Europe and Northern Russia (276–264 Ma), while most of the other clades of early synapsids first appear within the Pennsylvanian (more than 300 Ma)” ([Reisz & Fröbisch 2014](reiszFrobisch2014), p. 2).',
      sources: ['reiszFrobisch2014'],
    },
  },
  {
    id: 'varanopids',
    name: 'Varanopids: synapsids or reptiles?',
    parent: 'synapsids',
    argued: true,
    about: {
      text: '“They originated in the Middle Pennsylvanian (late Carboniferous), survived to the end of the Guadalupian (middle Permian)” ([Benoit et al. 2021](benoit2021Varanopid), p. 389). Reptiles, by one analysis: “we find good support for varanopids as reptiles, with Bremer support of 5 and Bayesian posterior probabilities of 0.99 (Mkv) and 0.95 (FBD) for the inclusive clade Varanopidae + Neoreptilia” ([Ford & Benson 2020](ford2020), AM p. 5). Synapsids, by others: their nerve canal “closely matches that of the Therapsida, which could support the traditional position of varanopids among the Synapsida” ([Benoit et al. 2021](benoit2021Varanopid), p. 389), “Although this does not disprove a close relationship between varanopids and diapsids” (p. 392); “we therefore prefer to consider them as synapsids” ([Maho, Bevitt & Reisz 2023](maho2023), p. 16). Dashed under the synapsids, as most place them.',
      sources: ['benoit2021Varanopid', 'ford2020', 'maho2023'],
    },
  },
  {
    id: 'ophiacodontids',
    name: 'Ophiacodontids',
    parent: 'synapsids',
    about: {
      text: 'Pennsylvanian, as most early synapsid groups, “more than 300 Ma” ([Reisz & Fröbisch 2014](reiszFrobisch2014), p. 2); Archaeothyris is among “the earliest pelycosaurs whose taxonomic position can be established” ([Reisz 1971](reisz1971), p. 76).',
      sources: ['reiszFrobisch2014', 'reisz1971'],
    },
  },
  {
    id: 'edaphosaurids',
    name: 'Edaphosaurids, sail-backed plant-eaters',
    parent: 'synapsids',
    about: {
      text: 'Pennsylvanian, “more than 300 Ma” ([Reisz & Fröbisch 2014](reiszFrobisch2014), p. 2): “The Moscovian-age Melanedaphodon is the oldest known edaphosaurid synapsid” ([Mann et al. 2023](mann2023), p. 8).',
      sources: ['reiszFrobisch2014', 'mann2023'],
    },
  },
  {
    id: 'sphenacodontians',
    name: 'Sphenacodontids and kin, Dimetrodon’s group',
    parent: 'synapsids',
    about: {
      text: 'Pennsylvanian, “more than 300 Ma” ([Reisz & Fröbisch 2014](reiszFrobisch2014), p. 2), and the therapsids’ nearest kin, “eventually giving rise to therapsids, the clade that includes mammals” ([Brink & Reisz 2014](brinkReisz2014), p. 2).',
      sources: ['reiszFrobisch2014', 'brinkReisz2014'],
    },
  },
  {
    id: 'therapsids',
    name: 'Therapsids',
    parent: 'sphenacodontians',
    argued: true,
    about: {
      text: 'When they began is argued, on one skull, Tetraceratops: “the basal-most and oldest therapsid” ([Amson & Laurin 2011](amsonLaurin2011), p. 301), or not, so that “no definite therapsid older than the middle Permian has so far been identified” ([Spindler 2020](spindler2020), p. 9). Without it, “the ‘mammal-like’ Therapsida and their sister taxon, the pelycosaur-grade Sphenacodontidae, would be separated by one of the longest ghost lineages in the tetrapod fossil record” (p. 1).',
      sources: ['amsonLaurin2011', 'spindler2020'],
    },
  },
  {
    id: 'biarmosuchians',
    name: 'Biarmosuchians',
    parent: 'therapsids',
    about: {
      text: 'No paper read gives their first appearance, or settles whether they form one group, so the row is undated; this story’s biarmosuchian, RC 55, is from rocks of “~256 Ma” ([Duhamel et al. 2021](duhamel2021), p. 3).',
      sources: ['duhamel2021'],
    },
  },
  {
    id: 'dinocephalians',
    name: 'Dinocephalians',
    parent: 'therapsids',
    about: {
      text: '“Dinocephalians were a diverse and abundant group of mostly large-bodied therapsids that are restricted to the middle Permian (265–260 Ma)” ([Benoit et al. 2021](benoit2021Anteosaurus), p. 29), their sixteen genera in the Karoo ending with the middle Permian’s extinction, the clade “which went extinct with its 16 genera present in the pre-extinction Moordenaars Member” ([Day et al. 2015](day2015), Results).',
      sources: ['benoit2021Anteosaurus', 'day2015'],
    },
  },
  {
    id: 'anomodonts',
    name: 'Anomodonts: dicynodonts and Lystrosaurus',
    parent: 'therapsids',
    about: {
      text: 'No paper read gives their first appearance, so the row is undated. They “were diverse and abundant in the Late Permian, went through a bottleneck at the PTME and recovered in the Triassic” ([Ruta et al. 2013](ruta2013), p. 1).',
      sources: ['ruta2013'],
    },
  },
  {
    id: 'gorgonopsians',
    name: 'Gorgonopsians, sabre-toothed predators',
    parent: 'therapsids',
    about: {
      text: 'Middle Permian, with “the South African middle Permian gorgonopsian Eriphostoma” ([Kammerer & Masyutin 2018](kammererMasyutin2018), pp. 1, 5); the Russian Nochnitsa is the earliest-diverging, but “It is unlikely that this is actually indicative of an earlier age for the Kotelnich locality than middle Permian gorgonopsian-bearing strata in South Africa” (p. 26).',
      sources: ['kammererMasyutin2018'],
    },
  },
  {
    id: 'therocephalians',
    name: 'Therocephalians',
    parent: 'therapsids',
    about: {
      text: '“therocephalian eutheriodonts originated at relatively large sizes during the Middle Permian (estimated maximum skull length, ~40 centimeters)” ([Huttenlocker 2014](huttenlocker2014), p. 2), and they “passed through the PTME at low diversity and expanded in the Triassic” ([Ruta et al. 2013](ruta2013), p. 1).',
      sources: ['huttenlocker2014', 'ruta2013'],
    },
  },
  {
    id: 'cynodonts',
    name: 'Cynodonts',
    parent: 'therapsids',
    about: {
      text: '“Among the earliest recorded genera are Charassognathus and Procynosuchus, both from the Wuchiapingian Tropidostoma Assemblage Zone of the Karoo Basin in South Africa” ([Ruta et al. 2013](ruta2013), pp. 1–2); “Basal taxa and epicynodonts are paraphyletic relative to eucynodonts, and the latter are divided into cynognathians and probainognathians, with tritylodonts and mammals forming sister groups” (p. 1).',
      sources: ['ruta2013'],
    },
  },
  {
    id: 'mammaliaforms',
    name: 'Mammaliaforms',
    parent: 'cynodonts',
    about: {
      text: 'Late Triassic on: Morganucodon is “(Late Triassic–Early Jurassic)” ([Luo 2011](luo2011), p. 359), and mammals and mammaliaforms “have a long history of 220 million years” (p. 356).',
      sources: ['luo2011'],
    },
  },
  {
    id: 'crown-mammals',
    name: 'Crown mammals',
    parent: 'mammaliaforms',
    argued: true,
    about: {
      text: 'How old is argued: “Their common ancestor is at least 170 million years old” ([Luo 2011](luo2011), p. 363), older “if Late Triassic haramiyidans such as Haramiyavia and Thomasia fall within the crown-clade” ([King & Beck 2020](kingBeck2020), p. 2). Tip dating puts those two outside, “in a strongly supported clade with tritylodontids (posterior probability (PP) = 0.91)” (p. 3), though with another dataset “allotherian monophyly remained the preferred hypothesis, found in 73% of the posterior sample” (p. 4).',
      sources: ['luo2011', 'kingBeck2020'],
    },
  },
  {
    id: 'monotremes',
    name: 'The monotremes’ line',
    parent: 'crown-mammals',
    about: {
      text: 'Back to the Middle Jurassic, with “Asfaltomylos and Henosferus (which appear to be early relatives of monotremes) from the Middle Jurassic of Patagonia” ([King & Beck 2020](kingBeck2020), p. 2).',
      sources: ['kingBeck2020'],
    },
  },
  {
    id: 'therians',
    name: 'The therians’ line: marsupials and placentals',
    parent: 'crown-mammals',
    argued: true,
    about: {
      text: 'Its oldest claimed member, Juramaia, is “from the Middle–Late Jurassic (164–159 Ma) Linglongta Biota” ([King & Beck 2020](kingBeck2020), p. 2), but its form points to the Early Cretaceous, so the row is dashed: see the disputes. Juramaia is not a find here, as its describing paper could not be read.',
      sources: ['kingBeck2020'],
    },
  },
];

/** A row's name, as the tree and the cards name it. */
export function rowName(row: RowId): string {
  return ROWS.find((each) => each.id === row)?.name ?? row;
}
