/**
 * Fossils through deep time (PBDB) on the feature contract (#380): on the 540 Myr span, the finds
 * of four groups of animals and three of plants where they lay then, a count to tap in each cell;
 * their chip and note in the deep-time bar. A tap flies to a cell, and it is told of in the corner
 * of the view (`told.ts`), with a way to the fossil lineages through time.
 */

import { openAustralianMuseums } from '../../ui/australianMuseums';
import {
  fossilsAt,
  fossilsText,
  loadFossils,
  nearestFinds,
  type FossilsAt,
  type Fossils,
} from '../../data/fossils';
import type { DeepNotePart } from '../../ui/deepChips';
import type { Spot } from '../../ui/told/markers';
import { movesOverEarth, overEarth } from '../../ui/told/onEarth';
import { roundMa, type ViewState } from '../../state/viewState';
import { formatMa } from '../../time/format';
import { loadOnce } from '../../state/loadOnce';
import { feature } from '../feature';
import { showOnly } from '../datedOnly';
import { onlyDatedFossils } from './datedOnly';
import { createFinds } from './finds';
import { lineageSites, cellRecords, type LineageSite } from './mapRecords';
import { cellKey, fossilTeller, FOSSIL_NEEDS } from './told';
import { findsLayer, type Finds } from './findsLayer';
import { fossilLayer } from './fossilLayer';
import './fossils.css';

/**
 * The note under the bar: a key for each group found, what was found, and the source; with none
 * found, a jump to the nearest finds (#948).
 */
function note(at: FossilsAt, nearest: { ma: number; go: () => void } | null): DeepNotePart[] {
  return [
    ...at.totals.flatMap((total) =>
      total.count > 0 ? [{ key: `fossil-key is-${total.id}` }, ' '] : [],
    ),
    fossilsText(at),
    ...(nearest === null
      ? []
      : [' ', { text: `Go to the nearest finds, ${formatMa(nearest.ma)}`, run: nearest.go }]),
    ' Source: ',
    { text: 'the Paleobiology Database', href: 'https://paleobiodb.org' },
    ' (CC BY 4.0).',
  ];
}

/** Fossils are counted by 5 million years: a matter of the 540 Myr span. */
const shownIn = (state: ViewState): boolean =>
  state.deepScale === 'all' && state.layers.has('fossils');

export const fossilsFeature = feature({
  id: 'fossils',
  needs: FOSSIL_NEEDS,
  picks: 'fossil',
  deepChip: { label: 'Fossils', why: 'fossils' },
  // Drawn by the deep-time view (which watches the genus marked, #309). While on, where the view is:
  // fossils come near to are told of.
  watches: (state) => [state.ma !== null && shownIn(state) ? movesOverEarth(state) : null],
  mount(context) {
    const cellsOnGlobe = context.globe.addLayer(fossilLayer);
    const findsOnGlobe = context.globe.addLayer(findsLayer);
    const finds = createFinds(context);
    const load = loadOnce<Fossils>({
      fetch: () => loadFossils(`${context.base}data/fossils.json`, context.fetchJson),
      what: 'the fossils',
      context,
    });
    let loadOn = false;
    let at: FossilsAt | null = null;
    let temperatureOn = false;
    // The moment shown, millions of years ago, for the time ladder.
    let shownMa = 0;
    let sites: readonly LineageSite[] = [];
    let spots: readonly Spot[] = [];
    const teller = fossilTeller(context, () => ({
      fossils: load.value(),
      at,
      sites,
      ma: shownMa,
      temperatureOn,
    }));

    let pinned: Finds | null | undefined;
    function clear() {
      at = null;
      pinned = null;
      sites = [];
      spots = [];
      context.cards.atlas?.offer('fossils', null);
      cellsOnGlobe.update(null);
      findsOnGlobe.update(null);
    }
    // The selected branch has its own centred intervals, so its pins can
    // change halfway through a cell interval.
    function grid(fossils: Fossils, ma: number) {
      if (!at || ma < at.to || ma >= at.from) {
        at = fossilsAt(fossils, ma);
        cellsOnGlobe.update(at.cells);
      }
      return at;
    }
    /** What is marked now, for the teller: where the view is brought near one, it is told of. */
    function keep(state: ViewState): void {
      // Not with a genus's tree raised over them: a tap alone tells of one then.
      teller.keep(overEarth(state), spots, state.finds !== null || context.timeline.playing());
    }
    function mark(cells: FossilsAt['cells']): void {
      spots = [
        ...sites.map(({ id, point }) => ({ id, point })),
        // Of the groups in one place, the one found most comes last: coming near tells of it.
        ...[...cells]
          .sort((one, other) => one.count - other.count)
          .map((cell) => ({ id: cellKey(cell), point: cell })),
      ];
    }
    return {
      load: () => load.report(loadOn),
      show: keep,
      // The dinosaurs' lines through time, from the layer's row in the Layers panel.
      action: () => ({
        label: 'Their tree through time',
        run: () => {
          context.change((state) => ({ ...state, lineages: { group: 'dinosaurs', pick: null } }));
        },
      }),
      deep(state, moment) {
        temperatureOn = state.layers.has('temperature');
        const on = shownIn(state);
        loadOn = on && moment !== null;
        if (moment === null || !on) {
          clear();
          keep(state);
          return moment === null
            ? null
            : { offered: moment.scale === 'all', on: false, note: null };
        }
        const offered = moment.scale === 'all';
        const fossils = load.value();
        if (fossils === null) {
          load.want();
          const failed = load.status() === 'failed';
          return {
            offered,
            on: true,
            note: [failed ? 'Fossils: could not load.' : 'Fossils: loading…'],
          };
        }
        shownMa = moment.ma;
        // With a dating method picked (#1485): all of them, or, by any other, none.
        const dated = onlyDatedFossils(state.dated, showOnly(context));
        if (dated.hidden) {
          clear();
          keep(state);
          return { offered, on: true, note: ['Fossils:', ...dated.note] };
        }
        const before = at;
        const interval = grid(fossils, moment.ma);
        const marked = finds.shownAt(state.finds, moment.ma);
        if (pinned !== marked.finds) {
          pinned = marked.finds;
          sites = lineageSites(marked, state.finds, teller.read);
          findsOnGlobe.update(
            pinned && sites.length ? { ...pinned, keys: sites.map((pin) => pin.id) } : pinned,
          );
        }
        const cells = interval.cells;
        mark(cells);
        keep(state);
        // The same place, another five million years: what was found there is told again.
        if (before !== interval) teller.again();
        context.cards.atlas?.offer('fossils', () => [...sites, ...cellRecords(cells, teller.read)]);
        const ma = cells.length ? null : nearestFinds(fossils, moment.ma);
        const go = (): void => {
          if (ma !== null) context.change((state) => ({ ...state, ma: roundMa(ma) }));
        };
        return {
          offered,
          on: true,
          note: [
            ...note(interval, ma === null ? null : { ma, go }),
            ' ',
            {
              text: 'Browse fossil collections',
              run: () => {
                openAustralianMuseums(context);
              },
            },
            ...dated.note,
            ...marked.note,
          ],
        };
      },
      pick: teller.go,
      unpick: teller.unread,
    };
  },
});
