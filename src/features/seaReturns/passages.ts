/**
 * Back to the water as passages for search (#1753): one for the story, opening it at Maiacetus's
 * shore, and one for each find, so a search for Pakicetus, an ichthyosaur with an embryo or "the
 * walking whale" finds it and opens it at its moment, the layer on, the globe turned to where the
 * plates had it, and its card open. Each find's text is its card's: its name, the animal, how far
 * back to the sea it went, when it lived and what it keeps, in its paper's words. A find is a
 * passage of the find kind, as the other stories' are: its place is where the plates had it, so
 * "what is written about here" (`text/nearby.ts`), which knows only today's places, leaves it out.
 */

import type { StoryFinds } from '../../data/storyFinds';
import { plainText } from '../../sources/cite';
import type { Passage } from '../../text/passages';
import { findAnchor } from '../../ui/storyFinds';
import { SEA_FINDS, type SeaFind } from './finds';
import { SHOWN } from './notes';
import { STAGES } from './stages';
import { seaStageName } from './view';

/** Where the story opens: Maiacetus's shore, about 47.5 million years ago, as the plates had it. */
const STORY_VIEW = 'layers=seaReturns&ma=47.5&scale=all&cam=10,65,2.4';

/**
 * The years the finds cover, astronomical: the Flowerdalen bones, about 249.9 million years ago,
 * to Thalassocnus, about 7 million.
 */
const STORY_YEARS = { from: -249_900_000, to: -7_000_000 };

/** A find as a passage, or null if the places file has no place for it. */
function findPassage(data: StoryFinds, find: SeaFind): Passage | null {
  const site = data.sites.find((candidate) => candidate.id === find.id);
  if (site === undefined) return null;
  return {
    id: `seareturn:${find.id}`,
    kind: 'find',
    title: `${find.name}: a find of the animals that went back to the sea`,
    text: plainText(
      [`${find.name}. ${find.animal}. ${seaStageName(find)}.`, find.when.text, find.what.text].join(
        ' ',
      ),
    ),
    sources: [...new Set([...find.when.sources, ...find.what.sources])],
    anchors: [findAnchor(data, site, 'seaReturns', `seareturn:${find.id}`)],
  };
}

/** The story as a passage: what it shows, its stages, and what the returns share. */
function storyPassage(): Passage {
  return {
    id: 'story:seaReturns',
    kind: 'story',
    title: 'Back to the water: four-limbed animals that returned to the sea',
    text: plainText(
      [
        'Reptiles, mammals and birds that went back to the sea, each return its own: the ichthyosaurs, sauropterygians, mosasaurs, sea crocodiles and sea turtles, the whales, sea cows, seals, desmostylians and a sloth, and the penguins and toothed diving birds, from 250 to 7 million years ago, marked in deep time where the plates had them and coloured by how far back to the sea each went; each find’s card says what its paper says, and what is argued.',
        `How far back to the sea: ${STAGES.map((stage) => stage.name)
          .join(', ')
          .toLowerCase()}.`,
        ...SHOWN.map((claim) => claim.text),
      ].join(' '),
    ),
    sources: [...new Set(SHOWN.flatMap((claim) => claim.sources))],
    anchors: [
      {
        body: 'earth',
        // Where the plates had Maiacetus's shore, not a place of today's map.
        at: [10, 65],
        // The years the finds cover, astronomical: what is written about a place today is not.
        when: [STORY_YEARS.from, STORY_YEARS.to],
        label: 'Maiacetus’s shore',
        view: STORY_VIEW,
      },
    ],
  };
}

/** The story, then each find with a place, in the story's order. */
export function seaPassages(data: StoryFinds): Passage[] {
  return [
    storyPassage(),
    ...SEA_FINDS.flatMap((find) => {
      const passage = findPassage(data, find);
      return passage === null ? [] : [passage];
    }),
  ];
}
