/**
 * The dinosaurs' key (#1767): a find's lineage, each as the papers read here define it. The early
 * dinosaurs and their close kin, whose places are argued; the sauropodomorphs; the ornithischians;
 * the non-avian theropods; the birds, a hand-over to the stories that tell them; and the end, the
 * impact's finds, which describe no dinosaur. Definitions that hold under either tree: the groups
 * keep their contents, only the brackets above them change. The globe's marks, the figure's dots
 * and its key take a lineage's colour; a dashed outline marks a find whose place, or claim, is
 * argued.
 *
 * Pure.
 */

import type { Claim, DinosaurFind, Lineage, Standing } from './finds';

export interface LineageEntry {
  readonly id: Lineage;
  readonly name: string;
  /** What it is, as the papers say. */
  readonly defined: Claim;
}

export const LINEAGES: readonly LineageEntry[] = [
  {
    id: 'early',
    name: 'Early dinosaurs and close kin',
    defined: {
      text: 'The dinosaurs’ kin, Dinosauromorpha, “the larger clade including Dinosauria and its outgroups, Lagerpetidae and Silesauridae” ([Benton, Forth & Langer 2014](benton2014), Box 1, p. R88), with the bird line’s earliest, the aphanosaurs; and the early dinosaurs whose places are argued, the herrerasaurids, Eoraptor, Eodromaeus, Pisanosaurus and Nyasasaurus, each card telling its placements. The earliest dinosaurs are hard to place: “Homoplasy was rampant in early dinosaurian evolution, and the earliest members of the major subgroups were very similar in body size and morphology, which makes unravelling their relationships remarkably difficult” ([Langer et al. 2017](langer2017), p. E1).',
      sources: ['benton2014', 'langer2017'],
    },
  },
  {
    id: 'sauropodomorphs',
    name: 'Sauropodomorphs',
    defined: {
      text: '“The most inclusive clade that contains Diplodocus carnegii but not Triceratops horridus, Passer domesticus or Herrerasaurus ischigualastensis” ([Baron, Norman & Barrett 2017](baron2017), MS p. 12, Table 1): the long-necked plant-eaters and their kin, from Buriolestes and Saturnalia, which began as meat-eaters, to the titanosaurs.',
      sources: ['baron2017'],
    },
  },
  {
    id: 'ornithischians',
    name: 'Ornithischians',
    defined: {
      text: '“The most inclusive clade that contains Triceratops horridus but not Passer domesticus or Diplodocus carnegii” ([Baron, Norman & Barrett 2017](baron2017), MS p. 12, Table 1); in plain words, “one of two major clades of dinosaurs, including bipedal herbivores (ornithopods), and quadrupeds with horns (ceratopsians) or armour (stegosaurs, ankylosaurs)” ([Benton, Forth & Langer 2014](benton2014), Box 1, p. R88).',
      sources: ['baron2017', 'benton2014'],
    },
  },
  {
    id: 'theropods',
    name: 'Theropods, non-avian',
    defined: {
      text: 'The theropods, “all taxa more closely related to Passer domesticus than to either Diplodocus carnegii or Triceratops horridus” ([Baron, Norman & Barrett 2017](baron2017), MS p. 5), less the birds: Coelophysis, Dilophosaurus, Spinosaurus, Tyrannosaurus and Carnotaurus here. The feathered theropods are the Feathered animals story’s.',
      sources: ['baron2017'],
    },
  },
  {
    id: 'birds',
    name: 'Birds: a hand-over',
    defined: {
      text: 'The birds are theropods: the house sparrow, Passer domesticus, anchors every definition of Dinosauria, “the least inclusive clade that includes Passer domesticus and Triceratops horridus” ([Baron, Norman & Barrett 2017](baron2017), MS p. 5). Their story, how feathers evolved, from the first filaments to early birds, is the Feathered animals story’s, and their flight is Flight’s; no find here is a bird.',
      sources: ['baron2017'],
    },
  },
  {
    id: 'end',
    name: 'The end: no dinosaur described',
    defined: {
      text: 'The impact’s finds at Tanis are fish, ammonites and plants: the first Tanis paper describes no dinosaur ([DePalma et al. 2019](depalma2019)), and the spring is told from fish bones ([During et al. 2022](during2022), p. 91). Outside the lineages.',
      sources: ['depalma2019', 'during2022'],
    },
  },
];

/** A lineage's name, as the key names it. */
export function lineageName(lineage: Lineage): string {
  return LINEAGES.find((each) => each.id === lineage)?.name ?? lineage;
}

/** What a dashed outline says, by what is argued. */
export const STANDINGS: Readonly<Record<Standing, string>> = {
  placement: 'its place on the tree is argued',
  claim: 'what it is claimed to show is argued',
};

/**
 * Its lineage as the card gives it, flagged where its place or claim is argued, or where it is a
 * trace whose maker is inferred: "Early dinosaurs and close kin; its place on the tree is argued".
 */
export function lineageLine(find: DinosaurFind): string {
  return [
    lineageName(find.lineage),
    ...(find.standing === undefined ? [] : [STANDINGS[find.standing]]),
    ...(find.traces === true ? ['traces: their maker is inferred, not known'] : []),
  ].join('; ');
}
