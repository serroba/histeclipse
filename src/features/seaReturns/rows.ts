/**
 * The rows of Back to the water's figure (#1753): each return to the sea a branch of its own off
 * the land animals, coarse, in the order the story's finds have them go back. When each went back
 * is its oldest find here, which a paper may put later than the return itself, and the row says
 * so. Where a row's place or contents are argued, it says so, and the figure dashes it.
 *
 * Pure.
 */

import type { Claim, SeaRow } from './finds';

export type RowId = SeaRow | 'land-animals';

export interface Row {
  readonly id: RowId;
  readonly name: string;
  readonly parent?: RowId;
  /** Whether its place or its contents are argued: its bracket is dashed. */
  readonly argued?: true;
  /** When it went back, Ma: its oldest find in the story. */
  readonly returnedMa?: number;
  /** What the papers say of it. */
  readonly about: Claim;
}

export const ROWS: readonly Row[] = [
  {
    id: 'land-animals',
    name: 'Four-limbed animals on land',
    about: {
      text: '“More than 30 lineages of tetrapods (amphibians, reptiles, birds, and mammals) independently invaded marine ecosystems during the Phanerozoic” ([Kelley & Pyenson 2015](kelleyPyenson2015), p. aaa3716-1), “Starting around the Permian–Triassic boundary” ([Farina et al. 2023](farina2023), p. 1). The figure shows the returns the story has finds for.',
      sources: ['kelleyPyenson2015', 'farina2023'],
    },
  },
  {
    id: 'ichthyosaurs',
    name: 'Ichthyosaurs and their early kin',
    parent: 'land-animals',
    returnedMa: 249.9,
    about: {
      text: 'Back by about 250 Ma, the Flowerdalen bones; when and how fast they arose is argued, below. Their origin is obscure: “the oldest known fossil representatives exhibiting derived morphologies without obvious terrestrial antecedents. Prominent examples include penguins (11) and ichthyosaurs (12)” ([Kelley & Pyenson 2015](kelleyPyenson2015), p. aaa3716-1).',
      sources: ['kelleyPyenson2015'],
    },
  },
  {
    id: 'hupehsuchians',
    name: 'Hupehsuchians',
    parent: 'land-animals',
    returnedMa: 248.2,
    about: {
      text: 'Back by about 248 Ma: hupehsuchians are “endemic to the Lower Triassic of Hubei Province, China (ca. 248 million years ago)” ([Chen et al. 2014](chen2014), p. 1), Hupehsuchus “the basal ichthyosauromorph” ([Fang et al. 2023](fang2023), p. 1).',
      sources: ['chen2014', 'fang2023'],
    },
  },
  {
    id: 'sauropterygians',
    name: 'Sauropterygians: nothosaurs and plesiosaurs',
    parent: 'land-animals',
    returnedMa: 248.2,
    about: {
      text: 'Back by about 248 Ma, the earliest nothosaur, “a basal nothosaur” ([Li & Liu 2020](liLiu2020), p. 1); Atopodentatus is “an aberrant sauropterygian” ([Li et al. 2016](liChun2016), p. 1). Plesiosaurs, later, “are known for their very long neck and hydrofoil-like flippers” ([Fleischle et al. 2018](fleischle2018), p. 1).',
      sources: ['liLiu2020', 'liChun2016', 'fleischle2018'],
    },
  },
  {
    id: 'dinocephalosaurs',
    name: 'Dinocephalosaurus’s line',
    parent: 'land-animals',
    returnedMa: 244.5,
    about: {
      text: 'Back by about 244.5 Ma, a long-necked archosauromorph, its own return: live birth in it “pushes back evidence of reproductive biology in the clade by roughly 50 million years” ([Liu et al. 2017](liu2017), p. 1).',
      sources: ['liu2017'],
    },
  },
  {
    id: 'turtles',
    name: 'Turtles: a stem turtle on the coast, then sea turtles',
    parent: 'land-animals',
    returnedMa: 235.4,
    about: {
      text: 'Odontochelys, about 235 Ma, “perhaps represents an early excursion of turtles into near-shore marine environments” ([Lyson et al. 2016](lyson2016), MS p. 9); the Cretaceous sea turtles came later, and “gigantism in marine turtles was acquired independently, by different lineages over time” ([Castillo-Visa et al. 2022](castilloVisa2022), p. 7). Where turtles began is argued, below.',
      sources: ['lyson2016', 'castilloVisa2022'],
    },
  },
  {
    id: 'sea-crocodiles',
    name: 'Sea crocodiles (metriorhynchids)',
    parent: 'land-animals',
    returnedMa: 150.1,
    about: {
      text: 'Back by about 150 Ma in the story: crocodylomorphs of “the fully pelagic lifestyle of Metriorhynchidae”, while “It is believed that Teleosauroidea performed onshore basking” ([Spindler et al. 2021](spindler2021), PDF p. 33).',
      sources: ['spindler2021'],
    },
  },
  {
    id: 'mosasaurs',
    name: 'Mosasaurs',
    parent: 'land-animals',
    argued: true,
    returnedMa: 92,
    about: {
      text: 'Back by about 92 Ma, Dallasaurus with legs. Argued: perhaps more than one return, as flippers arose “independently within at least two, or possibly three, different lineages of mosasauroids” ([Bell & Polcyn 2005](bellPolcyn2005), p. 189).',
      sources: ['bellPolcyn2005'],
    },
  },
  {
    id: 'hesperornithiforms',
    name: 'Hesperornithiforms, toothed diving birds',
    parent: 'land-animals',
    returnedMa: 84.5,
    about: {
      text: 'The first birds to go back, in the “Late Cretaceous (Cenomanian-Maastrichtian)”: “the first known avian lineage to secondarily lose flight in exchange for the evolution of a highly derived foot-propelled diving lifestyle” ([Bell & Chiappe 2020](bellChiappe2020), p. 1). The story’s find is about 84.5 Ma.',
      sources: ['bellChiappe2020'],
    },
  },
  {
    id: 'penguins',
    name: 'Penguins',
    parent: 'land-animals',
    returnedMa: 57.5,
    about: {
      text: 'Back by the late Paleocene. The story’s find, about 57.5 Ma, is not the oldest: Waimanu’s two species “are the oldest and phylogenetically most basal Sphenisciformes reported so far” ([Mayr et al. 2017](mayr2017), p. 2).',
      sources: ['mayr2017'],
    },
  },
  {
    id: 'whales',
    name: 'Whales, and Indohyus, their kin',
    parent: 'land-animals',
    returnedMa: 50,
    about: {
      text: 'Back by about 50 Ma, the pakicetids: “pakicetids inherited the aquatic lifestyle from their raoellid ancestors”, as Indohyus “was aquatic and thus … cetaceans originated from aquatic ancestors” ([Thewissen et al. 2009](thewissen2009), pp. 278, 276).',
      sources: ['thewissen2009'],
    },
  },
  {
    id: 'sea-cows',
    name: 'Sea cows',
    parent: 'land-animals',
    returnedMa: 48,
    about: {
      text: 'Back by about 48 Ma, Pezosiren. With whales they share “pelvic decoupling from the vertebral column and subsequent reduction of the pelvis and hindlimbs” ([Kelley & Pyenson 2015](kelleyPyenson2015), p. aaa3716-1); “Protosiren marks the advent of a locomotor regime based on axial-driven swimming” ([Pérez-Ramos et al. 2026](perezRamos2026), p. 27).',
      sources: ['kelleyPyenson2015', 'perezRamos2026'],
    },
  },
  {
    id: 'pinnipeds',
    name: 'Seals, sea lions and walruses',
    parent: 'land-animals',
    returnedMa: 23.4,
    about: {
      text: 'The story’s oldest find, Puijila, about 23.4 Ma, lived by a lake; earlier, “oldest incontestable pinniped fossils appear in the earliest Chattian” ([Paterson et al. 2020](paterson2020), p. 6). One origin or two: “Cladistic analyses of large morphological datasets have unilaterally supported pinniped monophyly” (p. 3).',
      sources: ['paterson2020'],
    },
  },
  {
    id: 'desmostylians',
    name: 'Desmostylians',
    parent: 'land-animals',
    argued: true,
    returnedMa: 12.7,
    about: {
      text: 'Known “from the Lower Oligocene to the Upper Miocene marine strata of the northern Pacific Rim” ([Hayashi et al. 2013](hayashi2013), p. 1); the story’s find is about 12.7 Ma. Argued: “The phylogenetic position of Desmotylia [sic] is uncertain” ([Pérez-Ramos et al. 2026](perezRamos2026), p. 2).',
      sources: ['hayashi2013', 'perezRamos2026'],
    },
  },
  {
    id: 'aquatic-sloth',
    name: 'The aquatic sloth',
    parent: 'land-animals',
    returnedMa: 7,
    about: {
      text: 'Back by about 7 Ma, Thalassocnus, by degrees: its bone grew heavier “from the earliest to the latest of its species, suggesting a progressive adoption of aquatic habits” ([Amson et al. 2018](amson2018), p. 2).',
      sources: ['amson2018'],
    },
  },
];

/** A row's name, as the tree and the cards name it. */
export function rowName(row: RowId): string {
  return ROWS.find((each) => each.id === row)?.name ?? row;
}
