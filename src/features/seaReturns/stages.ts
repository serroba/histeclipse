/**
 * Back to the water's key (#1753): how far back to the sea a find went, each stage as the papers
 * read here define it. It does not count hind limbs, since every sea reptile kept its hind
 * flippers; and "born at sea" is given only where a fully marine animal keeps an embryo or foetus.
 * The globe's marks, the figure's dots and its key take a stage's colour. A stage a card marks as
 * inferred rests on the tree or on the bones' structure, not on limbs.
 *
 * Pure.
 */

import type { Claim, SeaStage } from './finds';

export interface Stage {
  readonly id: SeaStage;
  readonly name: string;
  /** What it is, as the papers say. */
  readonly defined: Claim;
}

export const STAGES: readonly Stage[] = [
  {
    id: 'land',
    name: 'Legs, lived on land',
    defined: {
      text: 'Legs, and a life on land, waders included: Indohyus and the first whales “lived in water. However, these were slow waders or bottom walkers, similar to modern Hippopotamus” ([Bajpai et al. 2009](bajpai2009), p. 677). For living mammals, “No aquatic adaptations” ([Farina et al. 2023](farina2023), pp. 2–3).',
      sources: ['bajpai2009', 'farina2023'],
    },
  },
  {
    id: 'both',
    name: 'Legs, and swam with them',
    defined: {
      text: 'Legs, both ways: in living mammals, “Aquatic adaptation but fully moveable on land”, such as “interdigital webbing” ([Farina et al. 2023](farina2023), pp. 2–3). By one model, mammals going back to the water “must have initially engaged in quadrupedal paddling during their occasional forays into water” ([Paterson 2017](paterson2017), p. 107); a diving bird that swam with its feet is here too.',
      sources: ['farina2023', 'paterson2017'],
    },
  },
  {
    id: 'shore',
    name: 'Flippers or a swimming body, still tied to the shore',
    defined: {
      text: 'At home in the water, but still tied to the land or shore: in living mammals, “lineages with limited locomotion on land but still can be seen onshore regularly—Pinnipedea and the sea otter” ([Farina et al. 2023](farina2023), p. 2); of reptiles, “three of the four living marine reptile lineages lay eggs on land” ([Motani 2009](motani2009), p. 228).',
      sources: ['farina2023', 'motani2009'],
    },
  },
  {
    id: 'sea',
    name: 'Fully at sea',
    defined: {
      text: 'Fully at sea: in living mammals, “fully aquatic taxa lineages that never leave water—whales and sirenians” ([Farina et al. 2023](farina2023), pp. 2–3). The basilosaurids are here, “the first obligate cetaceans”, though they kept “tiny hind limbs, too tiny to support the body weight on land” ([Thewissen et al. 2009](thewissen2009), p. 284).',
      sources: ['farina2023', 'thewissen2009'],
    },
  },
  {
    id: 'born-at-sea',
    name: 'Born at sea, shown by an embryo or foetus',
    defined: {
      text: 'Born at sea, given only where a fully marine animal keeps an embryo or foetus: “independent innovation of aquatic birth in multiple marine reptile and marine mammal lineages removed the constraints of terrestrial locomotion” ([Kelley & Pyenson 2015](kelleyPyenson2015), p. aaa3716-2). A calving ground read from the rocks does not count, so no whale is here: in whales and sea cows, aquatic birth is “so far only partly constrained by fossils” (p. aaa3716-2).',
      sources: ['kelleyPyenson2015'],
    },
  },
  {
    id: 'unknown',
    name: 'Not known',
    defined: {
      text: 'The papers read do not say how far these lived at sea: Atopodentatus’s gives “large and robust forelimbs” and no more of its life ([Li et al. 2016](liChun2016), p. 1); Lariosaurus sanxiaensis’s describes “a distinctly small humerus” ([Li & Liu 2020](liLiu2020), p. 2).',
      sources: ['liChun2016', 'liLiu2020'],
    },
  },
];

/** A stage's name, as the key names it. */
export function stageName(stage: SeaStage): string {
  return STAGES.find((each) => each.id === stage)?.name ?? stage;
}
