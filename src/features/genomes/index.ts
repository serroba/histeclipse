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
import { everyAgain, showOnly } from '../datedOnly';
import { feature, travelPace } from '../feature';
import { keepDated, onlyGenomesText } from './datedOnly';
import { genomeLayer } from './genomeLayer';
import { regionOpener } from './openRegion';
import './genomes.css';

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
    const opener = regionOpener(context, only);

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
        const rows = cellRows(data, Number(cell), year, keepDated(data, dated));
        if (rows.length === 0) return;
        const south = (data.cells[Number(cell)]?.[0] ?? 0) < 0;
        opener.open(data, { rows, south, year });
      },
      unpick() {
        opener.cancel();
      },
      said: () => said,
      // Every genome again, from the Layers panel, while one method's alone show.
      action: () => everyAgain('Show every genome again', dated, only),
      load: () => genomesLoad.report(loadOn),
    };
  },
});
