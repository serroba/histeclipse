/**
 * Extraction's lights as the places fuel comes from (#2077), in place of whole countries: the
 * file, fetched the first time the reader asks for them, the lights and the names on the globe,
 * and what is said of them. What they show is worked out in `flares.ts`.
 */

import { loadFlares } from '../../../data/gasFlares';
import { loadOnce } from '../../../state/loadOnce';
import type { FeatureContext } from '../../feature';
import type { Side } from '../ground';
import { kept } from '../kept';
import { producerLights } from '../producerLights';
import {
  FLAME,
  FLARE_KEY,
  HOTTEST,
  flareBrief,
  flareLight,
  flareNote,
  flareSaid,
  flareYear,
  mostBurned,
  topFlarers,
} from './flares';
import { placesLayer } from './placesLayer';

export function places(context: FeatureContext): Side {
  const load = loadOnce({
    fetch: () => loadFlares(context.fetchJson),
    what: 'the fires at oil and gas fields',
    context,
  });
  const fires = context.globe.addLayer(placesLayer);
  const names = context.globe.addLayer(producerLights);
  const scale = kept(mostBurned);
  // The same until the year changes, so each is made once.
  const lit = kept(flareLight);
  const named = kept(topFlarers);

  return {
    load,
    update(shown) {
      const flares = load.value();
      const year = shown === null || flares === null ? null : flareYear(flares, shown.year);
      if (flares === null || year === null) {
        fires.update(null);
        names.update(null);
        return;
      }
      const light = lit(flares, year, scale(flares));
      fires.update({ at: flares.flares, light, tint: FLAME, heart: HOTTEST, adds: true });
      names.update({ glows: [], glints: [], producers: named(flares, year) });
    },
    told(year) {
      const flares = load.value();
      if (flares === null) return null;
      const held = flareYear(flares, year);
      return {
        evidence:
          held === null
            ? `gas fires tracked from ${String(flares.first)}`
            : `gas fires ${String(held)}`,
        note: flareNote(flares, year),
        key: held === null ? [] : FLARE_KEY,
        said: flareSaid(flares, year),
        brief: flareBrief(flares, year),
      };
    },
  };
}
