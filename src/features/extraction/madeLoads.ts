/**
 * The two studies of what people have made (#2080) as they load, and what the halo and its list
 * show of them: the weight of it all with Extraction on, for the list; the other study, with its
 * countries, only when that weight is what the halo carries.
 */

import {
  HumanMadeMassSchema,
  MaterialStocksByCountrySchema,
  MaterialStocksSchema,
} from '../../data/materialStocks';
import { loadOnce, type LoadOnce, type LoadOnceOptions } from '../../state/loadOnce';
import { getJson, type Fetch } from '../../util/fetchJson';
import type { Stocks } from './built';
import type { HaloCurve } from './curve';
import { kept } from './kept';
import { madeCurve, madeNote, madeSaid, madeShort, type HumanMadeMass } from './madeCurve';

export interface MadeLoads {
  /** The weight of all people have made, and of living things. */
  readonly mass: LoadOnce<HumanMadeMass>;
  /** Another study's, with the countries'. */
  readonly stocks: LoadOnce<Stocks>;
}

export function madeLoads(
  context: LoadOnceOptions<unknown>['context'] & {
    readonly base: string;
    readonly fetchJson: Fetch;
  },
): MadeLoads {
  const file = (name: string) => `${context.base}data/extraction/${name}.json`;
  const mass = loadOnce<HumanMadeMass>({
    fetch: () => getJson(context.fetchJson, file('human-made-mass'), HumanMadeMassSchema),
    what: 'the weight of what we’ve made',
    context,
  });
  const stocks = loadOnce<Stocks>({
    fetch: async () => {
      const [world, byCountry] = await Promise.all([
        getJson(context.fetchJson, file('material-stocks'), MaterialStocksSchema),
        getJson(
          context.fetchJson,
          file('material-stocks-by-country'),
          MaterialStocksByCountrySchema,
        ),
      ]);
      return { world, byCountry };
    },
    what: 'where what we’ve made stands',
    context,
  });
  return { mass, stocks };
}

/** What is shown of a curve with words of its own: nothing, or no words, until it has loaded. */
export interface OwnShown {
  readonly load: LoadOnce<unknown>;
  readonly curve: () => HaloCurve | null;
  readonly short: (year: number) => string;
  readonly note: (year: number) => string;
  readonly said: (year: number) => string;
}

export function madeWhile({ mass, stocks }: MadeLoads): OwnShown {
  const laid = kept(madeCurve);
  const world = () => stocks.value()?.world ?? null;
  const once = <T>(show: (weighed: HumanMadeMass) => T, before: T): T => {
    const weighed = mass.value();
    return weighed === null ? before : show(weighed);
  };
  return {
    load: mass,
    curve: () => once<HaloCurve | null>((weighed) => laid(weighed, world()), null),
    short: (year: number) => once((weighed) => madeShort(weighed, year), ''),
    note: (year: number) => once((weighed) => madeNote(weighed, year), ''),
    said: (year: number) => once((weighed) => madeSaid(weighed, world(), year), ''),
  };
}
