/**
 * The story of La Caleta (#2213): the people of the Caribbean before Europeans came. How many they
 * were is disputed, so the study's low figure stands beside the higher ones, and beside what the
 * study says of colonisation. Their descendants are living people, and the last card says so.
 */

import type { SiteStory } from './storyCard';

export const LA_CALETA: SiteStory = {
  id: 'la-caleta',
  places: [{ name: 'La Caleta, Dominican Republic', corner: [18, -70], short: 'La Caleta' }],
  year: 1100,
  next: 'log-coffins',
  title: 'Cousins across the sea',
  question: 'Who lived in the Caribbean before Columbus?',
  steps: [
    {
      title: 'A village by the sea',
      text: 'La Caleta is on the south coast of the Dominican Republic, near Santo Domingo. People lived here for many centuries, and buried their dead here too. Most of the people in this story lived between about 700 and 1500 CE.',
    },
    {
      title: 'The first islanders',
      text: 'People first reached the large islands of the Caribbean about 6,000 years ago. They came from Central or South America. Exactly where they set out from is still unknown.',
    },
    {
      title: 'A second arrival',
      text: 'Later, farmers who made pottery came by sea from the north-east of South America. They moved from island to island, and reached the larger islands at least 1,700 years ago. The people of La Caleta descended mostly from them.',
      asides: [
        [
          'And the first islanders?',
          'In most places little of their ancestry remained. In western Cuba, their descendants lived on for more than 2,500 years with little mixing.',
        ],
      ],
    },
    {
      title: 'Family all around',
      text: 'DNA has been read from 63 people at La Caleta. For 37 of them, at least one close relative was found too.',
    },
    {
      title: 'Along the coast',
      text: 'One man buried here was closely related to a father and son buried about 75 kilometres away. Families were spread between villages, and people travelled.',
      asides: [
        [
          'How close?',
          'To one of the two, he was as close as a grandfather, an uncle or a half-brother.',
        ],
      ],
    },
    {
      title: 'Across the sea',
      text: 'Among people buried on different Caribbean islands, researchers found 19 pairs of distant cousins. Pottery styles changed over the centuries, but the people making them were largely the same. Ideas travelled between islands that were already connected.',
    },
    {
      title: 'How many people?',
      text: 'This is disputed. Some estimates for the island shared today by Haiti and the Dominican Republic run to hundreds of thousands of people, or even millions, before Europeans came. The DNA researchers think there were far fewer.',
      asides: [
        [
          'What this doesn’t change',
          'The same researchers say the devastation is beyond dispute: Europeans took the land and systematically killed Indigenous people.',
        ],
      ],
    },
    {
      title: 'Still here',
      text: 'Many people in the Caribbean today have Indigenous ancestors, along with African and European ones. The researchers discussed their results with Indigenous communities before publishing. They stress that DNA alone can’t say who someone is.',
    },
  ],
  note: 'DNA from 174 people across the Caribbean and Venezuela, studied together with 89 published earlier. The Museo del Hombre Dominicano gave permission for the people from the Dominican Republic.',
  sources: [
    {
      label: 'Fernandes, Sirak and colleagues, Nature, 2021',
      href: 'https://doi.org/10.1038/s41586-020-03053-2',
    },
  ],
};
