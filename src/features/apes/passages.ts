/**
 * Our ape ancestors before Homo, as passages for search (#1786): one for the story, opening it
 * over the Laetoli footprints, 3.66 million years ago, and one for each find, so a search for
 * Lucy, Laetoli, Toumaï or bipedalism finds it and opens it at its moment, the layer on, the globe
 * turned to where the plates had it, and its card open. Each find's text is its card's: its name,
 * how it walked, the reading, and when, in its papers' words. A find is a passage of the find
 * kind, as the other stories' are: its place is where the plates had it, so "what is written about
 * here" (`text/nearby.ts`), which knows only today's places, leaves it out.
 */

import type { StoryFinds } from '../../data/storyFinds';
import { plainText } from '../../sources/cite';
import type { Passage } from '../../text/passages';
import { findAnchor } from '../../ui/storyFinds';
import { APE_FINDS, type ApeFind } from './finds';
import { SHOWN } from './notes';
import { WALKS, walkLine } from './walks';

/** Where the story opens: Laetoli, 3.66 million years ago, as the plates had it (lat, lon, zoom). */
const STORY_VIEW = 'layers=apes&ma=3.66&scale=all&cam=-3.3,35.2,2.4';

/** The years the finds cover, astronomical: Danuvius, about 12 million years ago, to A. sediba. */
const STORY_YEARS = { from: -12_000_000, to: -1_980_000 };

/** A find as a passage, or null if the places file has no place for it. */
function findPassage(data: StoryFinds, find: ApeFind): Passage | null {
  const site = data.sites.find((candidate) => candidate.id === find.id);
  if (site === undefined) return null;
  return {
    id: `ape:${find.id}`,
    kind: 'find',
    title: `${find.name}: a find of the apes before Homo`,
    text: plainText(
      [`${find.name}. Walked: ${walkLine(find)}`, find.walked.text, find.when.text].join(' '),
    ),
    sources: [...new Set([...find.walked.sources, ...find.when.sources])],
    anchors: [findAnchor(data, site, 'apes', `ape:${find.id}`)],
  };
}

/** The story as a passage: what it shows, its key, and what the finds show. */
function storyPassage(): Passage {
  return {
    id: 'story:apes',
    kind: 'story',
    title: 'Our ape ancestors before Homo: how they walked',
    text: plainText(
      [
        'The hominins before Homo, about 7 to 2.5 million years ago, find by find, and how each walked as its bones or tracks argue: Toumaï and the femur of its locality in Chad, Orrorin in Kenya, Ardi in Ethiopia, the Laetoli footprints in Tanzania, Lucy, the Dikika child and the Burtele foot in the Afar, Little Foot and the Sterkfontein skeletons and the Taung child in South Africa, and Australopithecus sediba after the end; Danuvius, an ape of Germany argued to have walked upright, outside them. Each is marked in deep time where the plates had it; each card says what its papers say, and quotes both readings where they differ.',
        `The key: ${WALKS.map((walk) => walk.name)
          .join(', ')
          .toLowerCase()}.`,
        ...SHOWN.map((claim) => claim.text),
      ].join(' '),
    ),
    sources: [...new Set(SHOWN.flatMap((claim) => claim.sources))],
    anchors: [
      {
        body: 'earth',
        // Where the plates had Laetoli, not a place of today's map.
        at: [-3.3, 35.2],
        // The years the finds cover, astronomical: what is written about a place today is not.
        when: [STORY_YEARS.from, STORY_YEARS.to],
        label: 'Laetoli, Tanzania',
        view: STORY_VIEW,
      },
    ],
  };
}

/** The story, then each find with a place, in the story's order. */
export function apePassages(data: StoryFinds): Passage[] {
  return [
    storyPassage(),
    ...APE_FINDS.flatMap((find) => {
      const passage = findPassage(data, find);
      return passage === null ? [] : [passage];
    }),
  ];
}
