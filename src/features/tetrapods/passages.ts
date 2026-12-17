/**
 * The four-limbed animals as passages for search (#1728): one for the story, opening it at
 * Tiktaalik's streams, and one for each find, so a search for Tiktaalik, Acanthostega or "the
 * first footprints" finds it and opens it at its moment, the layer on, the globe turned to where
 * the plates had it, and its card open. Each find's text is its card's: its name, the animal, what
 * its limbs were, when it lived and what it keeps, in its paper's words. A find is a passage of the
 * find kind, as the other stories' are: its place is where the plates had it, so "what is written
 * about here" (`text/nearby.ts`), which knows only today's places, leaves it out.
 */

import type { StoryFinds } from '../../data/storyFinds';
import { plainText } from '../../sources/cite';
import type { Passage } from '../../text/passages';
import { findAnchor } from '../../ui/storyFinds';
import { TETRAPOD_FINDS, type TetrapodFind } from './finds';
import { SHOWN } from './notes';
import { STAGES } from './stages';
import { limbsName } from './view';

/** Where the story opens: Tiktaalik's streams, as the plates had them then. */
const STORY_VIEW = 'layers=tetrapods&ma=381&scale=all&cam=-3,-17,2.4';

/**
 * The years the finds cover, astronomical: Tungsenia, about 409 million years ago, to Hylonomus,
 * about 317.6 million.
 */
const STORY_YEARS = { from: -409_000_000, to: -317_600_000 };

/** A find as a passage, or null if the places file has no place for it. */
function findPassage(data: StoryFinds, find: TetrapodFind): Passage | null {
  const site = data.sites.find((candidate) => candidate.id === find.id);
  if (site === undefined) return null;
  return {
    id: `tetrapod:${find.id}`,
    kind: 'find',
    title: `${find.name}: a four-limbed animals’ find`,
    text: plainText(
      [`${find.name}. ${find.animal}. ${limbsName(find)}.`, find.when.text, find.what.text].join(
        ' ',
      ),
    ),
    sources: [...new Set([...find.when.sources, ...find.what.sources])],
    anchors: [findAnchor(data, site, 'tetrapods', `tetrapod:${find.id}`)],
  };
}

/** The story as a passage: what it shows, its limbs' stages, and what the finds show. */
function storyPassage(): Passage {
  return {
    id: 'story:tetrapods',
    kind: 'story',
    title: 'Four-limbed animals: how fish came onto land, find by find',
    text: plainText(
      [
        'The fishes on the four-limbed line, the first limbed animals and their tracks, the finds of Romer’s gap and the first egg-layers, from 409 to 318 million years ago, marked in deep time where the plates had them and coloured by what their limbs were; each find’s card says what its paper says, and what is argued.',
        `What the limbs were: ${STAGES.map((stage) => stage.name)
          .join(', ')
          .toLowerCase()}.`,
        ...SHOWN.map((claim) => claim.text),
      ].join(' '),
    ),
    sources: [...new Set(SHOWN.flatMap((claim) => claim.sources))],
    anchors: [
      {
        body: 'earth',
        // Where the plates had Tiktaalik's streams, not a place of today's map.
        at: [-3, -17],
        // The years the finds cover, astronomical: what is written about a place today is not.
        when: [STORY_YEARS.from, STORY_YEARS.to],
        label: 'Tiktaalik’s streams',
        view: STORY_VIEW,
      },
    ],
  };
}

/** The story, then each find with a place, in the story's order. */
export function tetrapodPassages(data: StoryFinds): Passage[] {
  return [
    storyPassage(),
    ...TETRAPOD_FINDS.flatMap((find) => {
      const passage = findPassage(data, find);
      return passage === null ? [] : [passage];
    }),
  ];
}
