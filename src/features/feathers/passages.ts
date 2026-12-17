/**
 * The feathered animals as passages for search (#1575): one for the story, opening it where the
 * first finds lived, and one for each find, so a search for Archaeopteryx, Microraptor or
 * "feathered dinosaur" finds it and opens it at its moment, the layer on, the globe turned to
 * where the plates had it, and its card open. Each find's text is its card's: its taxon, its
 * branch, when it lived and its feathers, in its paper's words.
 */

import type { StoryFinds } from '../../data/storyFinds';
import { plainText } from '../../sources/cite';
import type { Passage } from '../../text/passages';
import { findAnchor } from '../../ui/storyFinds';
import { FEATHER_FINDS, ORIGINS, STAGES, type FeatherFind } from './finds';

/** Where the story opens: the Jurassic finds of northern China, as the plates had them then. */
const STORY_VIEW = 'layers=feathers&ma=160&scale=all&cam=42,120,2.2';

/** The years the finds cover, astronomical: the oldest, 168 million years ago, to the youngest. */
const STORY_YEARS = { from: -168_000_000, to: -11_000_000 };

/** A find as a passage, or null if the places file has no place for it. */
function findPassage(data: StoryFinds, find: FeatherFind): Passage | null {
  const site = data.sites.find((candidate) => candidate.id === find.id);
  if (site === undefined) return null;
  return {
    id: `feather:${find.id}`,
    kind: 'find',
    title: `${find.taxon}: a feathered find`,
    text: plainText(
      [
        `${find.taxon}, ${find.branch}.`,
        find.when.text,
        `${STAGES[find.stage]}.`,
        find.feathers.text,
        find.specimen,
        find.context?.text ?? '',
        find.collection?.text ?? '',
      ].join(' '),
    ),
    sources: [
      ...new Set([
        ...find.when.sources,
        ...find.feathers.sources,
        ...(find.context?.sources ?? []),
        ...(find.collection?.sources ?? []),
      ]),
    ],
    anchors: [findAnchor(data, site, 'feathers', `feather:${find.id}`)],
  };
}

/** The story as a passage: what it shows, and where feathers began, both ways. */
function storyPassage(): Passage {
  return {
    id: 'story:feathers',
    kind: 'story',
    title: 'Feathered animals: how feathers evolved, from the first filaments to early birds',
    text: plainText(
      [
        'Fossils with feathers, or with evidence of them, from the first filaments argued in the Jurassic to the birds of the Cretaceous and Miocene Australia, marked in deep time where the plates had them when they lived; each find’s card says what its paper says of its feathers, and what is argued.',
        `Their feathers are placed on Prum’s stages of feather growth: ${[STAGES.I, 'tuft (stage II)', 'branched (stage III)', STAGES.IV, STAGES.V].join(', ').toLowerCase()}.`,
        'Where feathers began, both ways:',
        ...ORIGINS.map((claim) => claim.text),
      ].join(' '),
    ),
    sources: [
      ...new Set(['prum1999', 'prumBrush2002', ...ORIGINS.flatMap((claim) => claim.sources)]),
    ],
    anchors: [
      {
        body: 'earth',
        // Where the plates had the Jurassic finds, not a place of today's map.
        at: [42, 120],
        // The years the finds cover, astronomical: what is written about a place today is not.
        when: [STORY_YEARS.from, STORY_YEARS.to],
        label: 'The Jurassic finds',
        view: STORY_VIEW,
      },
    ],
  };
}

/** The story, then each find with a place, in the story's order. */
export function featherPassages(data: StoryFinds): Passage[] {
  return [
    storyPassage(),
    ...FEATHER_FINDS.flatMap((find) => {
      const passage = findPassage(data, find);
      return passage === null ? [] : [passage];
    }),
  ];
}
