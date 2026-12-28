/**
 * The Milky Way's weighed black holes (`data/blackHoles.ts`): their rings in the Galaxy and the
 * list to browse, both waiting for the file where it has not come yet. It is fetched once the
 * camera heads out to the Galaxy, on a link to one of them, or when the list is opened.
 */

import { blackHoleName } from '../../astro/blackHoleNames';
import { loadBlackHoles, type BlackHole } from '../../data/blackHoles';
import { loadOnce } from '../../state/loadOnce';
import type { FeatureContext } from '../feature';
import { blackHoleDoor } from './blackHoleDoor';
import { blackHoleDots, type BlackHoleDotsInput } from './blackHoleDots';
import { blackHoleList, type BlackHoleList } from './blackHoleList';
import { heldBack } from './heldBack';
import type { HolesListed } from './galaxyTopics';

type CensusShown = Omit<BlackHoleDotsInput, 'holes'>;

export interface BlackHoleCensus {
  /** Those loaded: none until the file is here. */
  readonly all: () => readonly BlackHole[];
  /** Open the list, asking for the file if it has not come. */
  readonly browse: () => void;
  /** Those loaded, how the file stands and the way to ask for it: for a list kept elsewhere. */
  readonly listed: () => HolesListed;
  /** Go in to one, or none, on Julian day `jd`. */
  readonly visit: (key: string | null, jd: number) => void;
  /** Go in to one from the Galaxy. */
  readonly closeUp: (key: string) => void;
  /** The Galaxy as it is shown now, null where it is not. */
  readonly show: (next: CensusShown | null) => void;
}

export function blackHoleCensus(
  context: FeatureContext<'camera' | 'cards'>,
  travel: () => { pick(key: string): void },
  /** A phone's drawer (`galaxyTopics.ts`), which lists them in the list's place when it is up. */
  drawer: () => { browse(): boolean; refill(): void } | null = () => null,
): BlackHoleCensus {
  const pick = (key: string) => {
    travel().pick(key);
  };
  let last: CensusShown | null = null;
  let list: BlackHoleList | null = null;
  let visited: { key: string; jd: number } | null = null;
  function draw(): void {
    const holes = load.value();
    dots.update(last && { ...last, holes });
    const hole = holes?.find(({ key }) => key === visited?.key);
    door.update(hole && visited ? { hole, jd: visited.jd } : null);
    if (list?.isOpen() === true) list.show(holes, load.report(true));
    drawer()?.refill();
  }
  const load = loadOnce<readonly BlackHole[]>({
    fetch: () => loadBlackHoles(`${context.base}data/black-holes.json`, context.fetchJson),
    what: 'the Milky Way’s black holes',
    // In everyday words: the error's own text may be a line of the file's contract (#2309).
    told: 'The Milky Way’s black holes could not load. Check your connection.',
    context: {
      ...context,
      refresh: () => {
        draw();
        asked.settled();
      },
    },
    retryInNotice: true,
  });
  // One asked for whose place never came is let go of, and gone to once it does (`heldBack.ts`).
  const asked = heldBack(context, load);
  const want = () => {
    load.want();
  };
  const dots = context.globe.addLayer(blackHoleDots(want, pick));
  const enter = (hole: string | null) => {
    context.change((state) => ({ ...state, hole }), 'step');
  };
  const door = context.globe.addLayer(
    blackHoleDoor(
      () => {
        enter(null);
      },
      () => {
        context.notify('The close-up could not load. Check your connection, then try again.');
        enter(null);
      },
    ),
  );
  return {
    closeUp: enter,
    visit(key, jd): void {
      visited = key === null ? null : { key, jd };
      asked.closeUp(key);
      if (key !== null) load.want();
      draw();
    },
    all: () => load.value() ?? [],
    listed: () => ({ holes: load.value(), load: load.report(true), want }),
    browse(): void {
      load.want();
      if (drawer()?.browse() === true) return;
      list ??= blackHoleList(pick);
      list.show(load.value(), load.report(true));
    },
    show(next: CensusShown | null): void {
      last = next;
      if (blackHoleName(next?.selected ?? '') !== undefined) load.want();
      asked.picked(next?.selected ?? null);
      draw();
    },
  };
}
