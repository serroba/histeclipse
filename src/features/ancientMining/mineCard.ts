/** What is told of a Roman mine (#2079): what it dug, when, as Oxford's database has it, and whose it is. */

import type { RomanMine, RomanMines } from '../../data/romanMines';
import type { MarkerCardContent } from '../../ui/markerCard';
import { between, metalsDug } from './worked';

const OXFORD = 'https://oxrep.site.ox.ac.uk/mines-database';

/** A list in words: gold; gold and silver; gold, silver and lead. */
const listed = (words: readonly string[]): string =>
  words.length < 2
    ? (words[0] ?? '')
    : `${words.slice(0, -1).join(', ')} and ${words.at(-1) ?? ''}`;

export function mineCard(file: RomanMines, mine: RomanMine): MarkerCardContent {
  const [, , name, country, , openedFrom, openedBy, closedFrom, closedBy] = mine;
  const dug = listed(metalsDug(file, mine));
  return {
    title: name,
    facts: [
      ['What', `A Roman mine in today’s ${country}.`],
      ['Dug for', dug === '' ? 'not said' : dug],
      ...(openedFrom !== null
        ? ([
            ['Opened', between(openedFrom, openedBy)],
            ['Closed', between(closedFrom, closedBy)],
          ] as const)
        : ([['Worked', 'in Roman times; no years are known']] as const)),
    ],
    links: [{ label: 'Oxford’s database of Roman mines', href: OXFORD }],
    note: 'From [Wilson 2025](oxrepMines2025), Oxford Roman Economy Project. Roman mining is hard to date, so its years are the earliest and the latest that the evidence allows. They may leave out older work: some of these mines were dug before Rome.',
  };
}
