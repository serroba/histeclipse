/**
 * How much CO₂ it took to melt a snowball, by study (#1549), drawn above a glaciation's clock:
 * each study's figure a line across the freeze, and CO₂ rising under the ice and falling after as
 * an illustration, not a record. How fast it rose is not known, so the line is drawn steady from
 * the start of the freeze to the top of the range the studies give at its end.
 *
 * Pure.
 */

import type { ProxyChart, ProxyReading } from '../ownTime';

const YEAR = 365.25 * 86_400;

/** Enough to melt it: clouds or dust (0.01, 0.1), and Le Hir et al. 2008's model (0.29), bar. */
const ENOUGH = [0.01, 0.1, 0.29] as const;
/** Still frozen in Pierrehumbert's cloud-free model, bar. */
const NOT_ENOUGH = 0.2;
/** Where the illustration's CO₂ starts, about today's, and where it ends the freeze, bar. */
const LOW = 0.0004;
const HIGH = 0.1;
/** The illustration after the melt: years on, and the share of `HIGH` left, falling slowly. */
const AFTER: readonly (readonly [number, number])[] = [
  [5000, 1],
  [100_000, 0.9],
  [1e6, 0.6],
  [3e6, 0.3],
  [1e7, 0.05],
];
const STEPS = 12;

/** The chart above the clock of a glaciation that lasted `length` seconds. */
export function co2Chart(length: number): ProxyChart {
  const across = [0, length] as const;
  const lines: ProxyReading[] = [
    ...ENOUGH.map((value) => ({ seconds: 0, value, series: 0, between: across })),
    { seconds: 0, value: NOT_ENOUGH, series: 1, between: across },
  ];
  const rising = Array.from({ length: STEPS + 1 }, (_, step) => ({
    seconds: (length * step) / STEPS,
    value: LOW + ((HIGH - LOW) * step) / STEPS,
    series: 2,
  }));
  const falling = AFTER.map(([years, share]) => ({
    seconds: length + years * YEAR,
    value: HIGH * share,
    series: 2,
  }));
  return {
    name: 'CO₂',
    title: 'Carbon dioxide, bar: what it took to melt the ice, by study',
    low: 0,
    high: 0.3,
    series: ['Enough to melt it', 'Still frozen, cloud-free model', 'Illustration, not a record'],
    readings: [...lines, ...rising, ...falling],
    says: 'Lines across the freeze, the CO₂ studies find enough to melt the ice: 0.01 and 0.1 bar with clouds or dust ([Abbot et al. 2012](abbot2012); [Abbot & Pierrehumbert 2010](abbotPierrehumbert2010)), 0.29 bar in [Le Hir et al.](leHir2008)’s 2008 model. Orange, 0.2 bar: still far from melting in [Pierrehumbert](pierrehumbert2004)’s cloud-free model. Grey: CO₂ rising under the ice and falling over the 10 million years after, drawn to illustrate, not measured; how fast it rose is not known. Today’s air holds about 0.0004 bar.',
  };
}
