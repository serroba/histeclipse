/**
 * Flight, four times as passages for search (#1763): one for the story, opening it at Solnhofen
 * 150 million years ago, where Archaeopteryx and Rhamphorhynchus flew, and one for each find, so a
 * search for Meganeura, a pterosaur or "echolocation" finds it and opens it at its moment, the
 * layer on, the globe turned to where the plates had it, and its card open. Each find's text is
 * its card's: its name, the animal, its wing, when it lived and what it keeps, in its paper's
 * words. A find is a passage of the find kind, as the other stories' are: its place is where the
 * plates had it, so "what is written about here" (`text/nearby.ts`), which knows only today's
 * places, leaves it out.
 */

import type { StoryFinds } from '../../data/storyFinds';
import { plainText } from '../../sources/cite';
import type { Passage } from '../../text/passages';
import { findAnchor } from '../../ui/storyFinds';
import { FLIGHT_FINDS, type FlightFind } from './finds';
import { SHOWN } from './notes';
import { STAGES, wingStageName } from './stages';

/** Where the story opens: Solnhofen, 150 million years ago, as the plates had it. */
const STORY_VIEW = 'layers=flight&ma=150&scale=all&cam=41,19,2.4';

/**
 * The years the finds cover, astronomical: Rhyniognatha, about 408 million years ago, to the
 * Messel bats, about 47.6 million.
 */
const STORY_YEARS = { from: -408_000_000, to: -47_640_000 };

/** A find as a passage, or null if the places file has no place for it. */
function findPassage(data: StoryFinds, find: FlightFind): Passage | null {
  const site = data.sites.find((candidate) => candidate.id === find.id);
  if (site === undefined) return null;
  return {
    id: `flight:${find.id}`,
    kind: 'find',
    title: `${find.name}: a find of Flight, four times`,
    text: plainText(
      [
        `${find.name}. ${find.animal}. Wing: ${wingStageName(find)}.`,
        find.when.text,
        find.what.text,
      ].join(' '),
    ),
    sources: [...new Set([...find.when.sources, ...find.what.sources])],
    anchors: [findAnchor(data, site, 'flight', `flight:${find.id}`)],
  };
}

/** The story as a passage: what it shows, its wings, and what the finds show. */
function storyPassage(): Passage {
  return {
    id: 'story:flight',
    kind: 'story',
    title: 'Flight, four times: insects, pterosaurs, birds and bats',
    text: plainText(
      [
        'Animals took to the air under their own power four times, the insects, the pterosaurs, the birds and the bats, each with a wing of its own: find by find, from the first winged insects about 325 million years ago, with Rhyniognatha’s argued older jaws, through the griffinflies, the pterosaurs, Archaeopteryx and the bat-winged dinosaur Yi, a dead end, to the bats of the Eocene, marked in deep time where the plates had them and coloured by what their wings are made of; each find’s card says what its paper says, and what is argued.',
        `What the wing is made of: ${STAGES.map((stage) => stage.name)
          .join(', ')
          .toLowerCase()}.`,
        ...SHOWN.map((claim) => claim.text),
      ].join(' '),
    ),
    sources: [...new Set(SHOWN.flatMap((claim) => claim.sources))],
    anchors: [
      {
        body: 'earth',
        // Where the plates had Solnhofen, not a place of today's map.
        at: [41, 19],
        // The years the finds cover, astronomical: what is written about a place today is not.
        when: [STORY_YEARS.from, STORY_YEARS.to],
        label: 'Solnhofen, Bavaria',
        view: STORY_VIEW,
      },
    ],
  };
}

/** The story, then each find with a place, in the story's order. */
export function flightPassages(data: StoryFinds): Passage[] {
  return [
    storyPassage(),
    ...FLIGHT_FINDS.flatMap((find) => {
      const passage = findPassage(data, find);
      return passage === null ? [] : [passage];
    }),
  ];
}
