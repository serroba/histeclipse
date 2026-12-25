/**
 * The story of the tomb at Frälsegården (#2213), and of the plague found there. Whether it killed
 * is disputed, so the study that found it, the commentary on it and a study of plague
 * at Lake Baikal are each told in their own terms, and all three are credited.
 */

import type { SiteStory } from './storyCard';

export const FRALSEGARDEN: SiteStory = {
  id: 'fralsegarden',
  places: [{ name: 'Frälsegården, Sweden', corner: [58, 12], short: 'Frälsegården' }],
  year: -2999,
  next: 'hazleton-north',
  title: 'A family tomb and an ancient plague',
  question: 'Did a disease end this community?',
  steps: [
    {
      title: 'A tomb of great stones',
      text: 'About 5,000 years ago, farmers at Frälsegården, in what is now southern Sweden, laid their dead in a chamber built of great stones. About 78 people were buried there. DNA was read from 54 of them.',
    },
    {
      title: 'Six generations',
      text: 'Most of the people tested belong to one family tree, six generations deep. The skull of one of its first fathers lay under a limestone slab, beside the skulls of his son and his son’s partner.',
    },
    {
      title: 'A sister who moved',
      text: 'One woman was buried here, but her two brothers lie in another tomb 8 km away. She had seven grandchildren in this family. Nearly all the mothers in the tree came from other families.',
    },
    {
      title: 'Traces of plague',
      text: '13 of the 47 people tested from this time carried plague bacteria. The researchers think the infections came in three separate waves within about 120 years.',
      asides: [
        [
          'How do we know?',
          'When someone dies with an infection in their blood, traces of its DNA can survive in their teeth and bones.',
        ],
      ],
    },
    {
      title: 'Not the Black Death',
      text: 'This was a much older form of the same bacterium. It lacked a gene that later helped plague spread through fleas, so the illness was probably different from the Black Death.',
    },
    {
      title: 'Was it deadly? Researchers disagree',
      text: 'There’s no clear sign here of a sudden wave of deaths.',
      asides: [
        [
          'The team that found it',
          'thinks it may have been deadly. In one branch of the family, everyone tested in the fourth generation carried it. They think plague could have helped end this farming society.',
        ],
        [
          'Another team',
          'thinks it was mostly a stomach illness, caught from contaminated food, that killed only some people.',
        ],
        [
          'Far away, in Siberia,',
          'another study found an even older form of plague that does seem to have killed, especially children.',
        ],
      ],
    },
    {
      title: 'After the farmers',
      text: 'Around this time, many farming communities in northern Europe shrank, and people stopped building great stone tombs. Centuries later, people with different ancestors buried some of their dead in this same chamber.',
      asides: [
        [
          'What we don’t know',
          'Why the farmers declined. Failing harvests are another possible cause.',
        ],
      ],
    },
    {
      title: 'What DNA can’t tell us',
      text: 'Finding a disease isn’t the same as finding what someone died of. DNA can’t show how ill these people felt, or how they understood what was happening. Someone in the community was still there to bury them.',
    },
  ],
  note: 'Each person’s date is a range, often wider than a generation. The order comes from the family tree.',
  sources: [
    {
      label: 'Seersholm and colleagues, Nature, 2024 (CC BY 4.0)',
      href: 'https://doi.org/10.1038/s41586-024-07651-2',
    },
    {
      label: 'The other view: Oumarou Hama and colleagues, 2026',
      href: 'https://doi.org/10.1002/ajpa.70200',
    },
    {
      label: 'Plague in Siberia: Macleod and colleagues, Nature, 2026',
      href: 'https://doi.org/10.1038/s41586-026-10540-5',
    },
  ],
};
