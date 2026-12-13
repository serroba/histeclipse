/**
 * Earth's surface temperature on the formation clock (#1733), above its slider, the thumb its
 * cursor: one model's history of it, from the magma ocean through the hot ocean to a frozen one,
 * read by eye from its cartoon; a colder model's estimate for 4.3 billion years ago; and what the
 * zircons' oxygen says, liquid water near the surface, which tells that it was cool enough for
 * water but not how cool.
 *
 * Pure.
 */

import { after, formationSeconds } from '../../deepTime/formationClock';
import { OLDEST_WATER_ZIRCON_MA } from '../../deepTime/sketch';
import type { ProxyChart, ProxyReading } from '../ownTime';

const YEAR = 365.25 * 86_400;

/**
 * Zahnle et al. 2007's Figure 5, read by eye (about ±10%): years after the impact, and the
 * surface temperature, K. The rock vapour, the magma ocean under steam, its freezing near four
 * million years (two in its text), the hot ocean under carbon dioxide cooling as the carbon
 * dioxide goes into the mantle, and then, with little carbon dioxide left under a faint Sun, ice.
 */
const ZAHNLE: readonly (readonly [years: number, kelvin: number])[] = [
  [1e3, 2950],
  [2e3, 2300],
  [1e4, 2300],
  [1e5, 2250],
  [1e6, 2100],
  [3e6, 1700],
  [4e6, 490],
  [1e7, 470],
  [8e7, 420],
  [1e8, 185],
  [2e8, 185],
  [4e8, 185],
];

/** Kadoya et al. 2020's surface temperature at 4.3 billion years ago, K. */
const KADOYA = { ma: 4300, kelvin: 259 } as const;
/** Where the zircons are drawn: a temperate surface, K; they cannot say how warm. */
const TEMPERATE = 300;
/** The youngest of the zircons read for liquid water at the surface, Ma (Valley et al. 2002). */
const ZIRCONS_UNTIL_MA = 4000;

/** What both charts say: whose readings, and what they are. */
const SAYS =
  'A model, not a record. Blue: [Zahnle et al.](zahnle2007)’s cartoon, read by eye: nearly 3,000 K as the rock vapour condenses; over 2,000 K over the magma ocean; about 500 K under the hot ocean and its carbon dioxide once that freezes; near 185 K, frozen over under a fainter Sun, once the carbon dioxide has gone into the mantle. Orange: [Kadoya et al.](kadoya2020)’s colder estimate, about 259 K at 4.3 billion years ago. Grey: zircons from 4,404 to about 4,000 million years ago grew from rock altered by liquid water ([Wilde et al.](wilde2001); [Valley et al.](valley2002)), drawn at a temperate 300 K, though they cannot tell 500 K from mild ([Sleep](sleep2010)).';

/** The readings for an impact at `impactMa`: none of them after the clock's end. */
function readings(impactMa: number): readonly ProxyReading[] {
  const end = after(impactMa);
  const at = (ma: number): number => Math.max(0, formationSeconds(impactMa, ma));
  const model: ProxyReading[] = ZAHNLE.filter(([years]) => years * YEAR <= end).map(
    ([years, kelvin]) => ({ seconds: years * YEAR, value: kelvin, series: 0 }),
  );
  const zircons = [at(OLDEST_WATER_ZIRCON_MA), Math.min(end, at(ZIRCONS_UNTIL_MA))] as const;
  return [
    ...model,
    { seconds: at(KADOYA.ma), value: KADOYA.kelvin, series: 1 },
    { seconds: zircons[0], value: TEMPERATE, series: 2, between: zircons },
  ];
}

const SERIES = [
  'One model, read by eye',
  'A colder model, 4.3 billion years ago',
  'Zircons: liquid water at the surface',
] as const;

/**
 * The charts for an impact at `impactMa`: the whole, from the magma ocean to the ice, and the
 * ocean's own few hundred kelvin, where the models and the zircons are told apart.
 */
export function temperatureCharts(impactMa: number): readonly ProxyChart[] {
  const all = readings(impactMa);
  return [
    {
      name: 'Magma to ice',
      title: 'Earth’s surface temperature, K (273 K is 0 °C)',
      low: 0,
      high: 3000,
      series: SERIES,
      readings: all,
      says: SAYS,
    },
    {
      name: 'The ocean',
      title: 'Earth’s surface temperature once the ocean is down, K (273 K is 0 °C)',
      low: 150,
      high: 550,
      series: SERIES,
      readings: all.filter((each) => each.value >= 150 && each.value <= 550),
      says: SAYS,
    },
  ];
}
