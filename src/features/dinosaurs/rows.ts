/**
 * The rows of the dinosaurs' figure (#1767): the dinosaur tree, coarse, from the bird line's first
 * kin to the impact. The classic split, Saurischia and Ornithischia, is drawn solid; the
 * Ornithoscelida proposal, the theropods with the ornithischians, is drawn as a dashed second
 * parent, from a row that exists only as that parent. Dashed where argued: the silesaurids, kin
 * or the first ornithischians; the early dinosaurs whose places are argued; and the herrerasaurids,
 * in four placements, their alternatives in the notes. The end, the impact's finds, stands outside
 * the tree. A row's first appearance is in its notes where a paper read gives one.
 *
 * Pure.
 */

import type { Claim, DinosaurRow } from './finds';

export type RowId = DinosaurRow | 'saurischians' | 'birds' | 'ornithoscelida';

export interface Row {
  readonly id: RowId;
  readonly name: string;
  readonly parent?: RowId;
  /** The alternative tree's parent: a dashed bracket joins it there too. */
  readonly altParent?: RowId;
  /** Whether its place is argued: its bracket is dashed. */
  readonly argued?: true;
  /** It exists only as the alternative tree's branch. */
  readonly alternative?: true;
  /** Outside the tree: the impact's finds. */
  readonly outside?: true;
  /** What the papers say of it: what it is, when it first appears, and what is argued. */
  readonly about: Claim;
}

export const ROWS: readonly Row[] = [
  {
    id: 'bird-line',
    name: 'The bird line’s archosaurs',
    about: {
      text: 'The archosaurs on the birds’ side of the split from the crocodiles’, whose earliest known group, the aphanosaurs, “is resolved as the earliest diverging group on the avian stem lineage” ([Nesbitt et al. 2017](nesbitt2017), p. 486), “the sister taxon of Ornithodira (pterosaurs and birds)” (p. 484).',
      sources: ['nesbitt2017'],
    },
  },
  {
    id: 'dinosauromorphs',
    name: 'Dinosauromorphs: dinosaurs and their nearest kin',
    parent: 'bird-line',
    about: {
      text: '“the larger clade including Dinosauria and its outgroups, Lagerpetidae and Silesauridae” ([Benton, Forth & Langer 2014](benton2014), Box 1, p. R88), standing “high on their tip-toes (digitigrade posture)” (p. R89). First in the rocks as footprints, “non-dinosaurian dinosauromorph tridactyl footprints from the late Olenekian and Anisian of Poland” ([Bernardi et al. 2018](bernardi2018), p. 2).',
      sources: ['benton2014', 'bernardi2018'],
    },
  },
  {
    id: 'silesaurids',
    name: 'Silesaurids: kin, or the first ornithischians?',
    parent: 'dinosauromorphs',
    argued: true,
    about: {
      text: '“the immediate sister group to Dinosauria”, “slender herbivores or omnivores, 1–3 meters in length … known from the Anisian to Norian of South America, North America, Africa, and Europe” ([Benton, Forth & Langer 2014](benton2014), p. R89); “the placement of silesaurids, especially Silesaurus, is well supported outside Dinosauria” ([Nesbitt 2011](nesbitt2011), p. 243). Or inside it, at the base of the ornithischians: “silesaurids appeared as paraphyletic within Ornithischia” ([Müller & Garcia 2020](mullerGarcia2020), §3). Dashed under the dinosauromorphs, as kin, as most trees read here place them; see the silesaurids, in the notes.',
      sources: ['benton2014', 'nesbitt2011', 'mullerGarcia2020'],
    },
  },
  {
    id: 'dinosaurs',
    name: 'Dinosaurs',
    parent: 'dinosauromorphs',
    about: {
      text: '“Dinosauria is currently defined as the least inclusive clade that includes Passer domesticus and Triceratops horridus”; one proposal adds the sauropod, “the least inclusive clade that includes Passer domesticus, Triceratops horridus and Diplodocus carnegii” ([Baron, Norman & Barrett 2017](baron2017), MS p. 5). When they began: “even if Nyasasaurus is not a dinosaur, Asilisaurus is definitely a silesaurid, and Silesauridae is the immediate sister-group to Dinosauria, so minimally extending the origin of dinosaurs to the mid Anisian, about 245 Ma”; and “Until 2010, the oldest undisputed members of Dinosauria were from the late Carnian of the lower Ischigualasto Formation of Argentina, whose age is radiometrically constrained between 231.4 ± 0.3 … and 225.9 ± 0.9 Ma” ([Bernardi et al. 2018](bernardi2018), p. 2).',
      sources: ['baron2017', 'bernardi2018'],
    },
  },
  {
    id: 'early-dinosaurs',
    name: 'Early dinosaurs, placed as argued',
    parent: 'dinosaurs',
    argued: true,
    about: {
      text: 'Nyasasaurus, Eoraptor, Eodromaeus and Pisanosaurus: each has been placed in more than one branch, or outside the dinosaurs, and each card gives its placements. Why: “Homoplasy was rampant in early dinosaurian evolution, and the earliest members of the major subgroups were very similar in body size and morphology, which makes unravelling their relationships remarkably difficult” ([Langer et al. 2017](langer2017), p. E1).',
      sources: ['langer2017'],
    },
  },
  {
    id: 'saurischians',
    name: 'Saurischians, lizard-hipped',
    parent: 'dinosaurs',
    about: {
      text: '“one of two major clades of dinosaurs, including the primarily carnivorous theropods and herbivorous, long-necked sauropodomorphs” ([Benton, Forth & Langer 2014](benton2014), Box 1, p. R88): “Since 1887 theropods and sauropodomorphs, which retain a classically ‘reptile-like’ pelvic anatomy, have been regarded as forming a natural group (Saurischia), distinct from the Ornithischia, which was characterised by ‘bird-hipped’ pelvic anatomy” ([Baron, Norman & Barrett 2017](baron2017), MS p. 1). The classic split, drawn solid; Ornithoscelida takes the theropods from it.',
      sources: ['benton2014', 'baron2017'],
    },
  },
  {
    id: 'herrerasaurids',
    name: 'Herrerasaurids, in four placements',
    parent: 'saurischians',
    argued: true,
    about: {
      text: '“The least inclusive clade that includes Herrerasaurus ischigualastensis and Staurikosaurus pricei” ([Baron, Norman & Barrett 2017](baron2017), MS p. 12, Table 1), only of the Carnian: “there is no unequivocal herrerasaurid from post-Carnian rocks” ([Pacheco et al. 2019](pacheco2019), pp. 17–18). Dashed under the saurischians; see the herrerasaurids, in the notes, for their four placements.',
      sources: ['baron2017', 'pacheco2019'],
    },
  },
  {
    id: 'sauropodomorphs',
    name: 'Sauropodomorphs: the long necks',
    parent: 'saurischians',
    about: {
      text: 'From Buriolestes, “the most basal Sauropodomorpha”, in “the Carnian (237–228 mya) Santa Maria Formation” ([Cabreira et al. 2016](cabreira2016), p. 3090), to the giants, whose first step came early: “the first pulse towards gigantism in dinosaurs occurred over 30 Myr before the appearance of the first eusauropods” ([Apaldetti et al. 2018](apaldetti2018), p. 1227).',
      sources: ['cabreira2016', 'apaldetti2018'],
    },
  },
  {
    id: 'theropods',
    name: 'Theropods, non-avian',
    parent: 'saurischians',
    altParent: 'ornithoscelida',
    about: {
      text: 'When the first lived is argued: Eodromaeus, “Some 230 million years ago … (mid Carnian)” ([Martinez et al. 2011](martinez2011), p. 206), but “all uncontroversial theropods are known from post-Carnian beds” ([Pacheco et al. 2019](pacheco2019), p. 17). In the north, one paper has “The earliest dinosaur from northern Pangaea (Tawa, western North America) has recently been dated to the mid Norian (~214 Ma)” ([Martinez et al. 2011](martinez2011), p. 210); from footprints, another concludes “that dinosaurs were present in northern Pangaea at least from the late Carnian” ([Bernardi et al. 2018](bernardi2018), p. 8). Solid under the saurischians, dashed under Ornithoscelida.',
      sources: ['martinez2011', 'pacheco2019', 'bernardi2018'],
    },
  },
  {
    id: 'birds',
    name: 'Birds: told by Feathered animals and Flight',
    parent: 'theropods',
    about: {
      text: 'The birds are theropods, and Passer domesticus anchors the dinosaurs’ definition ([Baron, Norman & Barrett 2017](baron2017), MS p. 5). Their story, how feathers evolved, from the first filaments to early birds, is the Feathered animals story’s, and their flight is Flight’s; this row holds no find.',
      sources: ['baron2017'],
    },
  },
  {
    id: 'ornithoscelida',
    name: 'Ornithoscelida, proposed in 2017',
    parent: 'dinosaurs',
    argued: true,
    alternative: true,
    about: {
      text: '“Our study recovers, for the first time, a sister-group relationship between Ornithischia and Theropoda (Ornithoscelida), with Sauropodomorpha + Herrerasauridae forming its monophyletic outgroup” ([Baron, Norman & Barrett 2017](baron2017), MS p. 1): “The new clade Ornithoscelida is well supported, with Bremer support of 4” (MS p. 3). A row only as the alternative tree’s branch: its dashed bracket joins the theropods and the ornithischians. See Ornithoscelida, in the notes.',
      sources: ['baron2017'],
    },
  },
  {
    id: 'ornithischians',
    name: 'Ornithischians, bird-hipped',
    parent: 'dinosaurs',
    altParent: 'ornithoscelida',
    about: {
      text: 'When the first lived is argued: Pisanosaurus, as an ornithischian, “the only late Carnian–Early Norian ornithischian known”; without it, “the oldest unambiguous record of the clade dates back to Lower Jurassic Laquintasaura and Lesothosaurus, which may be dated as Hettangian” ([Agnolín & Rozadilla 2018](agnolinRozadilla2018), p. 23). Or earlier, through the silesaurids: “So far, there are no unequivocal records of ornithischians from Triassic beds”, but if the silesaurids are ornithischians, “the lineage that encompasses the Jurassic ornithischians evolved from ‘silesaurids’ during the Middle to early Late Triassic” ([Müller & Garcia 2020](mullerGarcia2020), Abstract). Solid under the dinosaurs, dashed under Ornithoscelida.',
      sources: ['agnolinRozadilla2018', 'mullerGarcia2020'],
    },
  },
  {
    id: 'the-end',
    name: 'The end: the impact',
    outside: true,
    about: {
      text: 'Outside the tree: the impact’s day at Tanis, told from fish, “The Cretaceous–Palaeogene mass extinction around 66 million years ago” ([During et al. 2022](during2022), p. 91), and a surge deposit that describes no dinosaur ([DePalma et al. 2019](depalma2019)).',
      sources: ['during2022', 'depalma2019'],
    },
  },
];

/** A row's name, as the tree and the cards name it. */
export function rowName(row: RowId): string {
  return ROWS.find((each) => each.id === row)?.name ?? row;
}
