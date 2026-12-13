/**
 * The trees as passages for search (#1602): one for the story, opening it at Wuda's coal forest,
 * and one for each find, so a search for the Wollemi pine, the Petrified Forest or "the first
 * forests" finds it and opens it at its moment, the layer on, the globe turned to where the
 * plates had it, and its card open. Each find's text is its card's: its name, its trees, when it
 * grew and what it keeps, in its paper's words. A find is a passage of the find kind, as the
 * feathered animals' and the flowers' are: its place is where the plates had it, so "what is
 * written about here" (`text/nearby.ts`), which knows only today's places, leaves it out.
 */

import type { StoryFinds } from '../../data/storyFinds';
import { plainText } from '../../sources/cite';
import type { Passage } from '../../text/passages';
import { findAnchor } from '../../ui/storyFinds';
import { ABOUT_BRANCHES, BRANCHES } from './branches';
import { KINDS, TREE_FINDS, type TreeFind } from './finds';

/** Where the story opens: Wuda's forest buried in ash, as the plates had it then. */
const STORY_VIEW = 'layers=trees&ma=298&scale=all&cam=21,82,2.4';

/**
 * The years the finds cover, astronomical: the first forest, about 390 million years ago, to the
 * Wollemi pine, collected in 1994.
 */
const STORY_YEARS = { from: -390_000_000, to: 1994 };

/** A find as a passage, or null if the places file has no place for it. */
function findPassage(data: StoryFinds, find: TreeFind): Passage | null {
  const site = data.sites.find((candidate) => candidate.id === find.id);
  if (site === undefined) return null;
  return {
    id: `tree:${find.id}`,
    kind: 'find',
    title: `${find.name}: a tree find`,
    text: plainText([`${find.name}. ${find.trees}.`, find.when.text, find.what.text].join(' ')),
    sources: [...new Set([...find.when.sources, ...find.what.sources])],
    anchors: [findAnchor(data, site, 'trees', `tree:${find.id}`)],
  };
}

/** The story as a passage: what it shows, its branches, and what is argued about them. */
function storyPassage(): Passage {
  return {
    id: 'story:trees',
    kind: 'story',
    title: 'Trees: the branches of the tree family, from the first forests to living trees',
    text: plainText(
      [
        'Fossil forests, trunks and woods, from the first forests of the Devonian to living trees of old branches, marked in deep time where the plates had them when they grew and coloured by their branch of the tree family; each find’s card says what its paper says, and what is argued.',
        `The finds are ${Object.values(KINDS).join(', ').toLowerCase()}.`,
        `The branches that grew trees: ${BRANCHES.map((branch) => branch.name).join(', ')}.`,
        ...ABOUT_BRANCHES.map((claim) => claim.text),
      ].join(' '),
    ),
    sources: [...new Set(ABOUT_BRANCHES.flatMap((claim) => claim.sources))],
    anchors: [
      {
        body: 'earth',
        // Where the plates had Wuda's forest, not a place of today's map.
        at: [21, 82],
        // The years the finds cover, astronomical: what is written about a place today is not.
        when: [STORY_YEARS.from, STORY_YEARS.to],
        label: 'Wuda’s forest buried in ash',
        view: STORY_VIEW,
      },
    ],
  };
}

/** The story, then each find with a place, in the story's order. */
export function treePassages(data: StoryFinds): Passage[] {
  return [
    storyPassage(),
    ...TREE_FINDS.flatMap((find) => {
      const passage = findPassage(data, find);
      return passage === null ? [] : [passage];
    }),
  ];
}
