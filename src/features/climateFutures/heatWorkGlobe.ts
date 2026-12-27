/**
 * The working hours heat takes on the globe (#2060): the maps are read when the row is first
 * opened, and take the projected changes' place while it is open.
 */

import type { GeoPoint } from '../../core/geo';
import { hoursAt, loadHeatWork, type HeatWork, type HoursHere } from '../../data/heatWork';
import type { countryRings } from '../../data/namedPeriods';
import type { WarmingLevel } from '../../data/warmingTypes';
import { HISTORY_PAINT_ORDER, type LayerFactory } from '../../globe/layerHost';
import { coloured, drawBetween, type PackedMonth } from '../../globe/packedMaps';
import type { HereFact } from '../../sources/registry';
import { loadOnce } from '../../state/loadOnce';
import { packedOf, type Packed } from '../../util/packedImage';
import type { FeatureContext } from '../feature';
import { outline } from './climateLayer';
import { dayText, heatWorkColours, hoursText, levelName, mapFor } from './heatWorkModel';

type Countries = ReturnType<typeof countryRings> | null;

export interface HeatWorkFile {
  readonly maps: Pick<HeatWork, 'levels'> | null;
  readonly failed: boolean;
  /** Each level's hours at a place, coolest first; null at sea or before the maps are here. */
  readonly at: (place: GeoPoint) => readonly HoursHere[] | null;
}

interface Drawn {
  readonly packed: PackedMonth;
  readonly countries: Countries;
}

export const heatWorkLayer: LayerFactory<Drawn | null> = (host) => {
  const slot = host.historyPaint(HISTORY_PAINT_ORDER.heatWork);
  let shown: Drawn | null = null;
  return {
    update(next) {
      if (shown?.packed === next?.packed && shown?.countries === next?.countries) return;
      shown = next;
      host.container.dataset['heatWork'] = next === null ? 'off' : 'on';
      const map = next === null ? null : coloured(next.packed);
      slot.show(
        next === null || map === null
          ? null
          : (canvas) => {
              drawBetween(canvas, map, next.packed);
              if (next.countries !== null) outline(canvas, next.countries);
            },
      );
    },
  };
};

interface Ready {
  readonly maps: HeatWork;
  readonly drawn: readonly PackedMonth[];
  /** The pictures' own bytes, for the place's hours. */
  readonly bytes: readonly Packed[];
}

function ready(maps: HeatWork): Ready {
  const { north, south, most, levels } = maps;
  return {
    maps,
    drawn: levels.map(({ image }) => ({
      image,
      bound: most,
      north,
      south,
      colours: heatWorkColours,
    })),
    bytes: levels.map(({ image }) => packedOf(image)),
  };
}

export interface HeatWorkGlobe {
  /** The row was opened or shut. */
  readonly opened: (open: boolean) => void;
  /** The bar picked the map, or another in its place (#2403): the row opens or shuts with it. */
  readonly pick: (on: boolean) => void;
  /** Hear the bar's picks, as the row does. */
  readonly follow: (hear: (on: boolean) => void) => void;
  /** Whether the map is asked for on the page that tells it, here yet or not. */
  readonly wanted: () => boolean;
  /**
   * Draw the map for the highest level passed, if the page it is told on is up; whether it is on
   * the globe.
   */
  readonly show: (told: boolean, passed: WarmingLevel | null, countries: Countries) => boolean;
  readonly file: () => HeatWorkFile;
  /** Which of the study's maps is on the globe, coolest first; null while none is. */
  readonly shown: () => number | null;
  /** The place's hours, while a map is on the globe. */
  readonly here: (place: GeoPoint | null) => HereFact | null;
}

export function heatWorkGlobe(
  context: Pick<FeatureContext, 'fetchJson' | 'notify' | 'refresh' | 'globe'>,
): HeatWorkGlobe {
  const layer = context.globe.addLayer(heatWorkLayer);
  const load = loadOnce({
    fetch: () => loadHeatWork(context.fetchJson).then(ready),
    what: 'the maps of heat and work',
    context,
    retryInNotice: true,
  });
  let open = false;
  let wanted = false;
  let heard: ((on: boolean) => void) | null = null;
  let level: number | null = null;
  const at = (place: GeoPoint): readonly HoursHere[] | null => {
    const held = load.value();
    if (held === null) return null;
    const hours = held.bytes.flatMap((bytes) => hoursAt(bytes, held.maps, place) ?? []);
    return hours.length === held.bytes.length ? hours : null;
  };
  const opened = (now: boolean): void => {
    if (now === open) return;
    open = now;
    context.refresh();
  };
  return {
    opened,
    pick(on) {
      // At once, so the bar's pick shows; the row then says the same as it opens or shuts.
      opened(on);
      heard?.(on);
    },
    follow(hear) {
      heard = hear;
    },
    wanted: () => wanted,
    show(told, passed, countries) {
      wanted = told && open;
      if (wanted) load.want();
      const packed = wanted ? load.value()?.drawn[mapFor(passed)] : undefined;
      level = packed === undefined ? null : mapFor(passed);
      layer.update(packed === undefined ? null : { packed, countries });
      return packed !== undefined;
    },
    file: () => ({ maps: load.value()?.maps ?? null, failed: load.status() === 'failed', at }),
    shown: () => level,
    here(place) {
      const hours = level === null || place === null ? undefined : at(place)?.[level];
      if (hours === undefined || level === null) return null;
      const when = level === 0 ? `In ${levelName(0)}` : `At ${levelName(level)} of global warming`;
      return {
        title: 'Heat and work',
        text: `${when}, heat takes about ${hoursText(hours.lost)} a year here from a person doing heavy work in the shade: ${dayText(hours.lost)} of twelve hours’ work.`,
        why: 'futures',
      };
    },
  };
}
