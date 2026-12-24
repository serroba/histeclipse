/**
 * Ancient genomes (AADR) on the feature contract (#380): their file loads the first time the
 * layer is on; in historical time, the regions with genomes dated near the year, each a count to
 * tap. Tapped, the globe goes in to the region and marks its places one by one (#2209), each with
 * a card of the people found there; Back, or zooming out, counts the region again.
 */

import {
  genomesNear,
  genomesNote,
  loadAncientGenomes,
  type AncientGenomes,
  type KeepDating,
} from '../../data/ancientGenomes';
import { loadOnce } from '../../state/loadOnce';
import type { MethodId } from '../../sources/datingMethods';
import { everyAgain, showOnly } from '../datedOnly';
import { feature, travelPace, type FeatureContext } from '../feature';
import { regionCard } from './card';
import { keepDated, onlyGenomesText } from './datedOnly';
import { genomeLayer, type GenomesDrawn } from './genomeLayer';
import { placeOpener } from './openPlace';
import { placesIn, regionCell, type GenomePlace } from './places';
import { followRegion, type Region } from './region';
import './genomes.css';

/** The regions counted near a year, and the places of the one gone in to. */
function drawnAt(
  data: AncientGenomes,
  near: ReturnType<typeof genomesNear>,
  region: string | null,
  year: number,
  keep: KeepDating,
): GenomesDrawn {
  const inside = regionCell(data, region);
  return {
    cells: near.cells.filter((each) => each.cell !== inside),
    places: inside === null ? [] : placesIn(data, inside, year, keep),
  };
}

/** Go in to a region: straight to its people where it has one place, else to its places. */
function goIn(
  context: FeatureContext<'cards'>,
  region: Region,
  data: AncientGenomes,
  cell: number,
  places: readonly GenomePlace[],
  open: (place: GenomePlace) => void,
): void {
  const [first, ...others] = places;
  if (first === undefined) return;
  region.enter(data, cell, places);
  if (others.length === 0) open(first);
  else context.cards.show(regionCard(places, open));
}

export const genomesFeature = feature({
  id: 'genomes',
  needs: ['cards', 'camera', 'timeline', 'radiocarbon', 'datingCard'],
  picks: 'genome',
  // On or off with its layer, in historical time; one dating method's alone (#1485); in a region.
  watches: (state) => [state.layers, state.ma, state.dated, state.genomeRegion],
  mount(context) {
    const pins = context.globe.addLayer(genomeLayer);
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
    const region = followRegion(context);
    const opener = placeOpener(context, only);

    return {
      show(state) {
        const on = state.layers.has('genomes') && state.ma === null;
        loadOn = on;
        const travelling = context.timeline.travelling();
        year = state.time.date.year;
        dated = state.dated;
        region.follow(state.genomeRegion);
        const key = `${String(on)}:${String(travelling)}:${genomesLoad.status()}:${String(year)}:${String(dated)}:${String(region.key())}`;
        if (key === drawnFor) return;
        if (!on) {
          drawnFor = key;
          said = null;
          pins.update(null);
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
        const keep = keepDated(genomes, dated);
        const near = genomesNear(genomes, year, keep);
        said = genomesNote(near);
        if (dated !== null) said = `${said} ${onlyGenomesText(genomes, dated)}`;
        pins.update(drawnAt(genomes, near, region.key(), year, keep));
      },
      pick(id) {
        const data = genomesLoad.value();
        if (data === null) return;
        const tapped = /^place-(\d+)$/.exec(id)?.[1];
        const cell = tapped === undefined ? Number(id) : regionCell(data, region.key());
        if (cell === null) return;
        const places = placesIn(data, cell, year, keepDated(data, dated));
        const open = (place: GenomePlace): void => {
          opener.open(data, place, year);
        };
        if (tapped === undefined) goIn(context, region, data, cell, places, open);
        else places.filter((each) => each.place === Number(tapped)).forEach(open);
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
