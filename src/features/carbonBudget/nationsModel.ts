/**
 * What the countries' colours mean (#535): the steps of each measure, the colour of every
 * country in a year, the countries with the most, and what one country's number says.
 *
 * Pure.
 */

import type { CarbonValue, NationalCarbon } from '../../data/nationalCarbon';
import { elementAt } from '../../util/arrays';
import type { CarbonMeasure } from '../../data/carbonMeasures';

/** From the least to the most: brighter is more. */
const RAMP = ['#4b3a78', '#8a3a7d', '#c4456b', '#ec6a4a', '#f9a13f', '#fde26a'] as const;
/** Took up more than it emitted. */
const BELOW = '#3fb59b';

interface Scale {
  /** The steps between the ramp's colours, in the measure's own unit. */
  readonly steps: readonly [number, number, number, number, number];
  /** The steps as the key says them. */
  readonly marks: readonly string[];
  readonly unit: string;
  readonly below: string;
  readonly format: (value: number) => string;
}

const number = (value: number, digits: number): string => {
  const text = Math.abs(value).toLocaleString('en', { maximumFractionDigits: digits });
  return value < 0 && text !== '0' ? `−${text}` : text;
};

const SCALES: Readonly<Record<CarbonMeasure, Scale>> = {
  emitted: {
    steps: [10, 50, 200, 1000, 4000],
    marks: ['10', '50', '200', '1,000', '4,000'],
    unit: 'million tonnes',
    below: 'took up more than it emitted',
    format: (value) => `${number(value, Math.abs(value) < 10 ? 1 : 0)} million tonnes`,
  },
  warming: {
    steps: [0.001, 0.003, 0.01, 0.03, 0.1],
    marks: ['0.001', '0.003', '0.01', '0.03', '0.1'],
    unit: '°C',
    below: 'cooled a little',
    format: (value) => `${number(value, Math.abs(value) < 0.01 ? 4 : 3)} °C`,
  },
};

/** The colour of a number; null, for no number, is left unpainted. */
export function colourOf(measure: CarbonMeasure, value: CarbonValue | null): string | null {
  if (value === null) return null;
  if (value.total < 0) return BELOW;
  const step = SCALES[measure].steps.filter((from) => value.total >= from).length;
  return elementAt(RAMP, step);
}

/** The year whose numbers are shown for a year asked for: the last known after it; null before. */
export function carbonYear({ first, last }: NationalCarbon, year: number): number | null {
  return year < first ? null : Math.min(year, last);
}

const percent = (part: number): string =>
  part < 0.005 ? 'under 1%' : `${String(Math.round(part * 100))}%`;

export interface NationsView {
  readonly measure: CarbonMeasure;
  /** What the globe is coloured by, with the year. */
  readonly title: string;
  readonly key: readonly { readonly colour: string; readonly from: string }[];
  readonly unit: string;
  readonly below: { readonly colour: string; readonly words: string };
  /** The countries with the most, each with its share of the world's; empty before the record. */
  readonly most: string;
}

const LISTED = 5;

function mostText(carbon: NationalCarbon, year: number): string {
  const all = carbon.world(year)?.total ?? 0;
  return [...carbon.names]
    .filter(([code]) => code !== 'GLOBAL')
    .map(([code, name]) => ({ name, total: carbon.value(code, year)?.total ?? 0 }))
    .sort((a, b) => b.total - a.total)
    .slice(0, LISTED)
    .map(({ name, total }) => `${name} ${percent(total / all)}`)
    .join(' · ');
}

const TITLES: Readonly<Record<CarbonMeasure, (year: number) => string>> = {
  emitted: (year) => `CO₂ each country emitted in ${String(year)}`,
  warming: (year) => `Warming each country caused, 1850 to ${String(year)}`,
};

export function nationsView(carbon: NationalCarbon, shown: number): NationsView {
  const { measure } = carbon;
  const { marks, unit, below } = SCALES[measure];
  const year = carbonYear(carbon, shown);
  return {
    measure,
    title: year === null ? `By country, from ${String(carbon.first)}` : TITLES[measure](year),
    key: ['0', ...marks].map((from, i) => ({ colour: elementAt(RAMP, i), from })),
    unit,
    below: { colour: BELOW, words: below },
    most: year === null ? '' : mostText(carbon, year),
  };
}

/** What a country's number says, for "Why here?"; null where the source has none. */
export function countryText(carbon: NationalCarbon, code: string, shown: number): string | null {
  const year = carbonYear(carbon, shown);
  if (year === null) return null;
  const value = carbon.value(code, year);
  const world = carbon.world(year);
  if (value === null || world === null) return null;
  const { format } = SCALES[carbon.measure];
  const name = carbon.names.get(code) ?? code;
  const share = value.total > 0 ? `, ${percent(value.total / world.total)} of the world’s` : '';
  const part = (amount: number | null, from: string): string =>
    amount === null ? `no figure for ${from}` : `${format(amount)} from ${from}`;
  const parts = `${part(value.fossil, 'fossil fuels and cement')}, ${part(value.land, 'land use')}`;
  return carbon.measure === 'emitted'
    ? `${name} emitted ${format(value.total)} of CO₂ in ${String(year)}${share}: ${parts}.`
    : `${name}’s CO₂, methane and nitrous oxide since 1850 had warmed the world by ${format(value.total)} by ${String(year)}${share}.`;
}
