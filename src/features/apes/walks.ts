/**
 * The apes' key (#1786): how each find walked, as its bones or tracks argue, and what the bones
 * and tracks can tell and what they cannot, in the papers' words. Three colours: upright on the
 * ground; upright with climbing; argued, its outline dashed, its card quoting both readings. The
 * globe's marks, the figure's dots and its key take a walk's colour.
 *
 * Pure.
 */

import type { ApeFind, Claim, Walk } from './finds';

export interface WalkEntry {
  readonly id: Walk;
  readonly name: string;
  /** What it means, and what the bones and tracks that argue it can tell, as the papers say. */
  readonly defined: Claim;
}

export const WALKS: readonly WalkEntry[] = [
  {
    id: 'ground',
    name: 'Upright on the ground',
    defined: {
      text: 'Read from footprints, the one direct record of a walk: at Laetoli, “the Laetoli hominins walked with weight transfer most similar to the economical extended limb bipedalism of humans” ([Raichlen et al. 2010](raichlen2010), p. 1). A footprint shows a moment, not a life: nothing in it tells whether its maker also climbed.',
      sources: ['raichlen2010'],
    },
  },
  {
    id: 'climbing',
    name: 'Upright with climbing',
    defined: {
      text: 'Read from bones that show both: a hip, knee or foot of a walker with the long arms, curved fingers or grasping toe of a climber. Whether such ape-like traits were used or only inherited is the old question: “whether they constitute primitive retentions of little adaptive importance or indicate major differences in actual locomotor behavior” ([Ruff et al. 2016](ruff2016), p. 2). Bone that remodels in life answers it for the shafts of limbs: “The developmental plasticity of long bone diaphyseal structure negates the argument that this proportional difference in strength could be just a primitive retention from a more arboreal ancestor” (p. 15). With a caution: “The confidence with which internal bone structures can be used to retrodict behavior in fossil species remains a work in progress” ([Almécija et al. 2021](almecija2021), MS p. 16).',
      sources: ['ruff2016', 'almecija2021'],
    },
  },
  {
    id: 'argued',
    name: 'Argued, both readings shown',
    defined: {
      text: 'Where the same bones are read two ways, the outline is dashed and the card quotes both. The same anatomy can serve different ways of moving: “different positional behaviors have similar mechanical demands [e.g., bipedalism, quadrupedalism and some types of climbing (39)]” ([Almécija et al. 2021](almecija2021), MS p. 14); and the readers themselves differ in method: “‘Totalist’ functional morphologists rely on a species’ ‘total morphological pattern’ (121) to infer its locomotor repertoire … Instead, ‘directionalists’—for whom functional inferences are only possible for derived traits evolved for a specific function—focus exclusively on bipedal adaptations” (MS p. 14). A skull alone tells posture at most: its case for upright walking was “questioned on the basis of overlaps between Sahelanthropus and not only hominins but also extant and fossil apes” in where the spine met the skull ([Williams et al. 2026](williams2026), p. 1).',
      sources: ['almecija2021', 'williams2026'],
    },
  },
];

/** A walk's name, as the key names it. */
export function walkName(walk: Walk): string {
  return WALKS.find((each) => each.id === walk)?.name ?? walk;
}

/** How it walked as the card gives it, with the bones or tracks it is read from: "Upright …: …". */
export function walkLine(find: ApeFind): string {
  return `${walkName(find.walk)}: read from ${find.anatomy}.`;
}
