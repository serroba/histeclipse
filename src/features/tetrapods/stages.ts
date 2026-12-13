/**
 * The four-limbed animals' key (#1728): what a find's limbs were, each stage as the papers define
 * it. The globe's marks, the figure's dots and its key take a stage's colour. The stages are not a
 * ladder every animal climbed: a lungfish's trackway is "tracks only", and some limbed animals
 * lost their limbs.
 *
 * Pure.
 */

import type { Claim, LimbStage } from './finds';

export interface Stage {
  readonly id: LimbStage;
  readonly name: string;
  /** What it is, as the papers say. */
  readonly defined: Claim;
}

export const STAGES: readonly Stage[] = [
  {
    id: 'lobe-fin',
    name: 'Lobe fin',
    defined: {
      text: 'A fin of the fishes’ kind, its bones a chain down its middle: in lungfishes, porolepiforms and coelacanths “an endoskeleton with a clear central axis, segmenting repeatedly and extending to the distal-most extremity” (p. 392); in Eusthenopteron “slightly fewer segments proximodistally (4)” (p. 393). Fin rays beyond.',
      sources: ['coates2002'],
    },
  },
  {
    id: 'wrist-fin',
    name: 'Fin with wrist-like bones',
    defined: {
      text: 'Fewer bones, each distinct: Panderichthys’s fin is “divided into only three segments proximodistally”, its humerus “uniquely (for a fin) like those of early limbs” ([Coates et al. 2002](coates2002), p. 393), and it has “distal radials that can be interpreted as digit homologues” ([Boisvert et al. 2008](boisvert2008)). The fin rays stay: “the paired fins retain complete lepidotrichial fin webs” ([Ahlberg 2018](ahlberg2018), p. 119). “Wrist” is a loose word here: Ahlberg puts it in quotation marks (p. 121).',
      sources: ['coates2002', 'boisvert2008', 'ahlberg2018'],
    },
  },
  {
    id: 'many-digits',
    name: 'Limb with many digits',
    defined: {
      text: 'Digits are “two or more spool-shaped bones/cartilages articulating one-to-one proximodistally”, in a series “radiating from the distal end of the appendage” (p. 394), and no fin rays. The first had more than five: Acanthostega’s “octodactylous limbs”, Ichthyostega’s toes of “seven members”, Tulerpeton’s “hexadactylous forelimb” ([Coates et al. 2002](coates2002), p. 395); “where known, the limbs were paddle-like and polydactylous” ([Smithson et al. 2012](smithson2012)).',
      sources: ['coates2002', 'smithson2012'],
    },
  },
  {
    id: 'five-digits',
    name: 'Limb with five or fewer digits',
    defined: {
      text: '“By the mid-Viséan, limbs were penta- or tetradactylous, or secondarily reduced or lost” ([Smithson et al. 2012](smithson2012)); digit number “stabilizes with a maximum limit of five among all later forms” ([Sallan & Coates 2010](sallanCoates2010), Discussion). Five digits did not make walking: in the Devonian already, “At Valentia Island and Tarbat Ness, we have direct evidence that the tetrapods were moving about on land” ([Ahlberg 2018](ahlberg2018), p. 127).',
      sources: ['smithson2012', 'sallanCoates2010', 'ahlberg2018'],
    },
  },
  {
    id: 'digits-unknown',
    name: 'Limb, digits unknown',
    defined: {
      text: 'Limb bones, but no count of digits kept or given: Ossirarus’s forelimbs lack their hands ([Smithson et al. 2024](smithson2024)), Blue Beach’s limb bones are isolated ([Anderson et al. 2015](anderson2015)).',
      sources: ['smithson2024', 'anderson2015'],
    },
  },
  {
    id: 'not-preserved',
    name: 'No limbs in the find or paper read',
    defined: {
      text: 'No limb bones in the fossil, or none in the paper read: a jaw, a skull. Where a girdle is kept, its paper may infer limbs: Parmastega’s “strongly suggests that Parmastega possessed limbs rather than paired fins” ([Beznosov et al. 2019](beznosov2019), MS p. 7).',
      sources: ['beznosov2019'],
    },
  },
  {
    id: 'lost',
    name: 'Limbs lost',
    defined: {
      text: 'Long bodies with no limbs, in animals whose ancestors had them: “the evolution of limbless tetrapods with elongate postcrania occurred three times in the late Viséan and early Serpukovian” ([Clack et al. 2019a](clack2019), p. 8).',
      sources: ['clack2019'],
    },
  },
  {
    id: 'tracks',
    name: 'Tracks only',
    defined: {
      text: 'Footprints or trails, and no bones: some of four-limbed animals, “with digit impression” ([Ahlberg 2018](ahlberg2018), p. 117), and some of fishes, made by “crawling fishes” ([Szrek et al. 2025](szrek2025), p. 1).',
      sources: ['ahlberg2018', 'szrek2025'],
    },
  },
];

/** A stage's name, as the key names it. */
export function stageName(stage: LimbStage): string {
  return STAGES.find((each) => each.id === stage)?.name ?? stage;
}
