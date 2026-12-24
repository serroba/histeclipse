/**
 * The records drawn under the years' slider, each with its layer on: carbon dioxide in the air
 * (#1445), and global temperature, the ice ages' chart cut to the years shown. Each loaded the
 * first time its layer is on over the years. Past today both carry on as the emissions paths
 * (#2180), loaded the first time the years shown reach them.
 */

import { loadAtmosphere } from '../../data/atmosphere';
import { loadPathways } from '../../data/emissions';
import { loadHoloceneTemperature } from '../../data/holoceneTemperature';
import { loadWarmingLevels } from '../../data/warmingLevels';
import { loadWarmingSeries } from '../../data/warmingSeries';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import type { PartContext } from '../part';
import { co2Shown, createCo2Strip } from './co2Strip';
import { createTemperatureStrip, temperatureShown } from './temperatureStrip';
import { createWarmingScale, levelsShown, type WarmingScaleActions } from './warmingScale';

export interface RecordStrips {
  readonly co2: HTMLElement;
  readonly temperature: HTMLElement;
  /** The warming levels behind us and ahead, under the temperature (#2183). */
  readonly levels: HTMLElement;
  /** Draw them for the view and the years shown. */
  show(state: ViewState, shown: { readonly first: number; readonly last: number }): void;
}

/**
 * The strips, each record loaded by `once` when first wanted; dragged along either, the years go
 * to the year `onYear` hears.
 */
export function recordStrips(
  context: Pick<PartContext, 'base' | 'fetchJson' | 'why'>,
  once: <T>(what: string, fetch: () => Promise<T>) => LoadOnce<T>,
  onYear: (year: number) => void,
  onLevels: WarmingScaleActions,
): RecordStrips {
  const { base, fetchJson } = context;
  const co2 = createCo2Strip(onYear, context.why('air', 'Air'));
  const temperature = createTemperatureStrip(onYear, context.why('temperature', 'Temperature'));
  const atmosphere = once('the air’s carbon dioxide', () =>
    loadAtmosphere(`${base}data/atmosphere.json`, fetchJson),
  );
  const records = once('the temperature over the years', () =>
    loadHoloceneTemperature(`${base}data/holocene-temperature.json`, fetchJson),
  );
  const pathways = once('the paths’ carbon dioxide', () =>
    loadPathways(`${base}data/ssp-pathways/index.json`, fetchJson),
  );
  const warming = once('the paths’ warming', () => loadWarmingSeries(base, fetchJson));
  const crossings = once('the warming levels', () =>
    loadWarmingLevels(`${base}data/warming-levels/index.json`, fetchJson),
  );
  const levels = createWarmingScale(onLevels);
  return {
    co2: co2.root,
    temperature: temperature.root,
    levels: levels.root,
    show(state, shown) {
      co2.render(co2Shown(state, atmosphere, shown, pathways));
      temperature.render(temperatureShown(state, records, shown, warming));
      levels.render(levelsShown(state, records, shown, crossings));
    },
  };
}
