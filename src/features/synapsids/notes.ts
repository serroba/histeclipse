/**
 * What the road to mammals says beside its finds (#1759): what the finds show, the story's plain
 * points, and what could not be read. The disputes, both ways, are `disputes.ts`'s.
 *
 * Pure.
 */

import type { Claim } from './finds';

/** What the finds show: the story's plain points, each with its backing. */
export const SHOWN: readonly Claim[] = [
  {
    text: 'Your ear bones were once jaw bones. “The angular, quadrate, and articular bones of cynodonts … are homologous to the ectotympanic ring, malleus, and incus, respectively, of mammals” ([Luo 2011](luo2011), p. 360), and every mammal embryo replays it: the malleus and the ear ring “are connected to the mandible by Meckel’s cartilage of the first branchial arch until separation from the mandible in neonatal stages” (p. 369).',
    sources: ['luo2011'],
  },
  {
    text: 'For a while, animals had two jaw joints at once: in Morganucodon and its kin “the primitive but nonetheless functioning Q-A joint coexists, side by side, with the derived D-SQ articulation” ([Luo 2011](luo2011), p. 360). Baby platypuses and echidnas still do: “juvenile monotremes retaining a double articulation, similar to that of the fossil mammaliaform Morganucodon” ([Anthwal et al. 2020](anthwal2020), p. 1), and newborn marsupials and monotremes, born before the new joint forms, hinge their jaws on “the earlier developing, cartilaginous incus of the middle ear, abutting the cranial base” (p. 1).',
    sources: ['luo2011', 'anthwal2020'],
  },
  {
    text: 'The muscles changed first: “transformation of the jaw adductor musculature from the ancestral (‘reptilian’) to the mammalian condition must have preceded the emergence of Mammalia and the full formation of the mammalian jaw joint” ([Lautenschlager et al. 2017](lautenschlager2017), p. 1910). The new joint “is load bearing. It represents an innovation for feeding that enabled mammaliaforms to have more powerful jaw movement and effective control of the jaw” ([Luo 2011](luo2011), p. 360).',
    sources: ['lautenschlager2017', 'luo2011'],
  },
  {
    text: 'The free ear evolved more than once: “The middle ear bones detach from the postdentary trough only twice among mammals, once each in the ancestors of therians and monotremes” ([Ramírez-Chaves et al. 2016](ramirezChaves2016), p. 1); others count more, “multiple acquisitions of DMME, coupled with at least two reversals” ([Luo 2011](luo2011), p. 369).',
    sources: ['ramirezChaves2016', 'luo2011'],
  },
  {
    text: 'A free ear taken back: Hadrocodium, long the earliest free ear, was read again by CT by the team that named it, “Thus, Hadrocodium is similar to other mammaliaforms in retaining a mandibular middle ear, contrary to our earlier interpretation” ([Luo et al. 2022](luo2022), p. 95).',
    sources: ['luo2022'],
  },
  {
    text: 'Warm blood has no single birthday. Bone’s isotopes point to the Permian, “mammalian endothermy originated in the Epicynodontia during the middle-late Permian” ([Rey et al. 2017](rey2017), p. 1); the inner ear to the Late Triassic, “evolved abruptly ~233 million years ago” ([Araújo et al. 2021, a preprint](araujo2021), Page 3/24); teeth say even Morganucodon “likely had reptilian-level basal metabolic rates” ([Newham et al. 2020](newham2020), p. 1). Each measures something different.',
    sources: ['rey2017', 'araujo2021', 'newham2020'],
  },
  {
    text: 'Whiskers may be older than fur, but hair itself is rarely found: a nerve canal “strongly supports the existence of a flexible and sensitive face bearing tactile hairs … some 240 mya” ([Benoit et al. 2016](benoit2016), p. 5), yet “the oldest known fossilized hairs date to the Late Jurassic” (p. 1).',
    sources: ['benoit2016'],
  },
  {
    text: 'Through the end-Permian, several groups came through, therapsids and others alike: some “passed through the PTME at low diversity and expanded in the Triassic”, others “went through a bottleneck at the PTME and recovered in the Triassic” ([Ruta et al. 2013](ruta2013), p. 1).',
    sources: ['ruta2013'],
  },
  {
    text: 'The first mammals were probably night animals: living mammals’ family tree gives “strong support for the nocturnal origin of mammals and the Cenozoic appearance of diurnality” ([Maor et al. 2017, a preprint](maor2017), p. 2), though skulls alone “may be unreliable” for telling night from day (p. 3), and the free ear’s hearing “may have facilitated adaptation of mammaliaforms to nocturnal niches” ([Luo 2011](luo2011), p. 357).',
    sources: ['maor2017', 'luo2011'],
  },
];

/** What could not be read, so is not used: named, never quoted. */
export const UNREAD: Claim = {
  text: 'Not read in full, so not used, or used only as other papers quote them: the published descriptions of Archaeothyris and Echinerpeton, of Ophiacodon’s bone and of the caseids’ diaphragm, each card naming the thesis that stands in; the first descriptions of Liaoconodon, Arboroharamiya, Hadrocodium, Teinolophos’s ear and Inostrancevia africana, each card naming its stand-in; Asaphestera, the climbing Ascendonanus, Biarmosuchus, Lisowicia and the burrows of Diictodon, left out; Juramaia’s description, so Juramaia is not a find; Yanoconodon, Castorocauda, Agilodocodon, Microdocodon, Vilevolodon, Maiopatagium, Eomaia, Cynognathus and Probainognathus, left out; the Permian coprolites with hairs, the one robust Lystrosaurus burrow, the paper on the reptiles’ side of the end-Permian, the archosauromorphs’ rise, the published versions of the inner-ear and night-time papers, quoted here from their preprints, and the paper on miniaturisation and the jaw ([Lautenschlager et al. 2018](doi:10.1038/s41586-018-0521-4)), named, not quoted.',
  sources: ['araujo2022', 'maor2017'],
};
