/**
 * The story of Mtwapa, on the Swahili coast (#2213). "Persian or African?" has long been a loaded
 * question there, so the story says how old the mixing was, that the townspeople were not
 * newcomers, and what DNA cannot say about the couples behind it.
 */

import type { SiteStory } from './storyCard';

export const MTWAPA: SiteStory = {
  id: 'mtwapa',
  places: [{ name: 'Mtwapa, Kenya', corner: [-4, 38], short: 'Mtwapa' }],
  year: 1500,
  next: 'catalhoyuk',
  title: 'A Swahili town and its families',
  question: 'Where did the families of a Swahili town come from?',
  steps: [
    {
      title: 'A stone town by a creek',
      text: 'Mtwapa stood on a creek north of today’s Mombasa. It had at least 64 houses and five mosques. People there ate fish and shellfish, worked iron and used beads and glass from across the Indian Ocean. The town was abandoned around 1750.',
    },
    {
      title: 'Carried by the monsoon',
      text: 'For half the year the winds brought ships from Arabia and India to East Africa. For the other half they carried them home. The coast’s towns grew on that trade, and shared a language, Swahili, and a religion, Islam.',
    },
    {
      title: 'A story people already told',
      text: 'Swahili tradition says some towns were founded by the Shirazi, people from Persia, now Iran. The story was written down in the 1500s.',
      asides: [
        [
          'Why it matters',
          'Colonial-era archaeologists used stories like this to credit the towns to outsiders. Later research showed how African they were, from their pottery to their language.',
        ],
      ],
    },
    {
      title: 'Two sides of the family',
      text: 'DNA from Mtwapa’s graves shows both. On average, a little over half of these people’s ancestry was African. Most of the rest was like that of people in Iran today, with a smaller part like that of people in India.',
    },
    {
      title: 'African mothers, Persian fathers',
      text: 'The DNA passed down by mothers was almost all African. The DNA passed down by fathers was mostly from Asia.',
      asides: [
        ['What that means', 'These were distant ancestors, not necessarily anyone’s own parents.'],
      ],
    },
    {
      title: 'Before the town',
      text: 'The families had begun mixing by about 1000 CE, before Mtwapa was a town. So the people buried here weren’t newcomers. They came from families that had been on the coast for generations.',
    },
    {
      title: 'What language did the children speak?',
      text: 'Swahili is an African language with many borrowed words. The researchers think the children of these families kept their mothers’ language. Their best guess is that Persian traders married into leading local families.',
      asides: [['What DNA can’t say', 'How these couples met, or whether the women had a choice.']],
    },
    {
      title: 'Who is missing?',
      text: 'These graves belonged to the town’s better-off families, so poorer people may have had a different history. Swahili people today vary too: some have a lot of ancestry like that of the people buried here, others only a little.',
    },
  ],
  note: 'DNA from people buried at Mtwapa between about 1250 and 1750. Dates may be a little too old, because people who eat a lot of seafood can seem older in radiocarbon dating. The remains were reburied, except for one person’s, which are kept by the National Museums of Kenya.',
  sources: [
    {
      label: 'Brielle and colleagues, Nature, 2023',
      href: 'https://doi.org/10.1038/s41586-023-05754-w',
    },
    {
      label: 'By two of its authors: Kusimba and Reich, The Conversation, 2023',
      href: 'https://doi.org/10.64628/aai.skhdcfdq9',
    },
  ],
};
