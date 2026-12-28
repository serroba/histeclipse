/**
 * Extraction's lights as the wells drilled for oil and gas (#2077), in place of whole countries:
 * the file, fetched the first time the reader asks for them, the lights, the names of countries
 * whose wells are in no public list, and what is said of them. What they show is worked out in
 * `wellsDrilled.ts`.
 */

import { loadWells } from '../../../data/oilGasWells';
import { loadOnce } from '../../../state/loadOnce';
import type { FeatureContext } from '../../feature';
import type { Side } from '../ground';
import { kept } from '../kept';
import { producerLights } from '../producerLights';
import { DATED, DATED_HEART, UNDATED } from './dated';
import { placesLayer } from './placesLayer';
import {
  datedLight,
  decadesBy,
  mostWells,
  notListed,
  undatedLight,
  wellsBrief,
  wellsKey,
  wellsNote,
  wellsSaid,
} from './wellsDrilled';

export function wells(context: FeatureContext): Side {
  const load = loadOnce({
    fetch: () => loadWells(context.fetchJson),
    what: 'the oil and gas wells',
    context,
  });
  // The undated under the dated: where a place has both, the date is the news.
  const undated = context.globe.addLayer(placesLayer);
  const dated = context.globe.addLayer(placesLayer);
  const names = context.globe.addLayer(producerLights);
  const scale = kept(mostWells);
  // The same until a decade is over, so each is made once.
  const lit = kept(datedLight);
  const litUndated = kept(undatedLight);
  const named = kept(notListed);
  const note = kept(wellsNote);
  const said = kept(wellsSaid);

  return {
    load,
    update(shown) {
      const drilled = load.value();
      const over = shown === null || drilled === null ? 0 : decadesBy(drilled, shown.year);
      if (drilled === null || over === 0) {
        undated.update(null);
        dated.update(null);
        names.update(null);
        return;
      }
      const most = scale(drilled);
      const at = drilled.cells;
      const light = litUndated(drilled, over, most);
      undated.update(
        light === null ? null : { at, light, tint: UNDATED, heart: UNDATED, adds: false },
      );
      dated.update({
        at,
        light: lit(drilled, over, most),
        tint: DATED,
        heart: DATED_HEART,
        adds: false,
      });
      names.update({ glows: [], glints: [], producers: named(drilled) });
    },
    told(year) {
      const drilled = load.value();
      if (drilled === null) return null;
      const over = decadesBy(drilled, year);
      return {
        evidence:
          over === 0
            ? `wells shown after the ${String(drilled.decades[0])}s`
            : over === drilled.decades.length
              ? `wells to ${String(drilled.last)} + undated`
              : `wells before ${String(drilled.decades[over])}`,
        note: note(drilled, year),
        key: wellsKey(drilled, year),
        said: said(drilled, year),
        brief: wellsBrief(drilled, year),
      };
    },
  };
}
