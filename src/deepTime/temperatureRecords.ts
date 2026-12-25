/**
 * What each source of deep time's temperature says of a moment, and its line over a part of the
 * bar (#534): the figures the chart (`ui/temperatureChart.ts`) and its key show.
 */

import { isotopesAt, stageAt, type Isotopes, type StageMean } from '../data/deepTemperature';
import type { PaleoTempIndex } from '../data/paleoTemp';
import { meanAt, reachMa } from './temperatureModels';

/** What has loaded, each null until it has. */
export interface TemperatureRecords {
  readonly stages: readonly StageMean[] | null;
  readonly isotopes: Isotopes | null;
  readonly scotese: PaleoTempIndex | null;
  readonly cesm: PaleoTempIndex | null;
}

export type Source = 'phanda' | 'scotese' | 'cesm' | 'cenogrid';

/** The part of the bar the isotopes must fill to be drawn. */
const LANE_FROM = 1 / 3;
export type Points = readonly (readonly [number, number])[];
export type Span = readonly [oldest: number, youngest: number];

/** A model's mean at each of its maps in the span, and at the span's ends between them. */
export function modelMeans(index: PaleoTempIndex, [oldest, youngest]: Span): Points {
  const inside = index.frames.map(({ ma }) => ma).filter((ma) => ma > youngest && ma < oldest);
  return [youngest, ...inside, oldest].flatMap((ma) => {
    const mean = meanAt(index, ma);
    return mean === null ? [] : [[ma, mean] as const];
  });
}

/** One value of every stage in the span, as steps. */
export function stageSteps(
  stages: readonly StageMean[],
  [oldest, youngest]: Span,
  value: 'mean' | 'low' | 'high',
): Points {
  return stages
    .filter(({ top, base }) => top < oldest && base > youngest)
    .flatMap((stage) => [
      [Math.max(stage.top, youngest), stage[value]] as const,
      [Math.min(stage.base, oldest), stage[value]] as const,
    ]);
}

/** Whether the bar is close enough to show the isotopes' lane. */
export function laneShown([oldest, youngest]: Span, isotopes: Isotopes | null): boolean {
  const reach = isotopes?.at(-1)?.[0] ?? 0;
  return (Math.min(oldest, reach) - youngest) / (oldest - youngest) >= LANE_FROM;
}

const celsius = (value: number): string => value.toFixed(1).replace('-', '−');

export interface Reading {
  readonly source: Source;
  /** Its global mean, °C; null for the isotopes, and beyond its reach. */
  readonly mean: number | null;
  readonly text: string;
}

const beyond = (reach: number): string =>
  `— covers the last ${String(Math.round(reach))} million years`;

function stageReading(stages: readonly StageMean[], ma: number): Reading {
  const at = stageAt(stages, ma);
  if (at === null) {
    return { source: 'phanda', mean: null, text: beyond(stages.at(-1)?.base ?? 0) };
  }
  const now = stageAt(stages, 0);
  const today = now === null ? '' : `; its Holocene ${celsius(now.mean)} °C`;
  return {
    source: 'phanda',
    mean: at.mean,
    text: `${celsius(at.mean)} °C (5–95%: ${celsius(at.low)} to ${celsius(at.high)}) for the ${at.stage}${today}`,
  };
}

function modelReading(source: 'scotese' | 'cesm', index: PaleoTempIndex, ma: number): Reading {
  const [mean, now] = [meanAt(index, ma), meanAt(index, 0)];
  if (mean === null || now === null) return { source, mean, text: beyond(reachMa(index)) };
  return { source, mean, text: `${celsius(mean)} °C (today ${celsius(now)} °C)` };
}

function isotopeReading(isotopes: Isotopes, ma: number): Reading[] {
  const d18O = isotopesAt(isotopes, ma);
  if (d18O === null) return [];
  const said = d18O.toFixed(2).replace('-', '−');
  return [
    {
      source: 'cenogrid',
      mean: null,
      text: `δ¹⁸O ${said} ‰ in deep-sea shells, not a temperature: lower is warmer, or less ice`,
    },
  ];
}

/** What each source loaded says of a moment; its own today beside it, as their todays differ. */
export function temperatureReadings(records: TemperatureRecords, ma: number): Reading[] {
  const { stages, scotese, cesm, isotopes } = records;
  return [
    ...(stages === null ? [] : [stageReading(stages, ma)]),
    ...(scotese === null ? [] : [modelReading('scotese', scotese, ma)]),
    ...(cesm === null ? [] : [modelReading('cesm', cesm, ma)]),
    ...(isotopes === null ? [] : isotopeReading(isotopes, ma)),
  ];
}

/** How far the sources part at a moment; empty where fewer than two reach it. */
export function partText(readings: readonly Reading[]): string {
  const means = readings.flatMap(({ mean }) => (mean === null ? [] : [mean]));
  if (means.length < 2) return '';
  const apart = Math.max(...means) - Math.min(...means);
  return `They differ by ${apart.toFixed(1)} °C here.`;
}
