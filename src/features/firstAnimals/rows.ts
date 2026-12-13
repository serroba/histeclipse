/**
 * The rows of First animals' figure (#1757): the early animal tree, coarse. At its base, comb
 * jellies and sponges side by side, both dashed, since which came first is argued; then the stem
 * eumetazoans, argued, where the fronds and Dickinsonia are placed; the cnidarians; the
 * bilaterians and their three branches; and a row outside the tree for finds placed on no branch.
 * The molecular clocks' dates are given in words in each row's notes: they reach far past the
 * figure's axis.
 *
 * Pure.
 */

import type { AnimalRow, Claim } from './finds';

export type RowId = AnimalRow | 'animals' | 'ctenophores';

export interface Row {
  readonly id: RowId;
  readonly name: string;
  readonly parent?: RowId;
  /** Whether its place or its contents are argued: its bracket is dashed. */
  readonly argued?: true;
  /** Whether it stands outside the tree: no root bracket joins it. */
  readonly outside?: true;
  /** What the papers say of it. */
  readonly about: Claim;
}

/** The clocks' word on a row: dos Reis et al.'s composite 95% interval, in words. */
const CLOCK = '([dos Reis et al. 2015](dosReis2015), Table 1)';

export const ROWS: readonly Row[] = [
  {
    id: 'animals',
    name: 'Animals',
    about: {
      text: `The clocks put the last common ancestor of today’s animals between 833.5 and 649.8 million years ago ${CLOCK}, “fully within the Cryogenian” (Discussion); the rocks show “no convincing crown-group animals in the fossil record until the first trace fossils appear at around 565 Ma or so” ([Budd & Jensen 2017](buddJensen2017), p. 458).`,
      sources: ['dosReis2015', 'buddJensen2017'],
    },
  },
  {
    id: 'ctenophores',
    name: 'Comb jellies',
    parent: 'animals',
    argued: true,
    about: {
      text: 'The first branch, by one reading: “Conserved syntenic characters unite sponges with bilaterians, cnidarians, and placozoans in a monophyletic clade to the exclusion of ctenophores, placing ctenophores as the sister group to all other animals” ([Schultz et al. 2023](schultz2023), p. 110). The soft fossils are hard to read: Eoandromeda may be on their stem, “total-group ctenophores” ([Budd & Jensen 2017](buddJensen2017), p. 459). The story has no find here.',
      sources: ['schultz2023', 'buddJensen2017'],
    },
  },
  {
    id: 'sponges',
    name: 'Sponges',
    parent: 'animals',
    argued: true,
    about: {
      text: 'The first branch, by the other: “We provide novel evidence supporting sponges, and not comb jellies, as the sister group to all other animals” ([Redmond & McLysaght 2021](redmond2021), p. 2). Their fossils come late, “verified Precambrian sponge fossils are extremely rare” ([Schultz et al. 2023](schultz2023), p. 110); the clocks give crown demosponges “nearly 700 Ma. These could represent artifacts” ([Erwin et al. 2011](erwin2011), p. 1093). Their Cryogenian biomarkers are argued, below.',
      sources: ['redmond2021', 'schultz2023', 'erwin2011'],
    },
  },
  {
    id: 'stem-eumetazoans',
    name: 'Stem eumetazoans, below jellyfish and bilaterians',
    parent: 'animals',
    argued: true,
    about: {
      text: `Argued: where the fronds are placed, “resolving Charnia as a stem-eumetazoan” ([Dunn et al. 2021](dunn2021), p. 1), and Dickinsonia allowed, “the Eumetazoa plus Placozoa total group” ([Hoekzema et al. 2017](hoekzema2017), MS p. 2); others put the fronds lower, “very basal or stem-group metazoans” ([Budd & Jensen 2017](buddJensen2017), p. 459). The clocks give the eumetazoans 746.2–625.9 million years ago ${CLOCK}.`,
      sources: ['dunn2021', 'hoekzema2017', 'buddJensen2017', 'dosReis2015'],
    },
  },
  {
    id: 'cnidarians',
    name: 'Cnidarians: jellyfish, corals and anemones',
    parent: 'animals',
    about: {
      text: `Their oldest fossils argued, the group not: by the clocks, crown cnidarians arose 641.8 to 531.5 million years ago, the rocks’ minimum 529 million ${CLOCK}. Haootia “at c. 560 Ma, complete with putative muscle … perhaps too poorly preserved for a definitive judgement” ([Budd & Jensen 2017](buddJensen2017), p. 452); Auroralumina “the oldest crown-group cnidarian” ([Dunn et al. 2022](dunn2022), p. 1).`,
      sources: ['dosReis2015', 'buddJensen2017', 'dunn2022'],
    },
  },
  {
    id: 'bilaterians',
    name: 'Bilaterians, two-sided animals',
    parent: 'animals',
    about: {
      text: `By the clocks, 688.3 to 595.7 million years ago ${CLOCK}; in the rocks, “The earliest reasonable fossil evidence for total-group bilaterians comes from undisputed complex trace fossils that are younger than about 560 Ma” ([Budd & Jensen 2017](buddJensen2017), p. 446). Finds placed here are bilaterians of no surer branch: Kimberella, Spriggina and the makers of trails.`,
      sources: ['dosReis2015', 'buddJensen2017'],
    },
  },
  {
    id: 'ecdysozoans',
    name: 'Moulting animals: arthropods and priapulid worms',
    parent: 'bilaterians',
    about: {
      text: `By the clocks, 628.9 to 566.5 million years ago, the rocks’ minimum 528.82, the arthropods’ 514 ${CLOCK}; “only in Cambrian Stage 3 do biomineralized ecdysozoans and deuterostomes appear” ([Erwin et al. 2011](erwin2011), p. 1091).`,
      sources: ['dosReis2015', 'erwin2011'],
    },
  },
  {
    id: 'spiralians',
    name: 'Molluscs, annelid worms and their kin',
    parent: 'bilaterians',
    about: {
      text: `By the clocks, annelids and molluscs parted 595.1 to 552.2 million years ago, the rocks’ minimum 534 ${CLOCK}; “The earliest SSF are largely of lophotrochozoan affinities” ([Erwin et al. 2011](erwin2011), p. 1091).`,
      sources: ['dosReis2015', 'erwin2011'],
    },
  },
  {
    id: 'deuterostomes',
    name: 'Chordates, echinoderms and their kin',
    parent: 'bilaterians',
    about: {
      text: `By the clocks, 662.3 to 587.2 million years ago, the rocks’ minimum 515.5, the chordates’ 514 ${CLOCK}; “only in Cambrian Stage 3 do biomineralized ecdysozoans and deuterostomes appear” ([Erwin et al. 2011](erwin2011), p. 1091).`,
      sources: ['dosReis2015', 'erwin2011'],
    },
  },
  {
    id: 'outside',
    name: 'Placed on no branch',
    outside: true,
    about: {
      text: 'Finds whose papers place them on no branch, or whether they are animals at all is the dispute: the Weng’an embryo-like fossils ([Yin et al. 2022](yin2022), p. 2), the Shibantan’s fronds and tubes, “currently available evidence does not constrain its phylogenetic affinity” ([Chen et al. 2014](chenZhou2014), p. 5), and Cloudina, “of possible Cnidarian affinity” ([Penny et al. 2014](penny2014), p. 1504). Of the Ediacaran biota at large, “Emerging consensus is that these fossils represent multiple independent clades” ([Erwin et al. 2011](erwin2011), p. 1093).',
      sources: ['yin2022', 'chenZhou2014', 'penny2014', 'erwin2011'],
    },
  },
];

/** A row's name, as the tree and the cards name it. */
export function rowName(row: RowId): string {
  return ROWS.find((each) => each.id === row)?.name ?? row;
}
