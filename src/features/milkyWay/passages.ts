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
import type { Passage } from '../../text/passages';
import { FAMOUS, FAMOUS_KINDS, famousKey, type FamousObject } from './famousObjects';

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
