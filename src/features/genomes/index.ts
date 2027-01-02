/**
 * Ancient genomes (AADR) on the feature contract (#380): their file loads the first time the
 * layer is on; in historical time, the regions with genomes dated near the year, each a count. A
 * tap flies to a region, and its places and the people found there (#2210) are told of in the corner
 * of the view (`told.ts`).
 */

import {
  genomesNear,
  genomesNote,
  loadAncientGenomes,
  type AncientGenomes,
} from '../../data/ancientGenomes';
import { loadOnce } from '../../state/loadOnce';
import type { MethodId } from '../../sources/datingMethods';
import type { ViewState } from '../../state/viewState';
import type { Spot } from '../../ui/told/markers';
import { movesOverEarth } from '../../ui/told/onEarth';
import { everyAgain, showOnly } from '../datedOnly';
import { feature, travelPace } from '../feature';
import { keepDated, onlyGenomesText } from './datedOnly';
import { genomeLayer } from './genomeLayer';
import { genomesKey } from './key';
import { genomesTold, TOLD_NEEDS } from './told';
import './genomes.css';

const shownIn = (state: ViewState): boolean => state.layers.has('genomes') && state.ma === null;

export const genomesFeature = feature({
  id: 'genomes',
  needs: [...TOLD_NEEDS, 'overPage'],
  picks: 'genome',
  // On or off with its layer, in historical time; one dating method's alone (#1485). While on, where
  // the view is: a region come near to is told of.
  watches: (state) => [
    state.layers,
    state.ma,
    state.dated,
    state.mode,
    state.focus,
    shownIn(state) ? movesOverEarth(state) : null,
  ],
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
    const key = genomesKey(context);
    const only = showOnly(context);
    // What was last drawn, so the moments of one year (many a second as time plays) cost nothing.
    let drawnFor = '';
    // While the years play, drawn a couple of times a second, not every frame (and not rested).
    const pace = travelPace(() => {
      context.refresh();
    });
    // The regions counted now, none while the layer is off.
    let marked: readonly Spot[] | null = null;
    const told = genomesTold(context, () => ({ data: genomesLoad.value(), year, dated }));

    function draw(state: ViewState): void {
      const on = shownIn(state);
      loadOn = on;
      const travelling = context.timeline.travelling();
      year = state.time.date.year;
      dated = state.dated;
      const drawing = `${String(on)}:${String(travelling)}:${genomesLoad.status()}:${String(year)}:${String(dated)}`;
      if (drawing === drawnFor) return;
      if (!on) {
        drawnFor = drawing;
        said = null;
        marked = null;
        key.clear();
        cellsOnGlobe.update(null);
        return;
      }
      const genomes = genomesLoad.value();
      if (genomes === null) {
        marked = [];
        genomesLoad.want();
        said =
          genomesLoad.status() === 'failed'
            ? 'Could not load the ancient genomes.'
            : 'Loading the ancient genomes…';
        return;
      }
      if (!pace.due(travelling)) return;
      drawnFor = drawing;
      const near = genomesNear(genomes, year, keepDated(genomes, dated));
      key.count(genomes, near, dated, travelling);
      said = genomesNote(near);
      if (dated !== null) said = `${said} ${onlyGenomesText(genomes, dated)}`;
      cellsOnGlobe.update(near.cells);
      marked = near.cells.map((cell) => ({ id: String(cell.cell), point: cell }));
    }

    return {
      show(state) {
        draw(state);
        key.show(state);
        told.keep(state, marked);
      },
      pick: told.pick,
      said: () => said,
      // Every genome again, from the Layers panel, while one method's alone show; else the century
      // with the most, where this one has few (#2212).
      action: () => everyAgain('Show every genome again', dated, only) ?? key.offer(),
      load: () => genomesLoad.report(loadOn),
    };
  },
});
