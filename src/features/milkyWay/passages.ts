/**
 * The famous objects beyond the Galaxy as passages for search (#1938): "TON 618", "the most
 * distant quasar" or "how big can a black hole get" finds the object, and its link goes out to it
 * among the galaxies, its card open. Each passage is its card's words; its sources, the papers
 * its card cites.
 *
 * From its own module, as the other features' passages are: the search's build reads it without
 * loading the layer.
 */

import { citedIds, plainText } from '../../sources/cite';
import type { BlackHole } from '../../data/blackHoles';
import { FLARE_VIEW } from '../../explore/flareDestination';
import { BLACK_HOLE_CAMERA, WIND_VIEW } from '../../explore/destinations';
import type { Passage } from '../../text/passages';
import { blackHoleFacts } from './blackHoleFacts';
import { FAMOUS, FAMOUS_KINDS, famousKey, type FamousObject } from './famousObjects';

export const flarePassage: Passage = {
  id: 'story:magnetar-flare',
  kind: 'deep-sky',
  title: 'The magnetar flare',
  text: 'Turn a 3D model of the magnetar SGR 1806−20 and follow its gamma rays across the Milky Way. Watch sea level rise during their flight. On 27 December 2004 the pulse disturbed Earth’s ionosphere and the Moon sent back an echo.',
  sources: [
    'bibby2008',
    'mcgillMagnetars',
    'mereghetti2005',
    'palmer2005',
    'inan2007',
    'reid2019',
    'bintanja',
    'chauvetUnesco',
    'pmip4Lgm',
    'jakobsson2017',
    'murchie2021',
    'stonehengeTimeline',
    'mcconnell2018',
    'nssdcaChronology',
    'blueMarble',
    'moonKit',
  ],
  anchors: [{ body: 'earth', label: 'Follow the wavefront', view: FLARE_VIEW }],
};

export const windPassage: Passage = {
  id: 'story:black-hole-winds',
  kind: 'deep-sky',
  title: 'Black hole winds',
  text: 'How far can a black hole wind reach? Keck observations trace gas flowing out of the centres of four spiral galaxies. Compare the speeds and distances measured in Padma, Neville, Theodore and Harry on the scale of the Milky Way, then find each galaxy in 3D.',
  sources: ['smethurst2021', 'reid2019'],
  anchors: [{ body: 'earth', label: 'Compare winds on the Milky Way', view: WIND_VIEW }],
};

function passage(item: FamousObject): Passage {
  const estimates = (item.estimates ?? []).flatMap(({ quantity, values }) => [
    `${quantity}, as estimates differ:`,
    ...values.map((estimate) => `${estimate.value}, ${estimate.method} (${estimate.source}).`),
  ]);
  const cited = [
    item.story,
    item.measured,
    ...(item.estimates ?? []).flatMap((e) => e.values.map((v) => v.source)),
  ];
  return {
    id: `famous:${item.id}`,
    kind: 'deep-sky',
    title: `${item.name}: ${FAMOUS_KINDS[item.kind].label.toLowerCase()}`,
    text: plainText([item.question, item.story, ...estimates].join(' ')),
    sources: [...new Set(cited.flatMap(citedIds))],
    anchors: [{ body: 'earth', label: item.name, view: `cosmos=${famousKey(item)}` }],
  };
}

/** Every famous object, as a passage. */
export function famousPassages(): Passage[] {
  return FAMOUS.map(passage);
}

/** Each of the Milky Way's weighed black holes, its link going out to it in the Galaxy. */
export function blackHolePassages(holes: readonly BlackHole[]): Passage[] {
  return holes.map((hole) => {
    const { title, facts, note = '' } = blackHoleFacts(hole);
    return {
      id: `blackhole:${hole.key}`,
      kind: 'deep-sky',
      title:
        hole.key === 'v616-mon'
          ? `${title} (A0620−00) — a black hole feeding on a star`
          : `${title}: a black hole in the Milky Way`,
      text: plainText(
        [...facts.map(([label, words]) => `${label}: ${words}`), note].join(' '),
      ).trim(),
      sources: hole.sources,
      anchors: [{ body: 'earth', label: title, view: `${BLACK_HOLE_CAMERA}&galactic=${hole.key}` }],
    };
  });
}
