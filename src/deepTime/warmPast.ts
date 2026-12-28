/**
 * The warm periods' maps in deep time (#533): which one colours the globe, and what is said of
 * it. A map is a snapshot of one moment, so it shows only there; a moment away, the models that
 * run through time colour the globe again.
 */

import type { WarmPast } from '../data/warmPast';
import { roundMa, type DeepScale } from './scale';

export type WarmPeriod = WarmPast['periods'][number];
export type WarmMap = WarmPeriod['maps'][number];

/** A map as a link names it: its period, `:` and its id, `mpwp:pliomip2`. */
export const warmKey = (period: WarmPeriod, map: WarmMap): string => `${period.id}:${map.id}`;

/** The moment a period's maps are of, Ma, as the view keeps it. */
export const warmMa = (period: WarmPeriod): number => roundMa(period.yearsAgo / 1e6);

/** The scale a moment is read on: the ice ages' 800,000 years, or all 540 million. */
export const warmScale = (ma: number): DeepScale => (ma <= 0.8 ? 'ice' : 'all');

export interface WarmShown {
  readonly period: WarmPeriod;
  readonly map: WarmMap;
}

/** The map a link's `picked` names, while the globe is at its moment; otherwise null. */
export function warmShown(index: WarmPast, picked: string | null, ma: number): WarmShown | null {
  const all = index.periods.flatMap((period) => period.maps.map((map) => ({ period, map })));
  return (
    all.find(({ period, map }) => warmKey(period, map) === picked && warmMa(period) === ma) ?? null
  );
}

/** "+3.3 °C", "−0.4 °C", and "0.0 °C" with no sign. */
export function changeText(celsius: number): string {
  const size = Math.abs(celsius).toFixed(1);
  const sign = size === '0.0' ? '' : celsius < 0 ? '−' : '+';
  return `${sign}${size} °C`;
}

/** What the papers say of each period, beyond its figures. */
const REMARKS: Readonly<Record<string, string>> = {
  lig127k:
    'Earth’s orbit gave the north stronger summers rather than a warmer year: set June–August beside the annual mean ([Otto-Bliesner et al. 2021](ottoBliesner2021)).',
  mpwp: 'The air held about 400 ppm of CO₂, and the poles warmed 2.3 times as much as the world ([Haywood et al. 2020](haywood2020)).',
};

export const SEA_CITED: Readonly<Record<string, string>> = {
  dutton2015: '[Dutton et al. 2015](dutton2015)',
  dumitru2019: '[Dumitru et al. 2019](dumitru2019)',
};

/** How high the sea stood, a sentence for each source. */
function seaText({ source, low, high, best, note }: WarmPeriod['seaLevel'][number]): string {
  const cited = `(${SEA_CITED[source] ?? source})`;
  if (low === undefined || high === undefined) return `${note.replace(/\.$/, '')} ${cited}.`;
  const likely = best === undefined ? '' : `, most likely ${String(best)} m`;
  return `The sea stood ${String(low)} to ${String(high)} m above today’s${likely} ${cited}.`;
}

/** The map shown in words, with citations: its mean, how far the models part, and the sea. */
export function warmText(index: WarmPast, { period, map }: WarmShown): string {
  const single = period.maps.filter(({ models }) => models === 1).map(({ mean }) => mean);
  const season = map.season === 'annual' ? 'over the year' : 'over June to August';
  const who = map.models === 1 ? `in ${map.label}` : `the mean of ${String(map.models)} models`;
  return [
    `${period.name}, ${period.yearsAgo.toLocaleString('en')} years ago: ${changeText(map.mean)} ${season} against the pre-industrial climate, ${who}.`,
    `Over the year the ${String(single.length)} single models here run from ${changeText(Math.min(...single))} to ${changeText(Math.max(...single))}.`,
    REMARKS[period.id] ?? '',
    ...period.seaLevel.map(seaText),
    index.caption,
  ]
    .filter(Boolean)
    .join(' ');
}
