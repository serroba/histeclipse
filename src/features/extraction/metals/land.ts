/**
 * Metals' lights as the land mines took (#2078), in place of the countries a metal comes from: the
 * file, fetched the first time the reader asks for it, the lights, and what is said of them. What
 * they show is worked out in `landCleared.ts`.
 */

import { loadMinedLand } from '../../../data/minedLand';
import { loadOnce } from '../../../state/loadOnce';
import type { FeatureContext } from '../../feature';
import { kept } from '../kept';
import { DATED, DATED_HEART, UNDATED } from '../places/dated';
import { placesLayer } from '../places/placesLayer';
import type { Producer } from '../producers';
import {
  landBrief,
  landKey,
  landLight,
  landNote,
  landSaid,
  mostCleared,
  mostLand,
  stepsBy,
} from './landCleared';

const NONE: readonly Producer[] = [];

export function minedLand(context: FeatureContext) {
  const load = loadOnce({
    fetch: () => loadMinedLand(context.fetchJson),
    what: 'the land cleared for mines',
    context,
  });
  const unknown = context.globe.addLayer(placesLayer);
  const cleared = context.globe.addLayer(placesLayer);
  const scale = kept(mostLand);
  // The same until a step is over, so each is made once.
  const lit = kept(landLight);
  const named = kept(mostCleared);

  return {
    load,
    clear(): void {
      unknown.update(null);
      cleared.update(null);
    },
    /** Light the ground in a year, once the file has come, and give the countries to name. */
    light(year: number): readonly Producer[] {
      const land = load.value();
      const over = land === null ? 0 : stepsBy(land, year);
      if (land === null || over === 0) {
        this.clear();
        return NONE;
      }
      const at = land.cells;
      const light = lit(land, over, scale(land));
      unknown.update(
        light.unknown === null
          ? null
          : { at, light: light.unknown, tint: UNDATED, heart: UNDATED, adds: false },
      );
      cleared.update({
        at,
        light: light.cleared,
        tint: DATED,
        heart: DATED_HEART,
        adds: false,
      });
      return named(land, over);
    },
    /** Said of the land in a year: nothing until the file has come. */
    told(year: number) {
      const land = load.value();
      return land === null
        ? null
        : {
            note: landNote(land, year),
            key: landKey(land, year),
            said: landSaid(land, year),
            brief: landBrief(land, year),
          };
    },
  };
}
