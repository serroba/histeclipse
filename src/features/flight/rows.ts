/**
 * The rows of Flight, four times' figure (#1763): the four origins of powered flight, each a row
 * with a tick at its first age in the rocks, beside the gliders and the dead end that never flew
 * under their own power, and the argued Rhyniognatha, all dashed. Coarse, as the other stories'
 * trees: the insects apart from the four-limbed animals, since their flight is unrelated; the
 * lagerpetids, the pterosaurs' nearest kin, beside them on the pterosaurs' stem. A row's first age
 * is a paper's where one gives it in millions of years, else the middle of its stage on the ICS
 * chart, said so; a row whose age is no single stage is left undated.
 *
 * Pure.
 */

import type { Claim, FlightRow } from './finds';

export type RowId =
  | FlightRow
  | 'animals'
  | 'arthropods'
  | 'four-limbed'
  | 'weigeltisaurids'
  | 'kuehneosaurs'
  | 'sharovipteryx'
  | 'pterosauromorphs'
  | 'haramiyidan-gliders';

/**
 * What a row is: a group holding others, one of the four that flew, a glider that never did, the
 * dead end, the fliers' nearest kin, or argued.
 */
type RowKind = 'group' | 'flier' | 'glider' | 'dead-end' | 'kin' | 'argued';

export interface Row {
  readonly id: RowId;
  readonly name: string;
  readonly parent?: RowId;
  readonly kind: RowKind;
  /** Its first age in the rocks, Ma: its tick on the figure. */
  readonly firstMa?: number;
  /** What the papers say of it: when it first appears, and what is argued. */
  readonly about: Claim;
}

export const ROWS: readonly Row[] = [
  {
    id: 'animals',
    name: 'Animals',
    kind: 'group',
    about: {
      text: '“Powered flapping flight has evolved independently four times in birds, bats, pterosaurs, and pterygote insects. The paleobiological context and biomechanical features of transitional forms are controversial in each case” ([Dudley et al. 2007](dudley2007), p. 190). The insects’ flight is unrelated to the others’, so the figure draws them apart.',
      sources: ['dudley2007'],
    },
  },
  {
    id: 'arthropods',
    name: 'Arthropods',
    parent: 'animals',
    kind: 'group',
    about: {
      text: '“Although pterygote insects are likely monophyletic …, the morphological origins of wings remain obscure” ([Dudley et al. 2007](dudley2007), p. 191); their nearest wingless kin, “the apterygote insect orders Zygentoma and Archaeognatha (Thysanura sensu lato), are exclusively terrestrial” (p. 191).',
      sources: ['dudley2007'],
    },
  },
  {
    id: 'rhyniognatha',
    name: 'Rhyniognatha: argued, not a flier',
    parent: 'arthropods',
    kind: 'argued',
    about: {
      text: 'Its jaws were taken for a winged insect’s; read again, “Instead they make the interpretation as a myriapod more likely, possibly as a centipede” ([Haug & Haug 2017](haugHaug2017), p. 1), and it “cannot be placed within crown-group Insecta” ([Long et al. 2026](long2026), p. 1). Its row is dashed, and has no first flight.',
      sources: ['haugHaug2017', 'long2026'],
    },
  },
  {
    id: 'insects',
    name: 'Winged insects',
    parent: 'arthropods',
    kind: 'flier',
    firstMa: 325,
    about: {
      text: 'First in the rocks about 325 Ma: “fossils of pterygote hexapods (i.e., winged insects) date from approximately 325 Mya” ([Dudley et al. 2007](dudley2007), p. 190). Older by inference: “insect wings are believed to have evolved only once (i.e. are monophyletic) sometime during the Upper Devonian or Lower Carboniferous (370-330 MYA)”, and “there is quite a large gap in the fossil record between apterygote and diverged pterygote lineages” ([Clark-Hachtel & Tomoyasu 2016](clarkHachtelTomoyasu2016), p. 77). Then many: “In the Pennsylvanian (323–299 Ma), following the Hexapod Gap, winged insects are abundant and diverse” ([Schachat et al. 2018](schachat2018), Introduction).',
      sources: ['dudley2007', 'clarkHachtelTomoyasu2016', 'schachat2018'],
    },
  },
  {
    id: 'four-limbed',
    name: 'Four-limbed animals',
    parent: 'animals',
    kind: 'group',
    about: {
      text: 'Their wings are all arms: “The wing structures of bats, birds, and pterosaurs all involve the forelimb, and in bats also attach to the hindlimb” ([Dudley et al. 2007](dudley2007), p. 182). Many more only glided: “gliders with obvious wings or wing-like structures have evolved at least thirty times among terrestrial vertebrates, including mammals, reptiles, and amphibians” (p. 180). The figure shows some of them.',
      sources: ['dudley2007'],
    },
  },
  {
    id: 'weigeltisaurids',
    name: 'Weigeltisaurids: gliders',
    parent: 'four-limbed',
    kind: 'glider',
    firstMa: 255.88,
    about: {
      text: 'Of the “upper Permian (Lopingian)”, with a “patagium supported by elongated bony rods” ([Pritchard et al. 2021](pritchard2021), Abstract), rods that are “dermal bones unrelated to the axial skeleton” (Conclusions): “the oldest-known example of a lineage of gliding tetrapods in the fossil record” (Conclusions). 255.88 Ma here, the middle of the Lopingian, 259.857–251.902 Ma, on the ICS chart; the age of their beds is itself argued in the paper (Materials). Its place: “The clade is recovered as the sister taxon to Drepanosauromorpha outside of Sauria (=Lepidosauria + Archosauria)” (Abstract).',
      sources: ['pritchard2021', 'ics'],
    },
  },
  {
    id: 'kuehneosaurs',
    name: 'Kuehneosaurs: gliders',
    parent: 'four-limbed',
    kind: 'glider',
    firstMa: 219.2,
    about: {
      text: 'Gliders on their ribs: “Dorsal ribs”, of “Lower?–Upper Triassic” age ([Pritchard et al. 2021](pritchard2021), Table 1); “Late Triassic kuehneosaurids Icarosaurus seifkeri and Kuehneosaurus” ([Dudley et al. 2007](dudley2007), p. 189). 219.2 Ma here, the middle of the Late Triassic, 237–201.4 Ma, on the ICS chart.',
      sources: ['pritchard2021', 'dudley2007', 'ics'],
    },
  },
  {
    id: 'sharovipteryx',
    name: 'Sharovipteryx: a glider',
    parent: 'four-limbed',
    kind: 'glider',
    about: {
      text: 'A “Hindlimb-supported uropatagium”, its place “Archosauromorpha?” ([Pritchard et al. 2021](pritchard2021), Table 1): “a patagial membrane held only between the hindlimbs and tail” ([Dudley et al. 2007](dudley2007), p. 182). Its age, “Middle–Upper? Triassic” (Pritchard Table 1), is no single stage, so its row is left undated.',
      sources: ['pritchard2021', 'dudley2007'],
    },
  },
  {
    id: 'pterosauromorphs',
    name: 'Pterosaurs and their nearest kin',
    parent: 'four-limbed',
    kind: 'group',
    about: {
      text: '“A minimum of 33 synapomorphies distributed across the skeleton provide strong support for the Lagerpetidae and Pterosauria clade (= Pterosauromorpha)” ([Ezcurra et al. 2020](ezcurra2020), p. 448). The gap before the first pterosaurs shrinks: earlier trees “implied a long ghost lineage, with a minimum of 28 million years, for Pterosauria. Our results shorten this to about 18 million years, because the oldest lagerpetids come from 237-million-year-old rocks” (p. 449).',
      sources: ['ezcurra2020'],
    },
  },
  {
    id: 'lagerpetids',
    name: 'Lagerpetids: nearest kin, no wings',
    parent: 'pterosauromorphs',
    kind: 'kin',
    firstMa: 237,
    about: {
      text: '“the oldest lagerpetids come from 237-million-year-old rocks, near the Ladinian–Carnian boundary” ([Ezcurra et al. 2020](ezcurra2020), p. 449); they were “cursorial, non-volant dinosaur precursors” (p. 445). Outside the wing colours.',
      sources: ['ezcurra2020'],
    },
  },
  {
    id: 'pterosaurs',
    name: 'Pterosaurs',
    parent: 'pterosauromorphs',
    kind: 'flier',
    firstMa: 219,
    about: {
      text: '“Pterosaurs were the first vertebrates to evolve powered flight”; “The oldest pterosaurs are from the Upper Triassic series (219–201.3 million years ago) of Europe and North America”, and “The oldest recognized pterosaurs already had a highly specialized body plan linked to their ability to fly” ([Ezcurra et al. 2020](ezcurra2020), p. 445). 219 Ma here, the paper’s.',
      sources: ['ezcurra2020'],
    },
  },
  {
    id: 'scansoriopterygids',
    name: 'Yi and Ambopteryx: a dead end',
    parent: 'four-limbed',
    kind: 'dead-end',
    firstMa: 160.05,
    about: {
      text: 'Dinosaurs: “Yi is nested phylogenetically among winged theropods” ([Xu et al. 2015](xu2015), p. 70), though the group’s “phylogenetic position within Pennaraptora is uncertain” ([Dececchi et al. 2020](dececchi2020), p. 1). Yi is from the “Tiaojishan Formation, Callovian–Oxfordian stage” (Xu p. 70), Ambopteryx “from coeval rocks” (Dececchi p. 1). 160.05 Ma here, the middle of the Callovian and the Oxfordian, 165.3–154.8 Ma, on the ICS chart. Gliders, and gone soon after.',
      sources: ['xu2015', 'dececchi2020', 'ics'],
    },
  },
  {
    id: 'birds',
    name: 'Birds',
    parent: 'four-limbed',
    kind: 'flier',
    firstMa: 150,
    about: {
      text: 'Birds made “their first appearance in the latest Jurassic (Archaeopteryx, ca. 150 Ma)” ([Clapham & Karr 2012](claphamKarr2012), p. 10928). 150 Ma here. The Feathered animals story has their tree, among the feathered dinosaurs.',
      sources: ['claphamKarr2012'],
    },
  },
  {
    id: 'haramiyidan-gliders',
    name: 'Gliding haramiyidans: mammals',
    parent: 'four-limbed',
    kind: 'glider',
    firstMa: 161.5,
    about: {
      text: 'Arboroharamiya allinhopsoni, of “164–159 million years, roughly correlative with the Oxfordian” ([Han et al. 2017](han2017), p. 451), its skin stretched “between the forelimb and hind limb” (p. 452): “gliding locomotion was probably common in euharamiyidans” (p. 451), and “It is also clear that gliding locomotion evolved independently in two Jurassic groups as well as in several therian clades” (p. 453). 161.5 Ma here, the middle of that range.',
      sources: ['han2017'],
    },
  },
  {
    id: 'bats',
    name: 'Bats',
    parent: 'four-limbed',
    kind: 'flier',
    firstMa: 56,
    about: {
      text: '“The earliest confirmed records of bats are from early Eocene (Ypresian; 56–47.6 Ma) deposits”; “The oldest known articulated bat skeletons come from mid-shore deposits of the Green River Formation in southwestern Wyoming (± 52.5 mya)” ([Rietbergen et al. 2023](rietbergen2023), p. 2). The oldest of all is a tooth: “The world’s oldest known bat fossil consists of a single, 56 mya lower molar from Portugal” ([Hand et al. 2023](hand2023), p. 1). 56 Ma here. No half-way bats are known: “No paleontological evidence is available for the morphologies of aerodynamically transitional bats, although their arboreal origins seem clear” ([Dudley et al. 2007](dudley2007), p. 190).',
      sources: ['rietbergen2023', 'hand2023', 'dudley2007'],
    },
  },
];

/** A row's name, as the tree and the cards name it. */
export function rowName(row: RowId): string {
  return ROWS.find((each) => each.id === row)?.name ?? row;
}

/** Whether a row is dashed: a glider, the dead end, or argued. */
export function dashed(row: Row): boolean {
  return row.kind === 'glider' || row.kind === 'dead-end' || row.kind === 'argued';
}
