/**
 * The road to mammals' key (#1759): a find's jaw joint and middle ear, each stage as the papers
 * read here define it, from the reptile-like joint, whose bones also carried sound, to the free
 * middle ear, those bones now the ear's alone. The globe's marks, the figure's dots and its key
 * take a stage's colour; a find that keeps no jaw joint is "unknown", grey. The stages are not a
 * ladder every line climbed: the free ear was reached more than once (the disputes).
 *
 * Pure.
 */

import type { Claim, JawStage, SynapsidFind } from './finds';

export interface Stage {
  readonly id: JawStage;
  readonly name: string;
  /** What it is, as the papers say. */
  readonly defined: Claim;
}

export const STAGES: readonly Stage[] = [
  {
    id: 'reptile',
    name: 'Reptile-like joint',
    defined: {
      text: 'The quadrate and the articular hinge the jaw: “In cynodonts, the quadrate and articular make up the jaw hinge … This is basic to all gnathostome (jawed) vertebrates and known as the primary jaw joint” ([Luo 2011](luo2011), p. 359). The same hinge “serves both for feeding and for transmitting sound from the mandibular ear through the quadrate to the stapes and the inner ear” (p. 360), and “The middle ear bones are fully attached to the mandible” (p. 357). Those bones are the mammal’s ear bones to come: “The angular, quadrate, and articular bones of cynodonts … are homologous to the ectotympanic ring, malleus, and incus, respectively, of mammals” (p. 360).',
      sources: ['luo2011'],
    },
  },
  {
    id: 'double',
    name: 'A double joint',
    defined: {
      text: 'The old joint and a new one, between the dentary and the squamosal, side by side: “A double craniomandibular joint … is present in mammaliamorphs … and mammaliaforms … In these transitional taxa, the primitive but nonetheless functioning Q-A joint coexists, side by side, with the derived D-SQ articulation” ([Luo 2011](luo2011), p. 360), joints “that are mobile as jaw hinges from Pachygenelus through Morganucodon” (p. 359). Young monotremes repeat it: “juvenile monotremes retaining a double articulation, similar to that of the fossil mammaliaform Morganucodon” ([Anthwal et al. 2020](anthwal2020), p. 1).',
      sources: ['luo2011', 'anthwal2020'],
    },
  },
  {
    id: 'mammal-joint',
    name: 'Mammal joint, ear bones still on the jaw',
    defined: {
      text: 'The new joint alone hinges the jaw, “In adults of extant mammals, this neomorphic hinge becomes the only jaw joint” ([Luo 2011](luo2011), p. 360), while the ear bones still lie in a trough on the jaw, read from the bone: “the postdentary trough and its grooves are used for inferring the presence of the MMEC for cynodonts and mammaliaforms” (p. 357).',
      sources: ['luo2011'],
    },
  },
  {
    id: 'cartilage',
    name: 'Ear bones held by cartilage only',
    defined: {
      text: 'The “partial mammalian middle ear”, off the jaw but tied to it by a rod of bony cartilage: “retaining an ossified Meckel’s cartilage that permanently connects the middle ear to the dentary. However, it also differs from the MMEC in that the ectotympanic ring and the malleus have no contact with the mandible …, and the mandible’s posterior part has no postdentary trough and angular fossa for receiving the middle ear” ([Luo 2011](luo2011), p. 359), “seen in the recently discovered Mesozoic eutriconodont and spalacotheroid mammals” (p. 358).',
      sources: ['luo2011'],
    },
  },
  {
    id: 'free',
    name: 'A free middle ear',
    defined: {
      text: 'The definitive mammalian middle ear: “The ectotympanic ring and malleus become detached from the mandible in the adult, and the incus gains greater mobility from the cranium” ([Luo 2011](luo2011), p. 357); the old jaw bones “have become entirely auditory in function, and are fully separated from the jaw joint” ([King & Beck 2020](kingBeck2020), p. 2). It took two steps: “detachment from the postdentary trough of the mandible, and final separation from the dentary through resorption of Meckel’s cartilage” ([Ramírez-Chaves et al. 2016](ramirezChaves2016), p. 1).',
      sources: ['luo2011', 'kingBeck2020', 'ramirezChaves2016'],
    },
  },
  {
    id: 'unknown',
    name: 'Unknown: no jaw joint kept',
    defined: {
      text: 'The find keeps no jaw joint, or its paper read does not describe one: limb bones, tusks, a skull without its lower jaw. Its stage is not guessed; those of the pelycosaurs’ and the therapsids’ grade had a reptile-like joint, as their cards say ([Luo 2011](luo2011), p. 359).',
      sources: ['luo2011'],
    },
  },
];

/** A stage's name, as the key names it. */
export function stageName(stage: JawStage): string {
  return STAGES.find((each) => each.id === stage)?.name ?? stage;
}

/** Its stage as the card gives it: the key's name, and stated or inferred; or unknown. */
export function jawStageName(find: SynapsidFind): string {
  return find.sure === 'unknown' ? 'Unknown' : `${stageName(find.stage)}, ${find.sure}`;
}
