/**
 * The reef builders as passages for search (#1770): one for the story, opening it at the Capitan
 * reef, about 262 million years ago, and one for each find, so a search for the Capitan, rudists
 * or "coral bleaching" finds it and opens it at its moment, the layer on, the globe turned to
 * where the plates had it, and its card open. Each find's text is its card's: its name, its
 * builders, who built it and when, in its papers' words. A find is a passage of the find kind, as
 * the other stories' are: its place is where the plates had it, so "what is written about here"
 * (`text/nearby.ts`), which knows only today's places, leaves it out.
 */

import type { StoryFinds } from '../../data/storyFinds';
import { plainText } from '../../sources/cite';
import type { Passage } from '../../text/passages';
import { findAnchor } from '../../ui/storyFinds';
import { BUILDERS } from './builders';
import { CRISES } from './crises';
import { REEF_FINDS, type ReefFind } from './finds';
import { SHOWN } from './notes';
import { builderLine } from './view';

/** Where the story opens: the Capitan reef, about 262 million years ago, as the plates had it. */
const STORY_VIEW = 'layers=reefs&ma=262&scale=all&cam=4.4,-33.2,2.4';

/**
 * The years the finds cover, astronomical: the Siberian archaeocyath reefs, about 520 million
 * years ago, to the bleaching of the last few years.
 */
const STORY_YEARS = { from: -520_000_000, to: 2025 };

/** A find as a passage, or null if the places file has no place for it. */
function findPassage(data: StoryFinds, find: ReefFind): Passage | null {
  const site = data.sites.find((candidate) => candidate.id === find.id);
  if (site === undefined) return null;
  return {
    id: `reef:${find.id}`,
    kind: 'find',
    title: `${find.name}: a reef and its builders`,
    text: plainText(
      [`${find.name}. Builders: ${builderLine(find)}`, find.built.text, find.when.text].join(' '),
    ),
    sources: [...new Set([...find.built.sources, ...find.when.sources])],
    anchors: [findAnchor(data, site, 'reefs', `reef:${find.id}`)],
  };
}

/** The story as a passage: what it shows, its builder groups, its crises, and what the finds show. */
function storyPassage(): Passage {
  return {
    id: 'story:reefs',
    kind: 'story',
    title: 'Reef builders: who built the reefs, from the Cambrian to today',
    text: plainText(
      [
        'The animals and microbes that built reefs, find by find, from the archaeocyath sponges’ reefs of Siberia, about 520 million years ago, through the Chazy, Gotland and Canning Basin reefs, the Capitan, the microbial mounds after the end-Permian extinction, the first scleractinian reefs, the rudists’ banks and the reefs of the last ice ages, to the fourth global bleaching, marked in deep time where the plates had them and coloured by their builders; each card says what its paper says, and what is argued.',
        `The builders: ${BUILDERS.map((group) => group.name)
          .join(', ')
          .toLowerCase()}.`,
        `The reef crises: ${CRISES.map((crisis) => crisis.name).join(', ')}.`,
        ...SHOWN.map((claim) => claim.text),
      ].join(' '),
    ),
    sources: [...new Set(SHOWN.flatMap((claim) => claim.sources))],
    anchors: [
      {
        body: 'earth',
        // Where the plates had the Capitan, not a place of today's map.
        at: [4.4, -33.2],
        // The years the finds cover, astronomical: what is written about a place today is not.
        when: [STORY_YEARS.from, STORY_YEARS.to],
        label: 'The Capitan reef, Texas',
        view: STORY_VIEW,
      },
    ],
  };
}

/** The story, then each find with a place, in the story's order. */
export function reefPassages(data: StoryFinds): Passage[] {
  return [
    storyPassage(),
    ...REEF_FINDS.flatMap((find) => {
      const passage = findPassage(data, find);
      return passage === null ? [] : [passage];
    }),
  ];
}
