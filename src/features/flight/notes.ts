/**
 * What Flight, four times says beside its finds (#1763): what the finds show, the story's plain
 * points; an open question, asked and not answered; the earliest bats' teeth, a note and not a
 * find; and what could not be read. The disputes, both ways, are `disputes.ts`'s.
 *
 * Pure.
 */

import type { Claim } from './finds';

/** What the finds show: the story's plain points, each with its backing. */
export const SHOWN: readonly Claim[] = [
  {
    text: 'Four times, four different wings. Animals took to the air under their own power four times: “Powered flapping flight has evolved independently four times in birds, bats, pterosaurs, and pterygote insects” ([Dudley et al. 2007](dudley2007), p. 190). The vertebrates each rebuilt an arm, “The wing structures of bats, birds, and pterosaurs all involve the forelimb”; the insects grew something new, “Insect wings are homologous neither with limbs nor with any other extant arthropod structure” (p. 182).',
    sources: ['dudley2007'],
  },
  {
    text: 'Many glided, few flew. Gliders “have evolved at least thirty times among terrestrial vertebrates” ([Dudley et al. 2007](dudley2007), p. 180), the oldest the weigeltisaurids of the late Permian, “the oldest-known example of a lineage of gliding tetrapods” ([Pritchard et al. 2021](pritchard2021), Conclusions). Flapping is “a specialization attained by only a minority of lineages” ([Dudley et al. 2007](dudley2007), p. 193).',
    sources: ['dudley2007', 'pritchard2021'],
  },
  {
    text: 'A dinosaur that may have tried a bat’s wing, and lost. Yi, close to the birds, had a rod of bone at each wrist and skin between, “suggesting the intriguing possibility that Yi had membranous aerodynamic surfaces totally different from the archetypal feathered wings of birds and their closest relatives” ([Xu et al. 2015](xu2015), p. 70). Tested, Yi and Ambopteryx were “highly unlikely to have any form of powered flight”, “a unique but failed flight architecture of non-avialan theropods” ([Dececchi et al. 2020](dececchi2020), p. 1).',
    sources: ['xu2015', 'dececchi2020'],
  },
  {
    text: 'The first fliers in the rocks already fly. The oldest pterosaurs “already had a highly specialized body plan linked to their ability to fly” ([Ezcurra et al. 2020](ezcurra2020), p. 445); bats’ finger bones “have remained constant relative to body size over the last 50 million years” ([Sears et al. 2006](sears2006), p. 6581); and for insects, “no transitional forms are known between the wingless apterygotes and the winged pterygote insects” ([Dudley et al. 2007](dudley2007), p. 191). The half-wings are missing in all three.',
    sources: ['ezcurra2020', 'sears2006', 'dudley2007'],
  },
  {
    text: 'Giants, and the air they breathed. The largest insects ever had “wingspans as large as 70 cm” ([Clapham & Karr 2012](claphamKarr2012), p. 10927). Rich oxygen may have let them grow so ([Harrison et al. 2010](harrison2010), p. 1937), or may not ([Schachat et al. 2018](schachat2018), Abstract); and after the birds took to the air, insects stayed smaller even as oxygen rose: “Maximum insect size decreased even as atmospheric pO2 rose in the Early Cretaceous following the evolution and radiation of early birds” ([Clapham & Karr 2012](claphamKarr2012), p. 10927).',
    sources: ['claphamKarr2012', 'harrison2010', 'schachat2018'],
  },
  {
    text: 'How each one took off is still argued: insect wings from the back, from the legs, or both ([Linz & Tomoyasu 2018](linzTomoyasu2018), Introduction); pterosaurs vaulting off their arms or running on two legs ([Habib 2008](habib2008), p. 159; [Griffin 2022](griffin2022), p. ii); birds from the trees or from the ground ([Chatterjee & Templin 2007](chatterjeeTemplin2007), p. 1576; [Dececchi et al. 2016](dececchi2016), p. 1); bats flying before they could echolocate, or after ([Anderson & Ruxton 2020](andersonRuxton2020), early-view p. 4). Each is in the disputes, both ways.',
    sources: [
      'linzTomoyasu2018',
      'habib2008',
      'griffin2022',
      'chatterjeeTemplin2007',
      'dececchi2016',
      'andersonRuxton2020',
    ],
  },
];

/**
 * Why did the vertebrates make only three wings? Asked, not answered: no paper read asks it
 * directly; what they give bears on it.
 */
export const OPEN_QUESTION: readonly Claim[] = [
  {
    text: 'An open question: why only three vertebrate wings, when so many glided? No paper read here asks it directly. All three are arms: “in the flying vertebrates they are modified limbs. The wing structures of bats, birds, and pterosaurs all involve the forelimb” ([Dudley et al. 2007](dudley2007), p. 182); the step from gliding to flapping is “biomechanically feasible” (p. 190), yet few took it.',
    sources: ['dudley2007'],
  },
  {
    text: 'One suggestion, for mammals, an argument in a review and not a test: “why is powered flight more common in the Sauropsida than in the Synapsida? Powered flight is metabolically costly … powered flight often requires 3–10 times the basal metabolic rate, whereas gliding flight requires 1–3 times”, birds and pterosaurs having lungs with one-way airflow and bats “the less efficient tidal, biphasic airflow system” ([Anderson & Ruxton 2020](andersonRuxton2020), early-view p. 4).',
    sources: ['andersonRuxton2020'],
  },
  {
    text: 'And the tries that stopped short: Yi and Ambopteryx, “a failed experimental lineage of early arboreal gliders unable to compete with the rapidly evolving mammalian gliders and avialan fliers of the time” ([Dececchi et al. 2020](dececchi2020), p. 14); the weigeltisaurids, gliding on rods “from dermal elements unknown in other known gliding diapsids” ([Pritchard et al. 2021](pritchard2021), Conclusions).',
    sources: ['dececchi2020', 'pritchard2021'],
  },
];

/** The earliest bats, known from teeth: a note, not a find, its describing papers unread. */
export const BAT_TEETH: Claim = {
  text: 'The oldest bats are teeth, not skeletons: “The world’s oldest known bat fossil consists of a single, 56 mya lower molar from Portugal” ([Hand et al. 2023](hand2023), p. 1), and from India, “Icaronycteris sigei is currently known only from parts of lower dentition” ([Rietbergen et al. 2023](rietbergen2023), p. 14). Their describing papers, [Tabuce et al. 2009](doi:10.1671/039.029.0204) and [Smith et al. 2007](doi:10.1007/s00114-007-0280-9), could not be read, so neither is a find here.',
  sources: ['hand2023', 'rietbergen2023'],
};

/** What could not be read, so is not used: named, never quoted. */
export const UNREAD: Claim = {
  text: 'Not read in full, so not used, or used only as other papers quote them: the describing papers of Delitzschala, Meganeura, Coleopsis, Hamipterus, Quetzalcoatlus, Ambopteryx, Icaronycteris index and Onychonycteris, each card naming its stand-in; the Darwinopterus eggs’ paper, so no egg count is claimed; the case against feathers on pterosaurs ([Unwin & Martill 2020](unwinMartill2020)), given only in its opponents’ summary; the papers for a two-legged launch ([Chatterjee & Templin 2004](doi:10.1130/0-8137-2376-0.1); [Padian et al. 2021](doi:10.1080/02724634.2020.1780247)), given as others report them, as are the giants’ flight in [Sato et al. 2009](doi:10.1371/journal.pone.0005400) and Meganeura’s wingspan in [Carpenter (1960)](doi:10.1155/1960/35196); the bat papers [Simmons et al. 2008](doi:10.1038/nature06549) and [Veselka et al. 2010](doi:10.1038/nature08737), and the Messel bats’ ears ([Habersetzer et al. 1994](doi:10.1080/10292389409380479)), so neither Onychonycteris’s wing nor the Messel bats’ echolocation is stated; the fossil case for a dual origin of insect wings ([Prokop et al. 2017](doi:10.1016/j.cub.2016.11.021)) and the published leg-segment paper ([Bruce & Patel 2020](doi:10.1038/s41559-020-01349-0)), read as its preprint; the wing-assisted running papers, given through later studies; Eugereon, its beak known only from a review’s reconstructions, and Australonycteris, left out; and the oldest bats’ teeth, a note and not a find.',
  sources: ['unwinMartill2020', 'brucePatel2018'],
};
