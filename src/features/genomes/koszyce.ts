/**
 * The story of the grave at Koszyce (#2213). Fifteen people lie there with wounds to the head: who
 * did it is not known, and a rite after death is not ruled out, so each study is told in its own
 * terms. The injuries and the children's ages are left out, and so is ancestry, which could turn
 * an open question into a tale of invaders.
 */

import type { SiteStory } from './storyCard';

export const KOSZYCE: SiteStory = {
  id: 'koszyce',
  places: [{ name: 'Koszyce-3, Poland', corner: [50, 20], short: 'Koszyce' }],
  year: -2869,
  next: 'mtwapa',
  title: 'A family buried with care',
  question: 'Who were the 15 people in one grave?',
  steps: [
    {
      title: 'One grave, fifteen people',
      text: 'In 2011, archaeologists near Koszyce, in southern Poland, found a grave almost 4,900 years old. It held 15 men, women and children. Researchers think all of them were killed.',
    },
    {
      title: 'An extended family',
      text: 'DNA showed that nearly all of them were related. There were four small families, mostly mothers and their children, within one larger family.',
    },
    {
      title: 'Laid to rest together',
      text: 'Someone buried them with care. A mother held her child. Brothers and sisters lay side by side. Pots, amber and flint tools were placed with them.',
      asides: [['What this may mean', 'Whoever buried them knew who belonged with whom.']],
    },
    {
      title: 'The missing fathers',
      text: 'Only one father was found with his partner and child. Most of the others weren’t in the grave. The researchers think they may have been away, and may have come back to bury their family.',
    },
    {
      title: 'The woman beside him',
      text: 'One woman wasn’t related to anyone there. She was buried close to a young man.',
      asides: [
        [
          'What we don’t know',
          'What they were to each other. The researchers think they may have been close in life.',
        ],
      ],
    },
    {
      title: 'Who did this?',
      text: 'Nobody knows. New people were arriving in the region around this time.',
      asides: [
        [
          'The team that studied their DNA',
          'thinks a conflict with them, or with another group, is possible.',
        ],
        [
          'A later study of the grave’s date',
          'found no evidence that the newcomers did it, and says the question is still open.',
        ],
      ],
    },
    {
      title: 'Was it a raid?',
      text: 'The DNA team thinks the family was probably attacked and captured. An earlier study of the injuries couldn’t rule out a ritual, or even that the blows came after death.',
    },
    {
      title: 'What DNA can’t tell us',
      text: 'DNA shows how these people were related. It can’t say how they died, or why. The way they were buried shows that someone cared for them.',
    },
  ],
  note: 'Each person’s date is a range. The grave’s own date comes from comparing all of them.',
  sources: [
    {
      label: 'Schroeder and colleagues, PNAS, 2019',
      href: 'https://doi.org/10.1073/pnas.1820210116',
    },
    {
      label: 'On the date: Włodarczak and colleagues, 2021',
      href: 'https://doi.org/10.14746/bps.2021.25.6',
    },
    {
      label: 'On the injuries: Konopka and colleagues, 2016',
      href: 'https://doi.org/10.1515/anre-2016-0006',
    },
  ],
};
