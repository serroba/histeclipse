/**
 * Grasses and grasslands, as passages for search (#1781): one for the story, opening it over the
 * Nebraska phytoliths, about 23.5 million years ago, where the plains were turning grassy, and one
 * for each find, so a search for phytoliths, C4 grass, Pikermi or the Siwaliks finds it and opens
 * it at its moment, the layer on, the globe turned to where the plates had it, and its card open.
 * Each find's text is its card's: its name, its kind of evidence, what it says of the plants then,
 * and when, in its papers' words. A find is a passage of the find kind, as the other stories' are:
 * its place is where the plates had it, so "what is written about here" (`text/nearby.ts`), which
 * knows only today's places, leaves it out.
 */

import type { StoryFinds } from '../../data/storyFinds';
import { plainText } from '../../sources/cite';
import type { Passage } from '../../text/passages';
import { findAnchor } from '../../ui/storyFinds';
import { EVIDENCE, evidenceLine } from './evidence';
import { GRASS_FINDS, type GrassFind } from './finds';
import { SHOWN } from './notes';

/** Where the story opens: Nebraska, about 23.5 million years ago, as the plates had it. */
const STORY_VIEW = 'layers=grasslands&ma=23.5&scale=all&cam=43.6,-97.1,2.4';

/**
 * The years the finds cover, astronomical: the Albian, about 113 million years ago, to today's
 * Great Plains.
 */
const STORY_YEARS = { from: -113_000_000, to: 2025 };

/** A find as a passage, or null if the places file has no place for it. */
function findPassage(data: StoryFinds, find: GrassFind): Passage | null {
  const site = data.sites.find((candidate) => candidate.id === find.id);
  if (site === undefined) return null;
  return {
    id: `grass:${find.id}`,
    kind: 'find',
    title: `${find.name}: a find of the grasslands`,
    text: plainText(
      [`${find.name}. Evidence: ${evidenceLine(find)}`, find.vegetation.text, find.when.text].join(
        ' ',
      ),
    ),
    sources: [...new Set([...find.vegetation.sources, ...find.when.sources])],
    anchors: [findAnchor(data, site, 'grasslands', `grass:${find.id}`)],
  };
}

/** The story as a passage: what it shows, its key, and what the finds show. */
function storyPassage(): Passage {
  return {
    id: 'story:grasslands',
    kind: 'story',
    title: 'Grasses and grasslands: from the first grasses to today',
    text: plainText(
      [
        'When and where grasses, then grasslands, spread, find by find: grass on a dinosaur’s teeth in the Early Cretaceous of China and in titanosaur dung in India; grassy soils, silica bodies, pollen and high-crowned teeth in the Americas, read for and against early grasslands; C4 grasses rising region by region, in Africa, the Siwaliks, Greece and Anatolia, India, China and Australia; and C4 grasses still spreading on the Great Plains after the last glaciation. Each is marked in deep time where the plates had it and coloured by its kind of evidence; each card says what its papers say, and what is argued.',
        `The key: ${EVIDENCE.map((kind) => kind.name)
          .join(', ')
          .toLowerCase()}.`,
        ...SHOWN.map((claim) => claim.text),
      ].join(' '),
    ),
    sources: [...new Set(SHOWN.flatMap((claim) => claim.sources))],
    anchors: [
      {
        body: 'earth',
        // Where the plates had Monroe Creek Canyon, not a place of today's map.
        at: [43.6, -97.1],
        // The years the finds cover, astronomical: what is written about a place today is not.
        when: [STORY_YEARS.from, STORY_YEARS.to],
        label: 'Monroe Creek Canyon, Nebraska',
        view: STORY_VIEW,
      },
    ],
  };
}

/** The story, then each find with a place, in the story's order. */
export function grassPassages(data: StoryFinds): Passage[] {
  return [
    storyPassage(),
    ...GRASS_FINDS.flatMap((find) => {
      const passage = findPassage(data, find);
      return passage === null ? [] : [passage];
    }),
  ];
}
