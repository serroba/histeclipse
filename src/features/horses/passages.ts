/**
 * Horses, not a straight line, as passages for search (#1772): one for the story, opening it at
 * Messel, about 47.6 million years ago, where the mare and her unborn foal lay, and one for each
 * find, so a search for Eohippus, Hipparion, Botai or "horse domestication" finds it and opens it
 * at its moment, the layer on, the globe turned to where the plates had it, and its card open.
 * Each find's text is its card's: its name, the animal, its key stage, when it lived and what it
 * keeps, in its papers' words. A find is a passage of the find kind, as the other stories' are: its
 * place is where the plates had it, so "what is written about here" (`text/nearby.ts`), which
 * knows only today's places, leaves it out.
 */

import type { StoryFinds } from '../../data/storyFinds';
import { plainText } from '../../sources/cite';
import type { Passage } from '../../text/passages';
import { findAnchor } from '../../ui/storyFinds';
import { HORSE_FINDS, type HorseFind } from './finds';
import { SHOWN } from './notes';
import { STAGES, stageLine } from './stages';

/** Where the story opens: Messel, about 47.6 million years ago, as the plates had it. */
const STORY_VIEW = 'layers=horses&ma=47.64&scale=all&cam=4.8,47.2,2.4';

/**
 * The years the finds cover, astronomical: the PETM, about 56 million years ago, to the horses of
 * the Plains in the 17th century.
 */
const STORY_YEARS = { from: -56_000_000, to: 1650 };

/** A find as a passage, or null if the places file has no place for it. */
function findPassage(data: StoryFinds, find: HorseFind): Passage | null {
  const site = data.sites.find((candidate) => candidate.id === find.id);
  if (site === undefined) return null;
  return {
    id: `horse:${find.id}`,
    kind: 'find',
    title: `${find.name}: a find of the horses`,
    text: plainText(
      [
        `${find.name}. ${find.animal}. Toes and teeth: ${stageLine(find)}.`,
        find.when.text,
        find.what.text,
      ].join(' '),
    ),
    sources: [...new Set([...find.when.sources, ...find.what.sources])],
    anchors: [findAnchor(data, site, 'horses', `horse:${find.id}`)],
  };
}

/** The story as a passage: what it shows, its key, and what the finds show. */
function storyPassage(): Passage {
  return {
    id: 'story:horses',
    kind: 'story',
    title: 'Horses, not a straight line: from the PETM to today',
    text: plainText(
      [
        'The horse family as a bush, not a ladder, find by find, from the early horse-like perissodactyls of the PETM, about 56 million years ago, through the Messel mare and her unborn foal, the three-toed browsers, the high-crowned equines and the three-toed hipparionines, the first Equus at Hagerman and in Europe, to horse DNA in frozen soil after the last bones, Botai, today’s domestic horses and their return to the Americas with people, marked in deep time where the plates had them and coloured by their toes and tooth crowns; each find’s card says what its papers say, and what is argued.',
        `The key: ${STAGES.map((stage) => stage.name)
          .join(', ')
          .toLowerCase()}.`,
        ...SHOWN.map((claim) => claim.text),
      ].join(' '),
    ),
    sources: [...new Set(SHOWN.flatMap((claim) => claim.sources))],
    anchors: [
      {
        body: 'earth',
        // Where the plates had Messel, not a place of today's map.
        at: [4.8, 47.2],
        // The years the finds cover, astronomical: what is written about a place today is not.
        when: [STORY_YEARS.from, STORY_YEARS.to],
        label: 'Messel, Germany',
        view: STORY_VIEW,
      },
    ],
  };
}

/** The story, then each find with a place, in the story's order. */
export function horsePassages(data: StoryFinds): Passage[] {
  return [
    storyPassage(),
    ...HORSE_FINDS.flatMap((find) => {
      const passage = findPassage(data, find);
      return passage === null ? [] : [passage];
    }),
  ];
}
