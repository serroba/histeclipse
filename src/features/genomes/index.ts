/**
 * Ancient genomes (AADR) on the feature contract (#380): their file loads the first time the
 * layer is on; in historical time, the regions with genomes dated near the year, each a count to
 * tap for its card.
 */

import {
  cellRows,
  genomeCellCard,
  genomesNear,
  genomesNote,
  loadAncientGenomes,
  type AncientGenomes,
} from '../../data/ancientGenomes';
import type { Person } from '../../data/genomePeople';
import { loadOnce } from '../../state/loadOnce';
import { yearsAgo } from '../../sources/timeLadder';
import { withDating, type Dating } from '../../ui/datingSteps';
import type { MethodId } from '../../sources/datingMethods';
import type { MarkerCardContent } from '../../ui/markerCard';
import { calibrateFor } from '../calibrate';
import { everyAgain, showOnly } from '../datedOnly';
import { feature, travelPace, type FeatureContext } from '../feature';
import { genomeDating } from './dating';
import { keepDated, onlyGenomesText } from './datedOnly';
import { measuredSteps } from './measured';
import { genomeLayer } from './genomeLayer';
import { peopleLoader } from './people';
import './genomes.css';

/** How a region's people were dated, the curve for its hemisphere, and their own measurements. */
function cardDating(
  context: FeatureContext<'radiocarbon' | 'datingCard'>,
  people: readonly Person[],
  south: boolean,
): Omit<Dating, 'only'> {
  return {
    ...genomeDating(people),
    calibrate: calibrateFor(context, south),
    measured: measuredSteps(people, (sample) => {
      calibrateFor(context, south, sample)();
    }),
  };
}

export const genomesFeature = feature({
  id: 'genomes',
  needs: ['cards', 'timeline', 'radiocarbon', 'datingCard'],
  picks: 'genome',
  // On or off with its layer, in historical time; one dating method's alone (#1485).
  watches: (state) => [state.layers, state.ma, state.dated],
  mount(context) {
    const cellsOnGlobe = context.globe.addLayer(genomeLayer);
    const genomesLoad = loadOnce<AncientGenomes>({
      fetch: () => loadAncientGenomes(`${context.base}data/genomes/aadr.json`, context.fetchJson),
      what: 'the ancient genomes',
      context,
    });
    let loadOn = false;
    let said: string | null = null;
    let year = 0;
    // The dating method whose genomes alone show (#1485), or null for all.
    let dated: MethodId | null = null;
    const only = showOnly(context);
    // What was last drawn, so the moments of one year (many a second as time plays) cost nothing.
    let drawnFor = '';
    // While the years play, drawn a couple of times a second, not every frame (and not rested).
    const pace = travelPace(() => {
      context.refresh();
    });
    const peopleFor = peopleLoader(context.base, context.fetchJson);
    // Only the last region tapped opens, when its people have come.
    let picked = 0;

    return {
      show(state) {
        const on = state.layers.has('genomes') && state.ma === null;
        loadOn = on;
        const travelling = context.timeline.travelling();
        year = state.time.date.year;
        dated = state.dated;
        const key = `${String(on)}:${String(travelling)}:${genomesLoad.status()}:${String(year)}:${String(dated)}`;
        if (key === drawnFor) return;
        if (!on) {
          drawnFor = key;
          said = null;
          cellsOnGlobe.update(null);
          return;
        }
        const genomes = genomesLoad.value();
        if (genomes === null) {
          genomesLoad.want();
          said =
            genomesLoad.status() === 'failed'
              ? 'Could not load the ancient genomes.'
              : 'Loading the ancient genomes…';
          return;
        }
        if (!pace.due(travelling)) return;
        drawnFor = key;
        const near = genomesNear(genomes, year, keepDated(genomes, dated));
        said = genomesNote(near);
        if (dated !== null) said = `${said} ${onlyGenomesText(genomes, dated)}`;
        cellsOnGlobe.update(near.cells);
      },
      pick(cell) {
        const data = genomesLoad.value();
        if (data === null) return;
        const at = year;
        const keep = keepDated(data, dated);
        const rows = cellRows(data, Number(cell), at, keep);
        if (rows.length === 0) return;
        picked += 1;
        const ticket = picked;
        void peopleFor(data, rows).then((personAt) => {
          const card = genomeCellCard(data, Number(cell), at, personAt, keep);
          if (ticket !== picked || card === null) return;
          const people = rows.map(personAt).filter((person): person is Person => !!person);
          const south = (data.cells[Number(cell)]?.[0] ?? 0) < 0;
          const show = (content: MarkerCardContent): void => {
            context.cards.show(content);
          };
          show(
            withDating(
              card,
              { ...cardDating(context, people, south), only, now: () => yearsAgo(at) },
              show,
            ),
          );
        });
      },
      said: () => said,
      // Every genome again, from the Layers panel, while one method's alone show.
      action: () => everyAgain('Show every genome again', dated, only),
      load: () => genomesLoad.report(loadOn),
    };
  },
});
