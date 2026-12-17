/**
 * Flight, four times' key (#1763): what a find's wing is made of, each as the papers read here
 * describe it. Five wings: an outgrowth of the body wall in the insects; skin on one long finger
 * in the pterosaurs; feathers in the birds; skin across the hand in the bats; and skin on a rod of
 * bone in Yi and Ambopteryx, gliders, a dead end. Two more colours stand outside the wings:
 * Rhyniognatha, argued and no flier, and the lagerpetids, the pterosaurs' nearest kin, with none.
 * The globe's marks, the figure's dots and its key take a stage's colour. A stage known only by
 * the find's lineage, its specimen wingless, is flagged on its card.
 *
 * Pure.
 */

import type { Claim, FlightFind, WingStage } from './finds';

export interface Stage {
  readonly id: WingStage;
  readonly name: string;
  /** What it is, as the papers say. */
  readonly defined: Claim;
}

export const STAGES: readonly Stage[] = [
  {
    id: 'body-wall',
    name: 'Body-wall outgrowth (insects)',
    defined: {
      text: '“Insect wings are homologous neither with limbs nor with any other extant arthropod structure. Instead, these wings comprise thin cuticular membranes supported by venation extending from the thorax and are moved by muscles inserting at the wing base” ([Dudley et al. 2007](dudley2007), p. 182). Which part of the body wall grew them is argued (the disputes); even the view that wings came from the legs puts them on segments “thought to have stemmed from ancestral proximal leg segments that have fused into the body wall of extant insects” ([Clark-Hachtel & Tomoyasu 2016](clarkHachtelTomoyasu2016), p. 79).',
      sources: ['dudley2007', 'clarkHachtelTomoyasu2016'],
    },
  },
  {
    id: 'one-finger',
    name: 'Skin on one long finger (pterosaurs)',
    defined: {
      text: 'A “forelimb with pteroid bone and hypertrophied fourth digit supporting a membranous wing” ([Ezcurra et al. 2020](ezcurra2020), p. 445), “the forelimb forming a single primary spar along the leading wing edge” ([Habib 2008](habib2008), p. 160). The skin is stiffened by fibres: “The actinopatagium extends from the wing finger to the articulation between the humerus and the forearm, and shows the presence of at least three layers containing actinofibrils” ([Kellner et al. 2010](kellner2010), Abstract).',
      sources: ['ezcurra2020', 'habib2008', 'kellner2010'],
    },
  },
  {
    id: 'feathers',
    name: 'Feathers (birds)',
    defined: {
      text: '“The wings of birds and their closest theropod relatives share a uniform fundamental architecture, with pinnate flight feathers as the key component” ([Xu et al. 2015](xu2015), p. 70). The Feathered animals story tells how feathers came to be.',
      sources: ['xu2015'],
    },
  },
  {
    id: 'hand',
    name: 'Skin across the hand (bats)',
    defined: {
      text: '“The bat wing (patagium) is formed by a series of skin membranes extending between elongated fingers of the forelimb (the dactylopatagium, or ‘hand wing’), from the fifth digit to the ankle …, and between the ankles and the tail (an uropatagium) in many species. The dactylopatagium is the product of retention of interdigital skin during embryonic development” ([Anderson & Ruxton 2020](andersonRuxton2020), early-view p. 3). The finger bones that hold it “have remained constant relative to body size over the last 50 million years” ([Sears et al. 2006](sears2006), p. 6581).',
      sources: ['andersonRuxton2020', 'sears2006'],
    },
  },
  {
    id: 'rod',
    name: 'Skin on a rod of bone (Yi, Ambopteryx: gliders, a dead end)',
    defined: {
      text: '“a long rod-like bone extending from each wrist, and patches of membranous tissue preserved between the rod-like bones and the manual digits”, “suggesting the intriguing possibility that Yi had membranous aerodynamic surfaces totally different from the archetypal feathered wings of birds and their closest relatives” ([Xu et al. 2015](xu2015), p. 70); “skin stretched between elongate fingers that form a potential membranous wing” ([Dececchi et al. 2020](dececchi2020), p. 1). They glided, poorly, and left no descendants: “a unique but failed flight architecture of non-avialan theropods” (p. 1).',
      sources: ['xu2015', 'dececchi2020'],
    },
  },
  {
    id: 'not-flier',
    name: 'Argued, not a flier (Rhyniognatha)',
    defined: {
      text: 'Once “interpreted as the remains of one of the earliest flying insects” ([Haug & Haug 2017](haugHaug2017), p. 1), on its jaws alone; it has no wings, and “cannot be placed within crown-group Insecta” ([Long et al. 2026](long2026), p. 1). Outside the wing colours.',
      sources: ['haugHaug2017', 'long2026'],
    },
  },
  {
    id: 'kin',
    name: 'Nearest kin, no wings (lagerpetids)',
    defined: {
      text: 'The pterosaurs’ sister group, “a group of cursorial, non-volant dinosaur precursors” ([Ezcurra et al. 2020](ezcurra2020), p. 445), whose “girdles and limbs lack features correlated with the flying behaviour of pterosaurs” (p. 449). Outside the wing colours.',
      sources: ['ezcurra2020'],
    },
  },
];

/** A stage's name, as the key names it. */
export function stageName(stage: WingStage): string {
  return STAGES.find((each) => each.id === stage)?.name ?? stage;
}

/**
 * Its wing as the card gives it: the key's name, flagged where it is its lineage's only, the
 * specimen wingless, or where it glided, with no powered flight.
 */
export function wingStageName(find: FlightFind): string {
  const flags = [
    ...(find.lineageOnly === true ? ['by its lineage only: the specimen has no wing'] : []),
    ...(find.glider === true ? ['a glider, no powered flight'] : []),
  ];
  return [stageName(find.stage), ...flags].join(', ');
}
