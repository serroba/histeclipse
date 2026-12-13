/**
 * First animals as passages for search (#1757): one for the story, opening it at Dickinsonia's
 * Nilpena, and one for each find, so a search for Charnia, the Burgess Shale or "the oldest guts"
 * finds it and opens it at its moment, the layer on, the globe turned to where the plates had it,
 * and its card open. Each find's text is its card's: its name, the animal, its body plan, when it
 * lived and what it keeps, in its paper's words. A find is a passage of the find kind, as the
 * other stories' are: its place is where the plates had it, so "what is written about here"
 * (`text/nearby.ts`), which knows only today's places, leaves it out.
 */

import type { StoryFinds } from '../../data/storyFinds';
import { plainText } from '../../sources/cite';
import type { Passage } from '../../text/passages';
import { findAnchor } from '../../ui/storyFinds';
import { ANIMAL_FINDS, type AnimalFind } from './finds';
import { SHOWN } from './notes';
import { STAGES } from './stages';
import { bodyStageName } from './view';

/**
 * Where the story opens: Nilpena, about 554.5 million years ago, as the plates had it, on all of
 * Earth's history, since the 540 Myr span does not reach it.
 */
const STORY_VIEW = 'layers=firstAnimals&ma=554.5&scale=eons&cam=4,113,2.4';

/**
 * The years the finds cover, astronomical: the Weng'an embryo-like fossils, about 609 million
 * years ago, to Marble Canyon, about 501.8 million.
 */
const STORY_YEARS = { from: -609_000_000, to: -501_800_000 };

/** A find as a passage, or null if the places file has no place for it. */
function findPassage(data: StoryFinds, find: AnimalFind): Passage | null {
  const site = data.sites.find((candidate) => candidate.id === find.id);
  if (site === undefined) return null;
  return {
    id: `firstanimal:${find.id}`,
    kind: 'find',
    title: `${find.name}: a find of the first animals`,
    text: plainText(
      [
        `${find.name}. ${find.animal}. ${bodyStageName(find)}.`,
        find.when.text,
        find.what.text,
      ].join(' '),
    ),
    sources: [...new Set([...find.when.sources, ...find.what.sources])],
    anchors: [findAnchor(data, site, 'firstAnimals', `firstanimal:${find.id}`)],
  };
}

/** The story as a passage: what it shows, its body plans, and what the finds show. */
function storyPassage(): Passage {
  return {
    id: 'story:firstAnimals',
    kind: 'story',
    title: 'First animals: from the Ediacaran to the Cambrian explosion',
    text: plainText(
      [
        'The first animals, find by find, from the Weng’an embryo-like fossils and the fronds of Mistaken Point and Charnwood, through Dickinsonia, Kimberella, the first shells and burrows and the base of the Cambrian, to the Cambrian explosion’s lagerstätten, Chengjiang, Sirius Passet, Emu Bay, Kaili, the Burgess Shale and Marble Canyon, from 609 to 500 million years ago, marked in deep time where the plates had them and coloured by body plan, on the early animal tree; each find’s card says what its paper says, and what is argued.',
        `Body plans: ${STAGES.map((stage) => stage.name)
          .join(', ')
          .toLowerCase()}.`,
        ...SHOWN.map((claim) => claim.text),
      ].join(' '),
    ),
    sources: [...new Set(SHOWN.flatMap((claim) => claim.sources))],
    anchors: [
      {
        body: 'earth',
        // Where the plates had Nilpena, not a place of today's map.
        at: [4, 113],
        // The years the finds cover, astronomical: what is written about a place today is not.
        when: [STORY_YEARS.from, STORY_YEARS.to],
        label: 'Nilpena, Dickinsonia’s sea floor',
        view: STORY_VIEW,
      },
    ],
  };
}

/** The story, then each find with a place, in the story's order. */
export function animalPassages(data: StoryFinds): Passage[] {
  return [
    storyPassage(),
    ...ANIMAL_FINDS.flatMap((find) => {
      const passage = findPassage(data, find);
      return passage === null ? [] : [passage];
    }),
  ];
}
