/**
 * The dinosaurs as passages for search (#1767): one for the story, opening it at Ischigualasto, 230
 * million years ago, at the dawn of the dinosaurs, and one for each find, so a search for
 * Triceratops, Spinosaurus or "Ornithoscelida" finds it and opens it at its moment, the layer on,
 * the globe turned to where the plates had it, and its card open. Each find's text is its card's:
 * its name, the animal, its lineage, when it lived and what it keeps, in its paper's words. A find
 * is a passage of the find kind, as the other stories' are: its place is where the plates had it,
 * so "what is written about here" (`text/nearby.ts`), which knows only today's places, leaves it
 * out.
 */

import type { StoryFinds } from '../../data/storyFinds';
import { plainText } from '../../sources/cite';
import type { Passage } from '../../text/passages';
import { findAnchor } from '../../ui/storyFinds';
import { DINOSAUR_FINDS, type DinosaurFind } from './finds';
import { LINEAGES, lineageLine } from './lineage';
import { SHOWN } from './notes';

/** Where the story opens: Ischigualasto, 230 million years ago, as the plates had it. */
const STORY_VIEW = 'layers=dinosaurs&ma=230&scale=all&cam=-45,-35,2.4';

/**
 * The years the finds cover, astronomical: the Polish footprints, about 250 million years ago, to
 * the Tanis deposit, about 65.76 million.
 */
const STORY_YEARS = { from: -250_000_000, to: -65_760_000 };

/** A find as a passage, or null if the places file has no place for it. */
function findPassage(data: StoryFinds, find: DinosaurFind): Passage | null {
  const site = data.sites.find((candidate) => candidate.id === find.id);
  if (site === undefined) return null;
  return {
    id: `dinosaur:${find.id}`,
    kind: 'find',
    title: `${find.name}: a find of the dinosaurs`,
    text: plainText(
      [
        `${find.name}. ${find.animal}. Lineage: ${lineageLine(find)}.`,
        find.when.text,
        find.what.text,
      ].join(' '),
    ),
    sources: [...new Set([...find.when.sources, ...find.what.sources])],
    anchors: [findAnchor(data, site, 'dinosaurs', `dinosaur:${find.id}`)],
  };
}

/** The story as a passage: what it shows, its lineages, and what the finds show. */
function storyPassage(): Passage {
  return {
    id: 'story:dinosaurs',
    kind: 'story',
    title: 'The dinosaurs: from Ischigualasto to the impact',
    text: plainText(
      [
        'The dinosaurs, find by find, from the footprints of their first kin about 250 million years ago, through Ischigualasto and the Carnian rains, the long-necked sauropodomorphs, the bird-hipped ornithischians and the meat-eating theropods, to the impact’s day at Tanis, 66 million years ago, marked in deep time where the plates had them and coloured by their lineage, on the dinosaur tree, the classic split solid and Ornithoscelida dashed; each find’s card says what its paper says, and what is argued.',
        `The lineages: ${LINEAGES.map((lineage) => lineage.name)
          .join(', ')
          .toLowerCase()}.`,
        ...SHOWN.map((claim) => claim.text),
      ].join(' '),
    ),
    sources: [...new Set(SHOWN.flatMap((claim) => claim.sources))],
    anchors: [
      {
        body: 'earth',
        // Where the plates had Ischigualasto, not a place of today's map.
        at: [-45, -35],
        // The years the finds cover, astronomical: what is written about a place today is not.
        when: [STORY_YEARS.from, STORY_YEARS.to],
        label: 'Ischigualasto, Argentina',
        view: STORY_VIEW,
      },
    ],
  };
}

/** The story, then each find with a place, in the story's order. */
export function dinosaurPassages(data: StoryFinds): Passage[] {
  return [
    storyPassage(),
    ...DINOSAUR_FINDS.flatMap((find) => {
      const passage = findPassage(data, find);
      return passage === null ? [] : [passage];
    }),
  ];
}
