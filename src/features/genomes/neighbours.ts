/**
 * The story of two neighbouring cemeteries near Vienna (#2213), from the study that read their DNA
 * and its supplement. It names the Avars as the newcomers of 567–568 and their realm, and calls
 * neither community Avar by descent: ancestry is not identity, and its last card says so.
 */

import type { SiteStory } from './storyCard';

export const NEIGHBOURS: SiteStory = {
  id: 'avar-neighbours',
  places: [
    { name: 'Leobersdorf, Austria', corner: [46, 16], short: 'Leobersdorf' },
    { name: 'Mödling-An der Goldenen Stiege, Austria', corner: [48, 16], short: 'Mödling' },
  ],
  year: 730,
  next: 'fralsegarden',
  title: 'Neighbours with different ancestors',
  question: 'They lived alike, so why did their families stay apart?',
  steps: [
    {
      title: 'Two cemeteries, one way of life',
      text: 'About 1,300 years ago, two communities buried their dead about 18 km apart, south of today’s Vienna. We call them by the towns there now: Leobersdorf and Mödling. Men in both places wore very similar belts, some decorated with griffins.',
    },
    {
      title: 'A long journey, generations before',
      text: 'In 567–568 CE, people known as the Avars came to central Europe from the steppes of Asia. They ruled over people of many origins. By the time of these cemeteries, written sources mention only Avars in their realm.',
    },
    {
      title: 'Different ancestors',
      text: 'DNA was read from more than 600 people. At Leobersdorf, about 70% of people’s ancestry, on average, traces back to eastern Asia. At Mödling it was less than 5%, and most ancestry was European.',
      asides: [
        [
          'How do we know?',
          'Researchers compare each person’s DNA with that of people who lived earlier in many regions.',
        ],
      ],
    },
    {
      title: 'Not rulers and ruled',
      text: 'It would be easy to guess that one community ruled the other. The graves don’t suggest it: signs of high status are about as common in both. There were few weapons, and few signs of injury.',
    },
    {
      title: 'Sons stayed, daughters left',
      text: 'In both places, over 90% of people had relatives in the same cemetery. Most of the mothers came from somewhere else, and most daughters seem to have left to marry.',
    },
    {
      title: 'Partners from further away',
      text: 'The two communities rarely had children together. Leobersdorf had closer family ties with places almost 400 km to the east. Mödling’s were with another community nearby. This went on for about six generations.',
      asides: [
        [
          'What we don’t know',
          'Why. The researchers think both chose partners through their own networks of families.',
        ],
      ],
    },
    {
      title: 'The last graves',
      text: 'Most people in the last generation buried here were children. The adults had probably moved away, perhaps when the Franks conquered the region in the 790s.',
      asides: [
        [
          'What we don’t know',
          'What became of the families from Leobersdorf. Their eastern Asian ancestry is no longer seen in this area later on.',
        ],
      ],
    },
    {
      title: 'What DNA can’t tell us',
      text: 'Ancestry isn’t identity. DNA can’t show what these people called themselves, what languages they spoke, or whether they felt different from their neighbours. Both communities lived in the Avar realm and shared its way of life.',
    },
  ],
  note: 'The list of genomes gives everyone here the same dates, 650–800 CE. The generations come from the family trees.',
  sources: [
    {
      label: 'Wang and colleagues, Nature, 2025 (CC BY 4.0)',
      href: 'https://doi.org/10.1038/s41586-024-08418-5',
    },
  ],
};
