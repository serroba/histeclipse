import type { GeoPoint } from '../../core/geo';
import { formatWarming, sampleWarming, type WarmingMap } from '../../data/warmingLevels';
import type { HereFact } from '../../sources/registry';
import { AGREEMENT } from './panel';

/** What the map on the globe says of the place. */
export function fieldHere(map: WarmingMap, { latitude, longitude }: GeoPoint): HereFact {
  const sample = sampleWarming(map, latitude, longitude);
  return {
    title: 'Climate futures',
    text: `At ${String(map.level)}°C of global warming, the projected annual ${map.variable} change here is ${formatWarming(map.variable, sample.value)} relative to 1850–1900. ${AGREEMENT[sample.agreement]}`,
    why: 'futures',
  };
}
