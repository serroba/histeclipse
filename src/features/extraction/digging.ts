/**
 * Extraction's lights as who digs the fuel up (#2077), in place of who burns it: the two files,
 * fetched the first time the reader asks for them, the lights and the names on the globe, and
 * what is said of them. What they show is worked out in `dug.ts`.
 */

import { FuelDugBefore1980Schema, FuelDugSchema } from '../../data/fuelDug';
import { loadOnce, type LoadOnce } from '../../state/loadOnce';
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
  type Dug,
} from './dug';
import { kept } from './kept';
import type { Extraction } from './model';
import { producerLights } from './producerLights';

export function digging(context: FeatureContext<never>): {
  readonly load: LoadOnce<Dug>;
  /** Light the ground in a year, once the files have come; null takes the lights away. */
  update(shown: { readonly extraction: Extraction; readonly year: number } | null): void;
  /** Said of the lights in a year: nothing until the files have come. */
  told(year: number): {
    readonly note: string;
    /** The colours' key, where there are lights. */
    readonly key: typeof DUG_KEY;
    readonly said: string;
    readonly brief: ReturnType<typeof dugBrief>;
  } | null;
} {
  const file = (name: string) => `${context.base}data/extraction/${name}.json`;
  const load = loadOnce<Dug>({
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
      return {
        note: dugNote(dug, year),
        key: dugYear(dug, year) === null ? [] : DUG_KEY,
        said: dugSaid(dug, year),
        brief: dugBrief(dug, year),
      };
    },
  };
}
