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
import { WIND_VIEW } from '../../explore/destinations';
import type { Passage } from '../../text/passages';
import { blackHoleFacts } from './blackHoleFacts';
import { FAMOUS, FAMOUS_KINDS, famousKey, type FamousObject } from './famousObjects';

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

/** Above the Galaxy's plane, 2,500 light-years from a black hole: as a tap on its ring goes. */
const ABOVE_IT = 'cam=27.1300,-167.1400,3708000000000';

/** Each of the Milky Way's weighed black holes, its link going out to it in the Galaxy. */
export function blackHolePassages(holes: readonly BlackHole[]): Passage[] {
  return holes.map((hole) => {
    const { title, facts, note = '' } = blackHoleFacts(hole);
    return {
      id: `blackhole:${hole.key}`,
      kind: 'deep-sky',
      title: `${title}: a black hole in the Milky Way`,
      text: plainText(
        [...facts.map(([label, words]) => `${label}: ${words}`), note].join(' '),
      ).trim(),
      sources: hole.sources,
      anchors: [{ body: 'earth', label: title, view: `${ABOVE_IT}&galactic=${hole.key}` }],
    };
  });
}
