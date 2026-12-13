/**
 * The flowers as passages for search (#1599): one for the story, opening it where the Jurassic
 * claims were, and one for each find, so a search for Archaefructus, the first eudicot pollen or
 * "the first flowers" finds it and opens it at its moment, the layer on, the globe turned to where
 * the plates had it, and its card open. Each find's text is its card's: its name, where it is
 * placed, when it lived and what it is, in its paper's words. A find is a passage of the animal
 * kind, as the feathered finds are: its place is where the plates had it, so "what is written
 * about here" (`text/nearby.ts`), which knows only today's places, leaves it out.
 */

import type { StoryFinds } from '../../data/storyFinds';
import { plainText } from '../../sources/cite';
import type { Passage } from '../../text/passages';
import { findAnchor } from '../../ui/storyFinds';
import { BEGINNINGS, FLOWER_FINDS, KINDS, type FlowerFind } from './finds';

/** Where the story opens: the Jurassic claims of northern China, as the plates had them then. */
const STORY_VIEW = 'layers=flowers&ma=170&scale=all&cam=43,124,2.2';

/** The years the finds cover, astronomical: the oldest claim, 174 million years ago, to the youngest. */
const STORY_YEARS = { from: -174_000_000, to: -66_000_000 };

/** A find as a passage, or null if the places file has no place for it. */
function findPassage(data: StoryFinds, find: FlowerFind): Passage | null {
  const site = data.sites.find((candidate) => candidate.id === find.id);
  if (site === undefined) return null;
  return {
    id: `flower:${find.id}`,
    kind: 'find',
    title: `${find.name}: a flowering-plant find`,
    text: plainText([`${find.name}. ${find.placed}.`, find.when.text, find.what.text].join(' ')),
    sources: [...new Set([...find.when.sources, ...find.what.sources])],
    anchors: [findAnchor(data, site, 'flowers', `flower:${find.id}`)],
  };
}

/** The story as a passage: what it shows, and when flowering plants began, as argued. */
function storyPassage(): Passage {
  return {
    id: 'story:flowers',
    kind: 'story',
    title: 'Flowers: how flowering plants arose, from the first pollen to the first grasses',
    text: plainText(
      [
        'Finds of flowering plants, and claims of them, from the Jurassic flowers argued in China to the first grasses at the end of the Cretaceous, marked in deep time where the plates had them when they lived; each find’s card says what its paper says, and what is argued.',
        `The finds are ${Object.values(KINDS).join(', ').toLowerCase()}.`,
        'When and where flowering plants began, as argued:',
        ...BEGINNINGS.map((claim) => claim.text),
      ].join(' '),
    ),
    sources: [...new Set(BEGINNINGS.flatMap((claim) => claim.sources))],
    anchors: [
      {
        body: 'earth',
        // Where the plates had the Jurassic claims, not a place of today's map.
        at: [43, 124],
        // The years the finds cover, astronomical: what is written about a place today is not.
        when: [STORY_YEARS.from, STORY_YEARS.to],
        label: 'The Jurassic claims',
        view: STORY_VIEW,
      },
    ],
  };
}

/** The story, then each find with a place, in the story's order. */
export function flowerPassages(data: StoryFinds): Passage[] {
  return [
    storyPassage(),
    ...FLOWER_FINDS.flatMap((find) => {
      const passage = findPassage(data, find);
      return passage === null ? [] : [passage];
    }),
  ];
}
