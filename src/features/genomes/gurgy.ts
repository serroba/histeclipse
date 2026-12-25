/**
 * The story of the families buried at Gurgy (#2213), step by step, from the study that read their
 * DNA. The order is the family tree's: each person's date is a range wider than a generation.
 * What is worked out rather than seen is worded so, and what nobody knows is said beside it.
 */

import type { SiteStory } from './storyCard';

export const GURGY: SiteStory = {
  id: 'gurgy',
  places: [{ name: 'Gurgy Les Noisats, France', corner: [46, 2], short: 'Gurgy' }],
  year: -4699,
  next: 'winterborne-kingston',
  title: 'Seven generations at Gurgy',
  question: 'Whose family was buried here, and where did the daughters go?',
  steps: [
    {
      title: 'A cemetery by itself',
      text: 'About 6,700 years ago, farming people buried their dead at Gurgy, in what is now northern France. There were no great monuments and few grave goods. Archaeologists found 128 people, and DNA could be read across the genome for 94 of them.',
    },
    {
      title: 'One family, seven generations',
      text: 'The DNA links 64 of them in a single family tree, seven generations deep. A second, smaller tree links 12 more. The two families were distantly related.',
      asides: [
        [
          'How do we know?',
          'Close relatives share long stretches of DNA. Age and sex help show who was the parent and who was the child.',
        ],
      ],
    },
    {
      title: 'The man who was buried twice',
      text: '52 people in the tree descend from one man. Only his long bones were here, laid beside a woman. He was probably first buried somewhere else, and his family brought him with them.',
      asides: [
        [
          'What we don’t know',
          'No DNA could be read from the woman. She may have been his partner or a relative.',
        ],
      ],
    },
    {
      title: 'Where did the daughters go?',
      text: 'Among the children buried here, boys and girls are about equal: 19 and 18. Among the grown-up children of these families, there are 27 sons and only 6 daughters. Most daughters probably left to join other communities when they were about 15.',
    },
    {
      title: 'Women from elsewhere',
      text: 'Almost none of the mothers had parents buried here. Traces of strontium in teeth, which reflect where someone grew up, suggest that some of the women spent their childhoods in other places.',
      asides: [
        [
          'What we don’t know',
          'Where they came from. Many mothers are missing from the cemetery altogether.',
        ],
      ],
    },
    {
      title: 'Big families',
      text: 'Two couples had as many as six children who lived to adulthood. The researchers found no half-brothers or half-sisters, so having children with more than one partner seems to have been rare, or those children were buried elsewhere.',
    },
    {
      title: 'They arrived together, and moved on',
      text: 'Few children were buried among the first four generations, but most of those in the last three were children. The researchers think that a whole group arrived together, leaving earlier graves behind. About a century later, the living moved on.',
    },
    {
      title: 'What DNA can’t tell us',
      text: 'DNA shows who was biologically related. It can’t show who people counted as family, what they called each other, or what they believed. A cemetery may also leave out some of the people who lived there.',
    },
  ],
  note: 'The order comes from the family tree. Each person’s date is a range, often wider than a generation, so the dates alone cannot give it.',
  sources: [
    {
      label: 'Rivollat and colleagues, Nature, 2023 (CC BY 4.0)',
      href: 'https://doi.org/10.1038/s41586-023-06350-8',
    },
  ],
};
