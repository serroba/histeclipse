/**
 * Fossils through deep time (PBDB) on the feature contract (#380): on the 540 Myr span, the finds
 * of four groups of animals and three of plants where they lay then, a count to tap in each cell; their chip and note
 * in the deep-time bar; each cell's card, with its genera's pictures once they load, and a way to
 * the tree of life through time.
 */

import { openAustralianMuseums } from '../../ui/australianMuseums';
import {
  fossilCard,
  fossilsAt,
  fossilsText,
  loadFossils,
  nearestFinds,
  type FossilsAt,
  type FossilCell,
  type Fossils,
} from '../../data/fossils';
import { isLineageGroup } from '../../data/lineages';
import { loadPictures, type Pictures } from '../../data/pictures';
import type { DeepNotePart } from '../../ui/deepChips';
import type { MarkerCardContent } from '../../ui/markerCard';
import { withDating } from '../../ui/datingSteps';
import { fromAFossil } from '../../explore/related';
import { layerTurned, roundMa } from '../../state/viewState';
import { formatMa } from '../../time/format';
import { errorMessage } from '../../util/errors';
import { loadOnce } from '../../state/loadOnce';
import { feature, type FeatureContext } from '../feature';
import { showOnly } from '../datedOnly';
import { fossilDating } from './dating';
import { onlyDatedFossils } from './datedOnly';
import { createFinds } from './finds';
import { lineageRecords, cellRecords } from './mapRecords';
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

// Keep the full dated catalogue reachable independently of the in-place branch.
function routes(context: FeatureContext<'cards' | 'tree'>, cell: FossilCell) {
  const genus = cell.genera[0]?.[0],
    group = cell.group;
  if (!isLineageGroup(group)) {
    return {
      action: {
        label: 'Land plants on the classification tree (undated)',
        run: () => {
          context.tree.openTree((tree) => {
            const index = tree.name.indexOf('Embryophyta');
            return index < 0 ? undefined : index;
          });
        },
      },
      more: [],
    };
  }
  if (genus === undefined) return { more: [] };
  const catalogue = {
    label: genus + ' on the tree through time',
    run: () => {
      context.tree.openLineages(group, genus);
    },
  };
  const unfold = context.cards.unfold;
  if (!unfold) return { action: catalogue, more: [] };
  return {
    action: {
      label: 'Enter the tree through ' + genus,
      run: () => {
        unfold(group, genus, cell);
      },
    },
    more: [{ ...catalogue, explain: 'Explore the full group and its fossil record through time.' }],
  };
}

export const fossilsFeature = feature({
  id: 'fossils',
  needs: ['cards', 'tree'],
  picks: 'fossil',
  deepChip: { label: 'Fossils', why: 'fossils' },
  // Shown in deep time, by the deep-time view (which watches the genus marked, #309).
  watches: () => [],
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
    let pictures: Pictures | null = null;
    let picturesLoading = false;
    let shown: string | null = null;
    // Whether a cell's card has opened a dating method's: pictures coming leave it be.
    let aside = false;
    let temperatureOn = false;
    // The moment shown, millions of years ago, for the time ladder.
    let shownMa = 0;

    function cardFor(key: string): MarkerCardContent | null {
      const fossils = load.value();
      if (fossils === null || at === null) return null;
      const cell = at.cells.find(
        (each) => `${each.group}:${String(each.latitude)}:${String(each.longitude)}` === key,
      );
      if (cell === undefined) return null;
      const { action, more } = routes(context, cell);
      const content: MarkerCardContent = {
        ...fossilCard(fossils, cell, at, pictures),
        fossilAge: String(at.from) + '–' + String(at.to) + ' Ma',
        // The climate of its time (#731), at the same moment.
        related: [
          ...more,
          ...fromAFossil(temperatureOn).map((step) => ({
            ...step,
            run: () => {
              context.change((state) => layerTurned(state, 'temperature', true));
            },
          })),
          {
            label:
              'Search fossil collections' + (cell.genera[0] ? ' for ' + cell.genera[0][0] : ''),
            explain: 'Find collection records by name, including specimens from other sites.',
            run: () => {
              openAustralianMuseums(context, cell.genera[0]?.[0]);
            },
          },
        ],
        ...(action ? { action } : {}),
      };
      // How they were dated (#1485): by the rock each was found in, as the database gives it.
      return withDating(
        content,
        {
          ...fossilDating(cell.count, () => cardFor(key) ?? content),
          only: showOnly(context),
          now: () => shownMa * 1e6,
        },
        (shown) => {
          aside = shown.title !== content.title;
          context.cards.show(shown);
        },
      );
    }

    let sites: ReturnType<typeof lineageRecords> = [];
    let pinned: Finds | null | undefined;
    function clear() {
      at = null;
      pinned = null;
      sites = [];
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
    function pick(key: string): void {
      const site = sites.find((pin) => pin.id === key);
      if (site) {
        shown = null;
        context.cards.atlas?.select(key);
        site.inspect();
        return;
      }
      const card = cardFor(key);
      if (card === null) return;
      shown = key;
      context.cards.atlas?.select(key);
      aside = false;
      context.cards.show(card);
      if (pictures !== null || picturesLoading) return;
      picturesLoading = true;
      loadPictures(`${context.base}data/fossil-pictures.json`, context.fetchJson).then(
        (loaded) => {
          pictures = loaded;
          // Its picture, if its card is still the one open.
          const again = shown === null ? null : cardFor(shown);
          if (context.cards.open() && !aside && again !== null) context.cards.show(again);
        },
        (error: unknown) => {
          picturesLoading = false;
          context.notify(`Could not load the fossils’ pictures: ${errorMessage(error)}`);
        },
      );
    }
    return {
      load: () => load.report(loadOn),
      // The dinosaurs' lines through time, from the layer's row in the Layers panel.
      action: () => ({
        label: 'Their tree through time',
        run: () => {
          context.change((state) => ({ ...state, lineages: { group: 'dinosaurs', pick: null } }));
        },
      }),
      deep(state, moment) {
        temperatureOn = state.layers.has('temperature');
        // Fossils are counted by 5 million years: a matter of the 540 Myr span.
        const on = state.deepScale === 'all' && state.layers.has('fossils');
        loadOn = on && moment !== null;
        if (moment === null || !on) {
          clear();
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
          return { offered, on: true, note: ['Fossils:', ...dated.note] };
        }
        const interval = grid(fossils, moment.ma);
        const marked = finds.shownAt(state.finds, moment.ma);
        if (pinned !== marked.finds) {
          pinned = marked.finds;
          sites = lineageRecords(
            marked,
            state.finds,
            (card) => {
              context.cards.show(card);
            },
            context.cards.unfold,
          );
          findsOnGlobe.update(
            pinned && sites.length ? { ...pinned, keys: sites.map((pin) => pin.id) } : pinned,
          );
        }
        const cells = interval.cells;
        context.cards.atlas?.offer('fossils', () => [...sites, ...cellRecords(cells, pick)]);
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
      pick,
      unpick() {
        shown = null;
      },
    };
  },
});
