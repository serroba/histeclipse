/**
 * The Milky Way's weighed black holes (`data/blackHoles.ts`): their rings in the Galaxy and the
 * list to browse, both waiting for the file where it has not come yet. It is fetched once the
 * camera heads out to the Galaxy, on a link to one of them, or when the list is opened.
 */

import { blackHoleName } from '../../astro/blackHoleNames';
import { loadBlackHoles, type BlackHole } from '../../data/blackHoles';
import { loadOnce } from '../../state/loadOnce';
import type { FeatureContext } from '../feature';
import { blackHoleDots, type BlackHoleDotsInput } from './blackHoleDots';
import { blackHoleList, type BlackHoleList } from './blackHoleList';

type CensusShown = Omit<BlackHoleDotsInput, 'holes'>;

export interface BlackHoleCensus {
  /** Those loaded: none until the file is here. */
  readonly all: () => readonly BlackHole[];
  /** Open the list, asking for the file if it has not come. */
  readonly browse: () => void;
  /** The Galaxy as it is shown now, null where it is not. */
  readonly show: (next: CensusShown | null) => void;
}

export function blackHoleCensus(
  context: FeatureContext<'camera' | 'cards'>,
  pick: (key: string) => void,
): BlackHoleCensus {
  let last: CensusShown | null = null;
  let list: BlackHoleList | null = null;
  function draw(): void {
    const holes = load.value();
    dots.update(last && { ...last, holes });
    if (list?.isOpen() === true) list.show(holes, load.report(true));
  }
  const load = loadOnce<readonly BlackHole[]>({
    fetch: () => loadBlackHoles(`${context.base}data/black-holes.json`, context.fetchJson),
    what: 'the Milky Way’s black holes',
    context: {
      notify: (message, retry) => {
        context.notify(message, retry);
      },
      refresh: draw,
    },
    retryInNotice: true,
  });
  const want = () => {
    load.want();
  };
  const dots = context.globe.addLayer(blackHoleDots(want, pick));
  return {
    all: () => load.value() ?? [],
    browse(): void {
      load.want();
      list ??= blackHoleList(pick);
      list.show(load.value(), load.report(true));
    },
    show(next: CensusShown | null): void {
      last = next;
      if (blackHoleName(next?.selected ?? '') !== undefined) load.want();
      draw();
    },
  };
}
