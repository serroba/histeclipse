/**
 * Extraction's lights as who digs the fuel up (#2077), in place of who burns it: the two files,
 * fetched the first time the reader asks for them, the lights and the names on the globe, and
 * what is said of them. What they show is worked out in `dug.ts`.
 */

import { FuelDugBefore1980Schema, FuelDugSchema } from '../../data/fuelDug';
import { loadOnce } from '../../state/loadOnce';
import { getJson } from '../../util/fetchJson';
import type { FeatureContext } from '../feature';
import {
  coalGlint,
  DUG_KEY,
  dugBrief,
  dugGlow,
  dugNote,
  dugSaid,
  dugYear,
  mostDug,
  topDiggers,
} from './dug';
import type { Side } from './ground';
import { kept } from './kept';
import { producerLights } from './producerLights';

export function digging(context: FeatureContext): Side {
  const file = (name: string) => `${context.base}data/extraction/${name}.json`;
  const load = loadOnce({
    fetch: async () => {
      const [older, recent] = await Promise.all([
        getJson(context.fetchJson, file('fuel-dug-before-1980'), FuelDugBefore1980Schema),
        getJson(context.fetchJson, file('fuel-dug'), FuelDugSchema),
      ]);
      return { older, recent };
    },
    what: 'the record of who digs the fuel',
    context,
  });
  const lights = context.globe.addLayer(producerLights);
  const scale = kept(mostDug);
  // The same list until the year changes, so the names are made once.
  const namedIn = kept(topDiggers);

  return {
    load,
    update(shown) {
      const dug = load.value();
      const year = shown === null || dug === null ? null : dugYear(dug, shown.year);
      if (shown === null || dug === null || year === null) {
        lights.update(null);
        return;
      }
      lights.update({
        glows: dugGlow(dug, year, scale(dug)),
        glints: coalGlint(shown.extraction, year),
        producers: namedIn(dug, year),
      });
    },
    told(year) {
      const dug = load.value();
      if (dug === null) return null;
      const held = dugYear(dug, year);
      return {
        evidence:
          held === null
            ? `digging recorded from ${String(dug.older.first)}`
            : `fuel dug up ${String(held)}`,
        note: dugNote(dug, year),
        key: held === null ? [] : DUG_KEY,
        said: dugSaid(dug, year),
        brief: dugBrief(dug, year),
      };
    },
  };
}
