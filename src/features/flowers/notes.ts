/**
 * What the story of flowers explains beside its finds (#1599): what makes a flowering plant, what
 * the first flower was like, what each kind of fossil can tell, how flowering plants came to
 * dominate, and what could not be checked. Each note's words checked against its papers.
 *
 * Pure.
 */

import type { Claim } from './finds';

export interface StoryNote {
  readonly id: 'what' | 'first-flower' | 'evidence' | 'rise' | 'unread';
  readonly title: string;
  readonly claims: readonly Claim[];
}

export const STORY_NOTES: readonly StoryNote[] = [
  {
    id: 'what',
    title: 'What makes a flowering plant',
    claims: [
      {
        text: 'Not the flower alone: “flower-like reproductive structures occur in several groups of non-angiosperm seed plants (for example, Bennettitales, Gnetales)”. What is theirs only are stamens with four pollen sacs in two pairs, pollen with several apertures arranged round it, and “carpels enclosing one or several bitegmic ovules with two integuments” ([Herendeen et al. 2017](herendeen2017)).',
        sources: ['herendeen2017'],
      },
      {
        text: 'Their seeds are fed by an endosperm, made by a second fertilisation; a “rudimentary” double fertilisation in Ephedra and Gnetum makes a second embryo instead ([Baroux et al. 2002](baroux2002)).',
        sources: ['baroux2002'],
      },
    ],
  },
  {
    id: 'first-flower',
    title: 'What the first flower was like',
    claims: [
      {
        text: 'Amborella, a shrub of New Caledonia, “is strongly supported as the single living species of the sister lineage to all other extant flowering plants” (Amborella Genome Project 2013), confirmed with 353 nuclear genes ([Zuntini et al. 2024](zuntini2024)); how magnoliids, monocots and eudicots relate is still poorly supported.',
        sources: ['amborella2013', 'zuntini2024'],
      },
      {
        text: 'Reconstructed from living plants, the first flower was “bisexual and radially symmetric”, with whorls of three tepals and of stamens and more than five spirally arranged carpels; “there is no living species that shares this exact combination of characters”, and some traits remain uncertain ([Sauquet et al. 2017](sauquet2017)).',
        sources: ['sauquet2017'],
      },
    ],
  },
  {
    id: 'evidence',
    title: 'What each kind of fossil can tell',
    claims: [
      {
        text: 'Pollen is shed in great numbers and keeps well, so it is the record of when flowering plants appear; but “typically, pollen grains preserve only a few features of systematic importance”, and plants pollinated by insects shed little ([Herendeen et al. 2017](herendeen2017)).',
        sources: ['herendeen2017'],
      },
      {
        text: 'Tiny flowers burnt to charcoal by ancient fires, a few millimetres long, can keep “whole flowers with all floral organs preserved” in three dimensions; lake beds such as the Yixian and Crato keep whole plants ([Friis et al. 2010](friis2010)).',
        sources: ['friis2010'],
      },
    ],
  },
  {
    id: 'rise',
    title: 'How flowering plants came to dominate',
    claims: [
      {
        text: 'From the understorey of floodplains in the Aptian to the forest canopy in the Late Cretaceous; in the Late Cretaceous flowering plants made 60–80% of pollen and spores at low latitudes, 30–50% at high ones, yet “remained a minor component of the terrestrial biomass”, most forests still of conifers (a review, [Coiffard & Gomez 2012](coiffardGomez2012), citing others).',
        sources: ['coiffardGomez2012'],
      },
      {
        text: 'The clocks agree the major groups diversified later, “150–100 Ma” ([Barba-Montoya et al. 2018](barbaMontoya2018)). Whether flowers and their insects rose together is argued: “the early diversifications of angiosperms and their insect pollinators were largely decoupled, until the end of the Cretaceous” ([Asar et al. 2022](asar2022)), while insects already pollinated other seed plants before flowers spread ([Peñalver et al. 2012](penalver2012)).',
        sources: ['barbaMontoya2018', 'asar2022', 'penalver2012'],
      },
    ],
  },
  {
    id: 'unread',
    title: 'What could not be checked',
    claims: [
      {
        text: 'Some often-cited papers could not be read in full here, so their figures are not used: Archaefructus’s descriptions ([Sun et al. 1998](doi:10.1126/science.282.5394.1692), [2002](doi:10.1126/science.1069439)) and [Friis et al.’s](doi:10.1016/S1360-1385(03)00161-4) answer (2003); the Angiosperm Phylogeny Group’s classification ([APG IV, 2016](doi:10.1111/boj.12385)); the counts of flowering plants’ rise ([Lupia et al. 1999](doi:10.1017/S009483730002131X); [Crane & Lidgard 1989](doi:10.1126/science.246.4930.675); [Wing & Boucher 1998](doi:10.1146/annurev.earth.26.1.379)); [Sokoloff et al.](doi:10.1111/nph.15974) on the Jurassic claims (2020) and on the [first flower (2018)](doi:10.1002/ajb2.1003); [Li et al.’s](doi:10.1038/s41477-019-0421-0) clock (2019); [Friedman](doi:10.3732/ajb.0800150) on Darwin’s mystery (2009); the first grass phytoliths ([Prasad et al. 2005](doi:10.1126/science.1118806)); and the flowers in Myanmar amber.',
        sources: [],
      },
    ],
  },
];
