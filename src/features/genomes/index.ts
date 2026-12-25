/**
 * Ancient genomes (AADR) on the feature contract (#380): their file loads the first time the
 * layer is on; in historical time, the regions with genomes dated near the year, each a count to
 * tap for its places and the people found there (#2210).
 */

import {
  cellRows,
  genomesNear,
  genomesNote,
  loadAncientGenomes,
  type AncientGenomes,
} from '../../data/ancientGenomes';
import { loadOnce } from '../../state/loadOnce';
import type { MethodId } from '../../sources/datingMethods';
import type { ViewState } from '../../state/viewState';
import { everyAgain, showOnly } from '../datedOnly';
import { feature, travelPace } from '../feature';
import { keepDated, onlyGenomesText } from './datedOnly';
import { genomeLayer } from './genomeLayer';
import { genomesKey } from './key';
import { regionOpener } from './openRegion';
import { storyPicked, storyTeller } from './openStory';
import './genomes.css';

export const genomesFeature = feature({
  id: 'genomes',
  needs: ['cards', 'timeline', 'radiocarbon', 'datingCard', 'overPage', 'camera'],
  picks: 'genome',
  // On or off with its layer, in historical time; one dating method's alone (#1485).
  watches: (state) => [state.layers, state.ma, state.dated, state.mode, state.focus],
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
    const tell = storyTeller(
      context,
      () => opener,
      () => ({ data: genomesLoad.value(), year, dated }),
    );
    const opener = regionOpener(context, only, tell);

    function draw(state: ViewState): void {
      const on = state.layers.has('genomes') && state.ma === null;
      loadOn = on;
      const travelling = context.timeline.travelling();
      year = state.time.date.year;
      dated = state.dated;
      const drawing = `${String(on)}:${String(travelling)}:${genomesLoad.status()}:${String(year)}:${String(dated)}`;
      if (drawing === drawnFor) return;
      if (!on) {
        drawnFor = drawing;
        said = null;
        key.clear();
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
      drawnFor = drawing;
      const near = genomesNear(genomes, year, keepDated(genomes, dated));
      key.count(genomes, near, dated, travelling);
      said = genomesNote(near);
      if (dated !== null) said = `${said} ${onlyGenomesText(genomes, dated)}`;
      cellsOnGlobe.update(near.cells);
    }

    return {
      show(state) {
        draw(state);
        key.show(state);
      },
      pick(cell) {
        const story = storyPicked(cell);
        if (story !== undefined) tell(story);
        const data = genomesLoad.value();
        if (story !== undefined || data === null) return;
        const keep = keepDated(data, dated);
        const rows = cellRows(data, Number(cell), year, keep);
        if (rows.length === 0) return;
        const south = (data.cells[Number(cell)]?.[0] ?? 0) < 0;
        opener.open(data, { rows, south, year, keep });
      },
      unpick() {
        opener.cancel();
      },
      said: () => said,
      // Every genome again, from the Layers panel, while one method's alone show; else the century
      // with the most, where this one has few (#2212).
      action: () => everyAgain('Show every genome again', dated, only) ?? key.offer(),
      load: () => genomesLoad.report(loadOn),
    };
  },
});
