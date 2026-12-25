/**
 * The story of Çatalhöyük (#2213): who was buried beneath whose floor, and how the answer changed
 * as more people's DNA was read. The burials of babies are told plainly and gently. Whether women
 * ruled is left open, as the study leaves it.
 */

import type { SiteStory } from './storyCard';

export const CATALHOYUK: SiteStory = {
  id: 'catalhoyuk',
  places: [{ name: 'Çatalhöyük, Turkey', corner: [36, 32], short: 'Çatalhöyük' }],
  year: -6549,
  next: 'roopkund',
  title: 'The dead beneath the floor',
  question: 'Who was buried beneath your floor?',
  steps: [
    {
      title: 'A town of houses',
      text: 'Çatalhöyük was a large settlement for its time. For more than 1,000 years its people farmed, kept animals and painted their walls. No palace or temple has been found, only houses.',
    },
    {
      title: 'Living above the dead',
      text: 'People buried their dead under the floors of houses they were still living in. Many were babies and children.',
      asides: [
        [
          'Why we know more about the children',
          'Their DNA survived better than the adults’ did. The researchers think some adults’ bodies were treated differently before burial.',
        ],
      ],
    },
    {
      title: 'At first, mostly family',
      text: 'In the early centuries, people buried in the same house were often close relatives: parents and children, brothers and sisters, or cousins.',
    },
    {
      title: 'Later, often not',
      text: 'As time went on, that changed. In later houses, people buried together were often not related, even the children.',
    },
    {
      title: 'Not related, but fed alike',
      text: 'Babies buried in the same house had similar diets, even when they weren’t related. The researchers suggest some children may have been fostered.',
      asides: [['What we don’t know', 'Whether they really lived together in that house.']],
    },
    {
      title: 'Through the mothers',
      text: 'When people in a house were related, the link ran more often through mothers than fathers. That stayed true for about 1,000 years. Girls were also buried with gifts, such as beads, more often than boys.',
      asides: [['Elsewhere', 'At Gurgy, in France, families were linked through fathers.']],
    },
    {
      title: 'Did women rule?',
      text: 'Figures of women found here led some to imagine a Mother Goddess, or a town ruled by women. DNA can’t show either. It shows that mothers’ families mattered in where people were buried.',
    },
    {
      title: 'An answer that changed',
      text: 'In 2019, a study of 10 people found no links through mothers. In 2021, a study of 14 found few relatives. With 131 people, a pattern appeared. More DNA could change the answer again.',
    },
  ],
  note: 'DNA from 131 people buried at Çatalhöyük between about 7100 and 5950 BCE. Many dates come from the layer a person was found in, so they are ranges.',
  sources: [
    {
      label: 'Yüncü and colleagues, Science, 2025',
      href: 'https://doi.org/10.1126/science.adr2915',
    },
    {
      label: 'Its preprint, free to read, 2024',
      href: 'https://doi.org/10.1101/2024.06.23.600259',
    },
    {
      label: 'Yaka and colleagues, Current Biology, 2021',
      href: 'https://doi.org/10.1016/j.cub.2021.03.050',
    },
    {
      label: 'Chyleński and colleagues, Genes, 2019',
      href: 'https://doi.org/10.3390/genes10030207',
    },
  ],
};
