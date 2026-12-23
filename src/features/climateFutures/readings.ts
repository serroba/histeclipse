import type { FishSource } from './fishPlan';
import type { CropSource } from './cropSource';
import type { InlandSource } from './inlandSource';
import type { Gauges } from './gauges';
import type { FireSource } from './fireOutlook';
import type { DeficitSource } from './deficits';
import type { Exposure } from './exposure';
import type { Regions } from './regional';
/** The single-scenario panel and comparison use the same units, rounding and data gaps. */
import type { GeoPoint } from '../../core/geo';
import type { AmocProjections } from '../../data/amocProjections';
import { formatWarming, sampleWarming, type WarmingMap } from '../../data/warmingLevels';
import type { ScenarioId, WarmingLevel, WarmingVariable } from '../../data/warmingTypes';
import { hottestDayAt, type HottestDays } from './hottestDays';
import type { SeaLevels, seaLevelAt } from './seaLevel';

export interface LocalFields {
  readonly amoc: AmocProjections | null;
  readonly amocFailed: boolean;
  readonly heat: HottestDays | null;
  readonly heatFailed: boolean;
  readonly sea: SeaLevels | null;
  readonly seaFailed: boolean;
  readonly temperature: readonly WarmingMap[] | null;
  readonly precipitation: readonly WarmingMap[] | null;
}

export interface PlaceView {
  readonly regions?: Regions;
  readonly fisheries?: FishSource;
  readonly crops?: CropSource;
  readonly inland?: InlandSource;
  readonly gauges?: Gauges;
  readonly exposure?: Exposure;
  readonly rainfall?: Exposure;
  readonly fire?: FireSource;
  readonly deficits?: DeficitSource;
  readonly year: number;
  readonly scenario: ScenarioId;
  readonly level: WarmingLevel | null;
  readonly variable: WarmingVariable;
  readonly fields: LocalFields;
  readonly point: GeoPoint;
  readonly picked: boolean;
  readonly failed: boolean;
}

const SIGNAL = {
  robust: 'Models agree',
  conflicting: 'Models disagree',
  notRobust: 'Weak signal',
};

export interface Reading {
  readonly value: string;
  readonly note: string;
}

export function mapReading(view: PlaceView, variable: WarmingVariable): Reading {
  const map = view.fields[variable]?.find((item) => item.level === view.level);
  if (!map)
    return {
      value: '—',
      note: view.level === null ? 'Before first level' : view.failed ? 'Unavailable' : 'Loading…',
    };
  const sample = sampleWarming(map, view.point.latitude, view.point.longitude);
  return { value: formatWarming(variable, sample.value), note: SIGNAL[sample.agreement] };
}

export interface HeatView {
  point: GeoPoint;
  level: WarmingLevel | null;
  fields: { heat: HottestDays | null; heatFailed: boolean };
}

export function heatReading({ fields, level, point }: HeatView): Reading {
  const data = fields.heat;
  if (!data || level === null)
    return {
      value: '—',
      note: level === null ? 'Before first level' : fields.heatFailed ? 'Unavailable' : 'Loading…',
    };
  if (level === 3) {
    const at = (n: number) => hottestDayAt(data, n, point)?.change ?? '—';
    return {
      value: 'No 3°C map here',
      note: 'At 2°C global ' + at(2) + ' · At 4°C global ' + at(4),
    };
  }
  const result = hottestDayAt(data, level, point);
  return { value: result?.change ?? '—', note: result?.agreement ?? 'No data here' };
}

export interface AtlanticView {
  scenario: ScenarioId;
  year: number;
  fields: { amoc: AmocProjections | null; amocFailed: boolean };
}

function sv(n: number): string {
  return n.toFixed(1).replace('-', '−');
}

export function atlanticReading({ scenario, year, fields }: AtlanticView): Reading {
  const path = fields.amoc?.scenarios.find((item) => item.name === scenario);
  const row = path?.points[year - 2015];
  if (!path || !row)
    return { value: fields.amocFailed || fields.amoc ? 'Unavailable' : 'Loading…', note: '' };
  const [, mean, low, high] = row;
  const count = year === 2100 ? path.models2100 : path.models;
  return {
    value: sv(mean) + ' Sv',
    note: `${mean < 0 ? 'Weaker' : 'Stronger'} · ${String(count)} models · ${sv(low)} to ${sv(high)} Sv`,
  };
}

export function seaReading(
  { median, low, high }: ReturnType<typeof seaLevelAt>['global'],
  estimated = false,
): Reading {
  const cm = (m: number) => String(Math.round(100 * m)).replace('-', '−');
  return { value: (estimated ? '≈ ' : '') + cm(median) + ' cm', note: cm(low) + ' to ' + cm(high) };
}
