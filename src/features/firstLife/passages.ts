/**
 * First life as passages for search (#1765): one for the story, opening it at Strelley Pool, and
 * one for each find, so a search for the Apex chert, Isua or "stromatolites" finds it and opens
 * it at its moment, the layer on, the globe turned to where it lies today, and its card open.
 * Each find's text is its card's: its name, its kind of evidence and how it stands, when, and the
 * claim, in its paper's words. A find is a passage of the find kind, as the other stories' are.
 */

import type { StoryFinds } from '../../data/storyFinds';
import { plainText } from '../../sources/cite';
import type { Passage } from '../../text/passages';
import { findAnchor } from '../../ui/storyFinds';
import { EVIDENCE } from './evidence';
import { LIFE_FINDS, type LifeFind } from './finds';
import { SHOWN } from './notes';
import { evidenceLine } from './view';

/** Where the story opens: Strelley Pool, about 3,430 million years ago, on all of Earth's history. */
const STORY_VIEW = 'layers=firstLife&ma=3430&scale=eons&cam=-21.15,118.99,2.4';

/**
 * The years the finds cover, astronomical: the Jack Hills graphite, about 4,100 million years
 * ago, to the whiff of oxygen, about 2,495 million.
 */
const STORY_YEARS = { from: -4_100_000_000, to: -2_495_000_000 };

/** A find as a passage, or null if the places file has no place for it. */
function findPassage(data: StoryFinds, find: LifeFind): Passage | null {
  const site = data.sites.find((candidate) => candidate.id === find.id);
  if (site === undefined) return null;
  return {
    id: `firstlife:${find.id}`,
    kind: 'find',
    title: `${find.name}: a trace of first life`,
    text: plainText(
      [`${find.name}. ${evidenceLine(find)}`, find.when.text, find.claim.text].join(' '),
    ),
    sources: [...new Set([...find.when.sources, ...find.claim.sources])],
    anchors: [findAnchor(data, site, 'firstLife', `firstlife:${find.id}`)],
  };
}

/** The story as a passage: what it shows, its kinds of evidence, and what the finds show. */
function storyPassage(): Passage {
  return {
    id: 'story:firstLife',
    kind: 'story',
    title: 'First life: the earliest traces of life, and how each is argued',
    text: plainText(
      [
        'The earliest traces of life, find by find, from graphite in a 4.1-billion-year-old Jack Hills zircon, through Saglek, Akilia, Isua and Nuvvuagittuq, the Pilbara’s Dresser Formation, Apex chert and Strelley Pool, Barberton’s pillow lavas and Moodies mats, to Pongola, the Tumbiana, the withdrawn Roy Hill biomarkers, the Campbellrand platform and the Mount McRae whiff of oxygen, from 4,100 to 2,495 million years ago, each marked in deep time where it lies today; nearly every one argued, its card quoting the claim and its critics.',
        `Kinds of evidence: ${EVIDENCE.map((kind) => kind.name)
          .join(', ')
          .toLowerCase()}.`,
        ...SHOWN.map((claim) => claim.text),
      ].join(' '),
    ),
    sources: [...new Set(SHOWN.flatMap((claim) => claim.sources))],
    anchors: [
      {
        body: 'earth',
        // Strelley Pool today: no plate model reaches this far back.
        at: [-21.15, 118.99],
        // The years the finds cover, astronomical: what is written about a place today is not.
        when: [STORY_YEARS.from, STORY_YEARS.to],
        label: 'Strelley Pool, the stromatolite reef',
        view: STORY_VIEW,
      },
    ],
  };
}

/** The story, then each find with a place, in the story's order. */
export function lifePassages(data: StoryFinds): Passage[] {
  return [
    storyPassage(),
    ...LIFE_FINDS.flatMap((find) => {
      const passage = findPassage(data, find);
      return passage === null ? [] : [passage];
    }),
  ];
}
