/**
 * One genus's finds on the globe (#309), or a group of genera's: the `finds` the link names, from
 * its group's lines through time (PBDB, `public/data/time-tree/`), each group's file loaded the
 * first time it is asked for. At each moment, the sites to ring and what the note says of them.
 */

import { findsAt, findsOf } from '../../data/fossilFinds';
import type { LineageGroup, Lineages } from '../../data/lineages';
import type { FossilFinds } from '../../state/viewState';
import { roundMa } from '../../state/viewState';
import { formatMa } from '../../time/format';
import type { DeepNotePart } from '../../ui/deepChips';
import { loadOnce, type LoadOnce } from '../../state/loadOnce';
import type { FeatureContext } from '../feature';
import type { Finds } from './findsLayer';

export interface FindsShown {
  readonly name?: string;
  readonly genus?: boolean;
  readonly finds: Finds | null;
  /** What the note adds: its sites, or where the nearest are, and a way to stop marking it. */
  readonly note: readonly DeepNotePart[];
}

/** Keep one branch while the clock moves. Some genera have children too, so
 * only a leaf can use its own track without gathering descendant records. */
function branch(lineages: Lineages, pbdb: number) {
  const node = lineages.nodes.find((each) => each.pbdb === pbdb);
  if (!node) return undefined;
  const track = node.children.length ? findsOf(lineages, node.index) : node.track;
  const { stepMa } = lineages;
  let pins: Finds | undefined;
  function at(ma: number) {
    // A gap's nearest find can change within the same interval. Only reuse
    // a populated set of sites, whose dates are centred on the rounded step.
    if (pins && pins.sites[0]?.ma === Math.round(ma / stepMa) * stepMa)
      return { pins, nearest: null };
    const { sites, nearest } = findsAt(track, ma, stepMa);
    pins = { group: lineages.id, sites };
    return { pins, nearest };
  }
  return { lineages, node, at };
}

/** What the note says of a genus's finds at a moment, and its ways on. */
function findsNote(
  name: string,
  shown: { readonly sites: number; readonly nearest: number | null; readonly within: number },
  go: (ma: number) => void,
  map: () => void,
  stop: () => void,
): DeepNotePart[] {
  const around = `within ${String(shown.within)} million years of this moment`;
  const said =
    shown.sites > 0
      ? `${name}, ringed: found at ${String(shown.sites)} ${shown.sites === 1 ? 'site' : 'sites'} ${around}.`
      : `${name}: no finds ${around}.`;
  const { nearest } = shown;
  return [
    ' ',
    { text: said, testId: 'fossil-finds' },
    ...(nearest === null
      ? []
      : [
          ' ',
          {
            text: `Go to its nearest finds, ${formatMa(nearest)}`,
            run: () => {
              go(nearest);
            },
          },
        ]),
    ' ',
    { text: 'View on the map through time', run: map },
    ' ',
    { text: `Stop marking ${name}`, run: stop },
  ];
}

export function createFinds(context: FeatureContext<'tree'>): {
  shownAt(finds: FossilFinds | null, ma: number): FindsShown;
} {
  const groups = new Map<LineageGroup, LoadOnce<Lineages>>();
  function group(id: LineageGroup): LoadOnce<Lineages> {
    let load = groups.get(id);
    if (load === undefined) {
      load = loadOnce({
        fetch: () => context.tree.loadGroup(id),
        what: 'the genera’s finds',
        context,
        retryInNotice: true,
      });
      groups.set(id, load);
    }
    return load;
  }
  const none: FindsShown = { finds: null, note: [] };
  let selected: ReturnType<typeof branch>;

  return {
    shownAt(finds, ma) {
      if (finds === null) return none;
      const load = group(finds.group);
      const lineages = load.value();
      if (lineages === null) {
        load.want();
        return {
          finds: null,
          note: [
            load.status() === 'failed' ? ' Its finds could not load.' : ' Its finds: loading…',
          ],
        };
      }
      const stop = (): void => {
        context.change((state) => ({ ...state, finds: null }));
      };
      if (selected?.lineages !== lineages || selected.node.pbdb !== finds.pbdb)
        selected = branch(lineages, finds.pbdb);
      if (!selected) {
        return {
          finds: null,
          note: [
            ' The genus to mark is not among the lines through time.',
            ' ',
            {
              text: 'Stop marking it',
              run: stop,
            },
          ],
        };
      }
      const { node } = selected;
      const { pins, nearest } = selected.at(ma);
      return {
        name: node.name,
        genus: node.track.length > 0,
        finds: pins,
        note: findsNote(
          node.name,
          { sites: pins.sites.length, nearest, within: lineages.stepMa / 2 },
          (to) => {
            context.change((state) => ({ ...state, ma: roundMa(to) }));
          },
          () => {
            context.change((state) => ({
              ...state,
              lineages: {
                group: finds.group,
                pick: finds.pbdb,
                at: roundMa(state.ma ?? ma),
                ...(finds.site === undefined ? {} : { site: finds.site }),
              },
            }));
          },
          stop,
        ),
      };
    },
  };
}
