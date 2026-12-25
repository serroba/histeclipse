/**
 * The story of the family buried at Winterborne Kingston (#2213), traced through its women, from
 * the study that read their DNA and its supplement. The study spells the place so; the AADR,
 * "Winterbourne". What is worked out rather than seen is worded so.
 */

import type { SiteStory } from './storyCard';

export const WINTERBORNE: SiteStory = {
  id: 'winterborne-kingston',
  places: [
    {
      name: 'Winterbourne Kingston, United Kingdom',
      corner: [50, -4],
      short: 'Winterborne Kingston',
    },
  ],
  year: -49,
  next: 'avar-neighbours',
  title: 'A family traced through its women',
  question: 'Who stayed, and who moved in?',
  steps: [
    {
      title: 'A cemetery beside a village',
      text: 'About 2,000 years ago, people buried their dead at Winterborne Kingston, near the south coast of England. They were usually laid curled on their sides, and some had a pot beside them. The ancient writer Ptolemy called the people of this area the Durotriges.',
    },
    {
      title: 'Most of them were related',
      text: 'DNA was read from 55 people buried here over many centuries. From about 100 BCE to 100 CE, this was mostly one big family’s burial ground: 34 people had relatives among the others.',
    },
    {
      title: 'One line of mothers',
      text: '24 of those 34 share the same rare maternal line, passed from mothers to their children. It hadn’t been found in any ancient person before, and it is very rare today.',
      asides: [
        [
          'How do we know?',
          'Everyone gets one small part of their DNA only from their mother. It changes so slowly that it can be followed for many generations.',
        ],
      ],
    },
    {
      title: 'Grandmother, mother, daughters',
      text: 'One woman was buried here, and so were her daughter and two grown-up granddaughters. A man who was probably her great-grandson was buried here too.',
    },
    {
      title: 'The ones with no relatives here',
      text: 'Six people from this time had no relatives here that DNA could find, and all six were male. Two were small children. The other four were buried in the local way, three of them with local pots. The researchers think some may have been husbands who had joined their wives’ families.',
      asides: [
        ['What we don’t know', 'Who each of them was. Some could have been foster children.'],
      ],
    },
    {
      title: 'They knew their family tree',
      text: 'In five couples, both partners descended from the same woman, many generations back. Yet none of the couples were closely related. The researchers think people here knew their family history well, and may have used it when choosing partners.',
    },
    {
      title: 'Not just one village',
      text: 'Other cemeteries in Britain from around this time also have a few maternal lines that stand out. The researchers think it was common for men to move to their wives’ communities. In most earlier European cemeteries studied this way, it was the women who moved.',
    },
    {
      title: 'What DNA can’t tell us',
      text: 'A family traced through its women isn’t proof that women were in charge. Across this region, women’s graves often held more valuable things, and Roman writers described powerful British women, but those writers were outsiders with their own views. DNA can’t show who owned the land or made the decisions.',
    },
  ],
  note: 'Each person’s date is a range, often wider than a lifetime. The list of genomes spells the place “Winterbourne”.',
  sources: [
    {
      label: 'Cassidy and colleagues, Nature, 2025 (CC BY 4.0)',
      href: 'https://doi.org/10.1038/s41586-024-08409-6',
    },
  ],
};
