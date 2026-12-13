/**
 * The road to mammals as passages for search (#1759): one for the story, opening it at
 * Morganucodon's fissures, and one for each find, so a search for Dimetrodon, Lystrosaurus or
 * "the middle ear" finds it and opens it at its moment, the layer on, the globe turned to where
 * the plates had it, and its card open. Each find's text is its card's: its name, the animal, its
 * jaw joint and ear, when it lived and what it keeps, in its paper's words. A find is a passage of
 * the find kind, as the other stories' are: its place is where the plates had it, so "what is
 * written about here" (`text/nearby.ts`), which knows only today's places, leaves it out.
 */

import type { StoryFinds } from '../../data/storyFinds';
import { plainText } from '../../sources/cite';
import type { Passage } from '../../text/passages';
import { findAnchor } from '../../ui/storyFinds';
import { SYNAPSID_FINDS, type SynapsidFind } from './finds';
import { SHOWN } from './notes';
import { jawStageName, STAGES } from './stages';

/** Where the story opens: the Glamorgan fissures, about 200 million years ago, as the plates had them. */
const STORY_VIEW = 'layers=synapsids&ma=200&scale=all&cam=37,0,2.4';

/**
 * The years the finds cover, astronomical: Archaeothyris, about 311 million years ago, to the
 * Early Cretaceous mammals, about 117.3 million.
 */
const STORY_YEARS = { from: -311_000_000, to: -117_300_000 };

/** A find as a passage, or null if the places file has no place for it. */
function findPassage(data: StoryFinds, find: SynapsidFind): Passage | null {
  const site = data.sites.find((candidate) => candidate.id === find.id);
  if (site === undefined) return null;
  return {
    id: `synapsid:${find.id}`,
    kind: 'find',
    title: `${find.name}: a find of the road to mammals`,
    text: plainText(
      [
        `${find.name}. ${find.animal}. Jaw and ear: ${jawStageName(find)}.`,
        find.when.text,
        find.what.text,
      ].join(' '),
    ),
    sources: [...new Set([...find.when.sources, ...find.what.sources])],
    anchors: [findAnchor(data, site, 'synapsids', `synapsid:${find.id}`)],
  };
}

/** The story as a passage: what it shows, its jaw stages, and what the finds show. */
function storyPassage(): Passage {
  return {
    id: 'story:synapsids',
    kind: 'story',
    title: 'The road to mammals: as the jaw’s bones became the ear’s',
    text: plainText(
      [
        'The synapsids, the mammals’ line, find by find, from Archaeothyris in the coal forests’ tree stumps, through Dimetrodon, the caseids, the gorgonopsians, Lystrosaurus across the end-Permian and Thrinaxodon in its burrow, to Morganucodon with two jaw joints and the free middle ears of the Early Cretaceous mammals, from 311 to 117 million years ago, marked in deep time where the plates had them and coloured by their jaw joint and middle ear, on the synapsid tree; each find’s card says what its paper says, and what is argued.',
        `The jaw joint and the middle ear: ${STAGES.map((stage) => stage.name)
          .join(', ')
          .toLowerCase()}.`,
        ...SHOWN.map((claim) => claim.text),
      ].join(' '),
    ),
    sources: [...new Set(SHOWN.flatMap((claim) => claim.sources))],
    anchors: [
      {
        body: 'earth',
        // Where the plates had the Glamorgan fissures, not a place of today's map.
        at: [37, 0],
        // The years the finds cover, astronomical: what is written about a place today is not.
        when: [STORY_YEARS.from, STORY_YEARS.to],
        label: 'Morganucodon’s fissures, Glamorgan',
        view: STORY_VIEW,
      },
    ],
  };
}

/** The story, then each find with a place, in the story's order. */
export function synapsidPassages(data: StoryFinds): Passage[] {
  return [
    storyPassage(),
    ...SYNAPSID_FINDS.flatMap((find) => {
      const passage = findPassage(data, find);
      return passage === null ? [] : [passage];
    }),
  ];
}
