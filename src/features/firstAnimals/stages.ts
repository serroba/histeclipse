/**
 * First animals' key (#1757): a find's body plan, each stage as the papers read here define it.
 * The stages are about body plan, not about moving: Dickinsonia, quilted, moved. The globe's
 * marks, the figure's dots and its key take a stage's colour; a cnidarian polyp fixed to the
 * floor is a fixed form, its place among today's cnidarians shown by its branch on the tree, not
 * its colour. The Weng'an embryo-like fossils are outside the key: whether they are animals at
 * all is the dispute.
 *
 * Pure.
 */

import type { BodyStage, Claim } from './finds';

export interface Stage {
  readonly id: BodyStage;
  readonly name: string;
  /** What it is, as the papers say. */
  readonly defined: Claim;
}

export const STAGES: readonly Stage[] = [
  {
    id: 'fixed',
    name: 'Fronds and other fixed forms',
    defined: {
      text: 'Fixed to the floor, most of them fronds of repeated branches: the Avalon assemblage “is dominated by the Rangeomorpha …, a clade … of modular organisms built from repetitively branched (‘fractal’) units” ([Erwin et al. 2011](erwin2011), p. 1093); “The earliest assemblages still consist almost entirely of fronds and fractal forms” ([Budd & Jensen 2017](buddJensen2017), p. 453); “the large, upright, sessile fronds that dominated the Avalon assemblage” ([Evans et al. 2022](evans2022), p. 2). The sessile polyps beside them are here too, Haootia and Auroralumina.',
      sources: ['erwin2011', 'buddJensen2017', 'evans2022'],
    },
  },
  {
    id: 'quilted',
    name: 'Quilted or segmented, with no clear head',
    defined: {
      text: 'Flat bodies of repeated units: dickinsoniids are “flattened Ediacaran organisms with segmented metameric bodies and a median line along the body axes, separating the ‘segments’” ([Bobrovskiy et al. 2018](bobrovskiy2018), MS pp. 2–3), “superficially segmented animals … associated with distinct feeding traces” ([Erwin et al. 2011](erwin2011), p. 1093). A body plan, not a way of life: Dickinsonia and Kimberella were among “The first identifiable motile, heterotrophic organisms” ([Wood et al. 2019](wood2019), MS p. 6). “No clear head” is argued: some read “supposed cephalization” in them ([Bobrovskiy et al. 2018](bobrovskiy2018), MS p. 2).',
      sources: ['bobrovskiy2018', 'erwin2011', 'wood2019'],
    },
  },
  {
    id: 'moved',
    name: 'Bilaterians that moved',
    defined: {
      text: 'Two-sided animals that crept, walked or burrowed: “Definitive evidence for the presence of bilaterian animals in the Ediacaran comes from surficial trace fossils” ([Erwin et al. 2011](erwin2011), p. 1093); “complex and large burrows are almost certain indicators of the presence of complex anatomy including a coelom or other hydrostatic body cavity and a concentration of sensory organs” ([Budd & Jensen 2017](buddJensen2017), p. 447), though the “c. 565 Ma Mistaken Point” traces “may have been produced by non-bilaterians” (p. 447).',
      sources: ['erwin2011', 'buddJensen2017'],
    },
  },
  {
    id: 'skeletons',
    name: 'Shells and skeletons',
    defined: {
      text: 'Hard parts: “The oldest skeletal macrofossil, Cloudina, which also shows the first possible evidence for predatory borings, is known globally from ~550 Ma” ([Wood et al. 2019](wood2019), MS p. 6), and “the first appearance of an array of plates, spines, shells, and other skeletal elements of bilaterian affinity begins during the early Cambrian Fortunian Stage” ([Erwin et al. 2011](erwin2011), p. 1091), more than once, “showing independent acquisition of skeletons in diverse taxonomic groups” ([Wood et al. 2019](wood2019), MS p. 15). Some here are organic, not mineral; their cards say so.',
      sources: ['wood2019', 'erwin2011'],
    },
  },
  {
    id: 'today',
    name: 'Animals of today’s groups',
    defined: {
      text: 'Members of today’s groups, with eyes and limbs: “The Early to Middle Cambrian then hosts a variety of lagerstätten that document crown group representatives of disparate skeletal and non-biomineralising animal phyla” ([Wood et al. 2019](wood2019), MS p. 7); “many phylum-level crown groups were not present, appearing first in the Cambrian” ([Erwin et al. 2011](erwin2011), p. 1094). Their eyes in their own papers’ words: Anomalocaris’s “ommatidial lenses arranged with the hexagonal packing typical of euarthropod compound eyes” ([Paterson et al. 2020](patersonEdgecombe2020), p. 1), Kerygmachela’s “primitive compound eyes” ([Park et al. 2018](park2018), p. 3).',
      sources: ['wood2019', 'erwin2011', 'patersonEdgecombe2020', 'park2018'],
    },
  },
  {
    id: 'argued',
    name: 'Argued, outside the key',
    defined: {
      text: 'Whether they are animals at all is argued: the Weng’an embryo-like fossils, read by their paper as “total-group metazoans” in some cases, and by others as “giant bacteria”, protists or “multicellular algae” ([Yin et al. 2022](yin2022), pp. 1–2).',
      sources: ['yin2022'],
    },
  },
];

/** A stage's name, as the key names it. */
export function stageName(stage: BodyStage): string {
  return STAGES.find((each) => each.id === stage)?.name ?? stage;
}
