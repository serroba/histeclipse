/**
 * The story of Roopkund Lake (#2213): people who died there about a thousand years apart, so its
 * end leads to each group in its own time. The pilgrimage to Nanda Devi is a living tradition: its
 * legend is told as a legend, and nothing here says that DNA disproves it.
 */

import type { SiteStory } from './storyCard';

export const ROOPKUND: SiteStory = {
  id: 'roopkund',
  places: [{ name: 'Roopkund, India', corner: [30, 78], short: 'Roopkund' }],
  year: 800,
  meetAt: [800, 1800],
  next: 'kulubnarti',
  title: 'Strangers at a mountain lake',
  question: 'Why did hundreds of people die at a lake in the Himalayas?',
  steps: [
    {
      title: 'A lake above the clouds',
      text: 'Roopkund is a small lake in the Himalayas, more than 5,000 metres up. The remains of several hundred people lie scattered around it. No major trade route passes here.',
    },
    {
      title: 'The stories people told',
      text: 'A local legend tells of a king and queen on a pilgrimage to the shrine of the goddess Nanda Devi. They angered her by celebrating on the way, and she struck them down. Others imagined an army, merchants caught in a storm, or a disease.',
    },
    {
      title: 'Not all at once',
      text: 'Many people thought everyone died in a single disaster. But the remains of 37 people have been dated, and they fall into two groups, about 1,000 years apart.',
    },
    {
      title: 'The first group',
      text: 'The earlier people died around 800 CE. Their ancestry was like that of people across South Asia today, and it was varied. They didn’t come from one community, and may not all have died at the same time.',
      asides: [
        [
          'One possible reason',
          'A pilgrimage to Nanda Devi still passes this way. The researchers think some of them may have died on an early one.',
        ],
      ],
    },
    {
      title: 'The second group',
      text: 'The later people died within the last few centuries. Of the 15 studied, 14 had ancestry most like that of people in Greece and Crete today. One had ancestry from Southeast Asia.',
      asides: [
        [
          'What that means',
          'They probably came from somewhere in the eastern Mediterranean, not necessarily from Crete.',
        ],
      ],
    },
    {
      title: 'An army, a family, a disease?',
      text: 'There were both women and men, so an army is unlikely. No close relatives were found among the 38 people tested. No trace of disease was found either, but it could have been missed.',
      asides: [
        [
          'And the storm?',
          'Three people had head injuries that a violent hailstorm might explain. So might other things.',
        ],
      ],
    },
    {
      title: 'Why were they here?',
      text: 'Nobody knows what brought people from the Mediterranean to this lake. The researchers suggest searching old records for a group of travellers who never came home.',
    },
    {
      title: 'Most are still unknown',
      text: 'DNA has been read from 38 people, out of several hundred. Rockslides and visitors have moved the bones, and many objects have been taken. There may be more to this story.',
    },
  ],
  note: 'DNA and radiocarbon dates from bones kept by the Anthropological Survey of India. The later dates are broad, from the 1600s to the 1900s.',
  sources: [
    {
      label: 'Harney and colleagues, Nature Communications, 2019',
      href: 'https://doi.org/10.1038/s41467-019-11357-9',
    },
  ],
};
