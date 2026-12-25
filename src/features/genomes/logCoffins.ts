/**
 * The story of the log coffins of Pang Mapha (#2213): families laid to rest in caves. What the
 * coffins and their carvings meant is not known, and no living group is named as their descendants.
 */

import type { SiteStory } from './storyCard';

export const LOG_COFFINS: SiteStory = {
  id: 'log-coffins',
  places: [
    { name: 'Yappa Nhae 2, Thailand', corner: [18, 98], short: 'Yappa Nhae' },
    { name: 'Tham Lod cave, Thailand', corner: [18, 98], short: 'Tham Lod' },
  ],
  year: 330,
  next: 'gurgy',
  title: 'Coffins in the caves',
  question: 'Who was laid to rest in giant wooden coffins in Thailand’s caves?',
  steps: [
    {
      title: 'Caves full of coffins',
      text: 'In the forested hills of Pang Mapha, in north-western Thailand, more than 40 caves and rock shelters hold large wooden coffins. Many were raised on stilts.',
    },
    {
      title: 'One tree, one coffin',
      text: 'Each coffin was cut from a single teak tree. The ends were carved into different shapes.',
      asides: [
        [
          'What do the carvings mean?',
          'Nobody knows. They may show beliefs, a person’s standing, a carver’s skill, or which family a coffin belonged to.',
        ],
      ],
    },
    {
      title: 'Used for centuries',
      text: 'The coffins are between about 2,300 and 1,000 years old. No villages of the people who made them have been found, and looters have disturbed many of the caves. So little is known about how they lived.',
    },
    {
      title: 'Three kinds of ancestors',
      text: 'DNA has been read from 33 people from five sites. Some of their ancestors were hunter-gatherers of Southeast Asia. Most were related to early farmers from two great river valleys in China, the Yangtze and the Yellow River.',
    },
    {
      title: 'Different neighbours',
      text: 'People at Ban Chiang, in north-eastern Thailand, had no sign of the Yellow River ancestry. They also buried their dead differently, under their houses. The two regions seem to have had different connections.',
    },
    {
      title: 'Families in the caves',
      text: 'At Yappa Nhae, researchers found a parent and child, and a grandparent and grandchild. In another cave, Long Long Rak, two people who were probably brother or sister to each other shared one coffin.',
    },
    {
      title: 'Across the valleys',
      text: 'People at Yappa Nhae also had relatives in caves in another river valley, some about as close as cousins. The researchers think this was a large, well-connected community, and that family mattered in choosing where someone was laid to rest.',
    },
    {
      title: 'The hills today',
      text: 'Many different peoples live in these hills now. In this study, none stands out as closer to the people of the coffins than the others, and more people arrived later. After the study, the remains were returned to Thailand’s Fine Arts Department, and the Tham Lod community was told what had been found.',
      asides: [
        [
          'An earlier result',
          'A study of maternal lines alone had found two groups in northern Thailand to be the most similar.',
        ],
      ],
    },
  ],
  note: 'DNA from 33 people, compared with people from Long Long Rak studied earlier. Many remains had been moved, so it is often unclear who lay beside whom.',
  sources: [
    {
      label: 'Carlhoff and colleagues, Nature Communications, 2023',
      href: 'https://doi.org/10.1038/s41467-023-44328-2',
    },
  ],
};
