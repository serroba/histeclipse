/**
 * The story of the long tomb at Hazleton North (#2213), told in our own words from the study of
 * its DNA. What the DNA shows is kept apart from what it may mean for who counted as family, with
 * the caution of a 2026 review of such studies.
 */

import type { SiteStory } from './storyCard';

export const HAZLETON: SiteStory = {
  id: 'hazleton-north',
  places: [{ name: 'Hazleton North, United Kingdom', corner: [50, -2], short: 'Hazleton North' }],
  year: -3649,
  next: 'koszyce',
  title: 'One tomb, four mothers',
  question: 'Who counted as family 5,700 years ago?',
  steps: [
    {
      title: 'A tomb with two sides',
      text: 'About 5,700 years ago, farmers in what is now Gloucestershire, England, built a long stone tomb at Hazleton North. It had two sets of chambers, one on the north side and one on the south.',
    },
    {
      title: 'One big family',
      text: 'At least 41 people were buried there, and DNA was read from 35. Of those, 27 belong to one family tree, five generations deep.',
      asides: [
        [
          'How do we know?',
          'Close relatives share long stretches of DNA. Comparing everyone with everyone else shows who was a parent, a child or a cousin.',
        ],
      ],
    },
    {
      title: 'One man, four women',
      text: 'The family begins with one man, who had children with four women.',
      asides: [
        ['What we don’t know', 'Whether he was with them at the same time or one after another.'],
      ],
    },
    {
      title: 'A place for each mother’s family',
      text: 'Where people were buried followed those first mothers. Everyone tested from two of the women’s families lay on the south side. Most from the other two lay on the north.',
      asides: [['What this may mean', 'These women were still remembered generations later.']],
    },
    {
      title: 'Where are the daughters?',
      text: 'Fourteen grown sons of the family were found, but no grown daughters. Two girls who died in childhood were there. Women may have joined their partner’s family, and been buried with them.',
    },
    {
      title: 'Sons by another father',
      text: 'Three men weren’t descended from the first man. Their mothers also had children with him or with men of his family. The researchers think they may have been accepted as sons.',
    },
    {
      title: 'Not only relatives',
      text: 'Eight of the people tested weren’t close relatives of the family. They may have been partners, adopted, or close in some other way.',
      asides: [['What we don’t know', 'Why they were buried here.']],
    },
    {
      title: 'What DNA can’t tell us',
      text: 'DNA shows who someone’s parents were, not who raised them or who they called family. Some researchers warn against reading family life from DNA alone. This is also just one tomb, and others may have worked differently.',
    },
  ],
  note: 'Each person’s date is a range, often wider than a generation. The order comes from the family tree.',
  sources: [
    {
      label: 'Fowler, Olalde and colleagues, Nature, 2022',
      href: 'https://doi.org/10.1038/s41586-021-04241-4',
    },
    {
      label: 'On the limits of DNA: Cveček, Raghavan and Bickle, 2026 (CC BY 4.0)',
      href: 'https://doi.org/10.1017/s0959774326100389',
    },
  ],
};
