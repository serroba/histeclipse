/**
 * The story of Kulubnarti (#2213): two cemeteries, used at once, whose people led unequal lives but
 * were not two peoples. Why they were buried apart is left open, as the study leaves it.
 */

import type { SiteStory } from './storyCard';

export const KULUBNARTI: SiteStory = {
  id: 'kulubnarti',
  places: [
    { name: 'Kulubnarti 21-S-46, Sudan', corner: [20, 30], short: 'the island cemetery' },
    { name: 'Kulubnarti 21-R-2, Sudan', corner: [20, 30], short: 'the mainland cemetery' },
  ],
  year: 800,
  next: 'la-caleta',
  title: 'Two cemeteries on the Nile',
  question: 'Why did one community on the Nile have two cemeteries?',
  steps: [
    {
      title: 'The belly of rock',
      text: 'Kulubnarti lies on the Nile in northern Sudan. The land here is so harsh that it is called Batn el Hajar, the “belly of rock”. From about 650 to 1000 CE, a small community of Christian Nubians buried their dead here.',
    },
    {
      title: 'Two places for the dead',
      text: 'One cemetery was on an island, the other on the mainland, about a kilometre away. The graves looked alike. Most people were wrapped in a shroud and buried with few belongings. Radiocarbon dates show that both cemeteries were in use at the same time.',
    },
    {
      title: 'Unequal lives',
      text: 'Bones and teeth from the island cemetery show more signs of illness and hardship in childhood. More of the young children buried there had died before the age of eight.',
      asides: [
        [
          'After childhood',
          'The difference was small. It was the early years that were so much harder.',
        ],
      ],
    },
    {
      title: 'Were they outsiders?',
      text: 'Some researchers thought the island cemetery held poorer people, who worked for the landowners buried on the mainland. Others wondered if they had come from somewhere else, as migrants, refugees or enslaved people.',
    },
    {
      title: 'One community',
      text: 'DNA from 66 people gives no sign that they were outsiders. People in both cemeteries had the same mix of ancestry. Seven pairs of relatives were split between the two.',
      asides: [
        [
          'Closest family',
          'Parents, children, brothers and sisters were found together, in the same cemetery. The relatives buried apart were more distant.',
        ],
      ],
    },
    {
      title: 'People of the Nile',
      text: 'A little under half of their ancestry was like that of people who live further up the Nile today. The rest was like that of people in the ancient Middle East, and probably came through Egypt. The two mixed over about 1,000 years.',
      asides: [
        [
          'Women on the move',
          'More of the ancestry from the north came through women. Perhaps women moved here to marry, but that is only a suggestion.',
        ],
      ],
    },
    {
      title: 'So why two cemeteries?',
      text: 'Nobody knows for certain. It may have been about wealth or standing. Or it may have been a custom, such as burying people who weren’t baptised, or who had certain illnesses, apart from the others.',
    },
    {
      title: 'The people who live here now',
      text: 'In 1979, people living nearby said these weren’t their ancestors, but they still buried their own dead in the mainland cemetery. They agreed to the dig, and the archaeologists left the Muslim graves alone. DNA suggests that Nubians today also descend from people who arrived later.',
    },
  ],
  note: 'DNA from 66 people, radiocarbon dates from 29 of them, and earlier studies of the bones, teeth and graves. The dig was licensed by Sudan’s antiquities service.',
  sources: [
    {
      label: 'Sirak and colleagues, Nature Communications, 2021',
      href: 'https://doi.org/10.1038/s41467-021-27356-8',
    },
  ],
};
