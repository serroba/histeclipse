/**
 * The reef builders' key (#1770): the builder group a reef's main builders belong to, each as the
 * syntheses read here define it. The globe's marks, the figure's dots and its key take a group's
 * colour, and each group is a row of the figure. A mixed reef takes its main builder's colour, its
 * card naming the others. The sponges' row is a grade of builders, not one lineage; the last row
 * holds the rudists, whose reefs are argued, and the others, the bryozoans and the calcareous
 * algae among them.
 *
 * Pure.
 */

import type { Builder, Claim } from './finds';

export interface BuilderGroup {
  readonly id: Builder;
  readonly name: string;
  /** What it is, as the papers say. */
  readonly defined: Claim;
}

export const BUILDERS: readonly BuilderGroup[] = [
  {
    id: 'microbes',
    name: 'Microbes',
    defined: {
      text: 'Stromatolites, thrombolites and calcimicrobes, built by microbes: “In theory, we would expect microbial reefs to be especially sensitive to OA, because microbes precipitate calcium carbonate in direct contact with seawater without enzymatic control … and thus have no potential to buffer against chemical insult. However, microbial precipitation should rapidly rebound as soon as seawater saturation levels are sufficient for calcium carbonate precipitation” ([Kiessling & Simpson 2011](kiesslingSimpson2011), pp. 57–58). The Famennian’s were “calcimicrobial reefs” ([Joachimski et al. 2009](joachimski2009), p. 599), and the Early and Late Devonian’s “seem to have been dominated by microbial (cyanobacterial) communities” (p. 606).',
      sources: ['kiesslingSimpson2011', 'joachimski2009'],
    },
  },
  {
    id: 'sponges',
    name: 'Sponges',
    defined: {
      text: 'Archaeocyaths, stromatoporoids and others: the reef counts take in “hypercalcified sponges (archaeocyaths, stromatoporoids, chaetetids and pharetronids)” ([Kiessling 2008](kiessling2008), p. 8), or “Calcarea, coralline demosponges and stromatoporoids” ([Kiessling & Simpson 2011](kiesslingSimpson2011), Table 1 note, p. 59). A grade of builders, not one lineage: there is a “recognition that hypercalcified sponges are polyphyletic (e.g. Vacelet 1985)” ([Kershaw & Sendino 2020](kershawSendino2020), p. 13). Whether the stromatoporoids were sponges is argued; see the notes.',
      sources: ['kiessling2008', 'kiesslingSimpson2011', 'kershawSendino2020'],
    },
  },
  {
    id: 'palaeozoic-corals',
    name: 'Palaeozoic corals',
    defined: {
      text: 'The rugose and tabulate corals, among the “stony corals (tabulate, rugose or scleractinian corals)” ([Kiessling 2008](kiessling2008), p. 8). “Corals of the Rugosa have a calcitic skeletal mineralogy and serial insertion of septa at four specific sites during their ontogeny. The Scleractinia have an aragonitic mineralogy and cyclic insertion of septa within sextants”; “The Rugosa originated in the mid Ordovician and became extinct by the end of the Permian” ([Ezaki 1997](ezaki1997), p. 1). “There is not a single reported occurrence of a rugose coral in situ either above the Permian–Triassic boundary or at the boundary itself” ([Fedorowski 1997](fedorowski1997), p. 453).',
      sources: ['kiessling2008', 'ezaki1997', 'fedorowski1997'],
    },
  },
  {
    id: 'scleractinians',
    name: 'Scleractinian corals',
    defined: {
      text: 'The stony corals of today, aragonitic, their septa inserted in cycles ([Ezaki 1997](ezaki1997), p. 1). “The Scleractinia suddenly appear in the fossil record about 240 Ma” ([Stolarski et al. 2011](stolarski2011), p. 1), and “Like their extant relatives, at least some Triassic Scleractinia hosted dinoflagellate symbionts” (p. 5). With coralline red algae they are “the major reef builders” now ([Kiessling & Simpson 2011](kiesslingSimpson2011), p. 56). Where they came from is argued; see the notes.',
      sources: ['ezaki1997', 'stolarski2011', 'kiesslingSimpson2011'],
    },
  },
  {
    id: 'others',
    name: 'Rudists and others: reef-builders as argued',
    defined: {
      text: 'The rudists, “bivalves with coral-like growth forms” ([Kiessling & Simpson 2011](kiesslingSimpson2011), p. 63), “important “reef” builders” in much of the Cretaceous, the quotation marks Kiessling’s ([Kiessling 2008](kiessling2008), p. 10); whether they built reefs at all is argued (see the notes). With them, the others: the bryozoans of the Ordovician’s “newly emerging consortium of sheet-like bryozoans, stromatoporoid sponges, and tabulate corals” ([Kröger, Desrochers & Ernst 2017](kroger2017), MS p. 1), the calcareous algae, and the early Eocene’s “larger foraminifers building reefs” ([Kiessling & Simpson 2011](kiesslingSimpson2011), p. 60).',
      sources: ['kiesslingSimpson2011', 'kiessling2008', 'kroger2017'],
    },
  },
];

/** A group's name, as the key names it. */
export function builderName(builder: Builder): string {
  return BUILDERS.find((each) => each.id === builder)?.name ?? builder;
}
