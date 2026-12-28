/**
 * Extraction's lights as where what people have made stands (#2080), while the halo carries its
 * weight, and the names of the countries with the most. What they show is worked out in `built.ts`;
 * their files come with the halo's white line (`carried.ts`).
 */

import type { LoadOnce } from '../../state/loadOnce';
import type { FeatureContext } from '../feature';
import {
  builtBrief,
  builtGlow,
  builtNote,
  builtSaid,
  builtYear,
  mostBuilt,
  topBuilt,
} from './built';
import type { Stocks } from './built';
import type { Side } from './ground';
import { kept } from './kept';
import { producerLights } from './producerLights';

export function building(context: FeatureContext, load: LoadOnce<Stocks>): Side {
  const lights = context.globe.addLayer(producerLights);
  const scale = kept(mostBuilt);
  // The same list until the year changes, so the names are made once.
  const namedIn = kept(topBuilt);
  return {
    load,
    update(shown) {
      const stocks = load.value();
      const year = shown === null || stocks === null ? null : builtYear(stocks, shown.year);
      if (stocks === null || year === null) {
        lights.update(null);
        return;
      }
      lights.update({
        glows: builtGlow(stocks, year, scale(stocks)),
        glints: [],
        producers: namedIn(stocks, year),
      });
    },
    told(year) {
      const stocks = load.value();
      if (stocks === null) return null;
      const held = builtYear(stocks, year);
      return {
        evidence:
          held === null
            ? `stocks from ${String(stocks.byCountry.first)}`
            : `stocks by country ${String(held)}`,
        note: builtNote(stocks, year),
        key: [],
        said: builtSaid(stocks, year),
        brief: builtBrief(stocks, year),
      };
    },
  };
}
