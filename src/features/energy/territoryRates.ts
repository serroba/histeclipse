import { seconds, type Metric, type Point } from '../../data/societyRates';
import inputs from './territoryInputs.json';

const households: Record<string, number> = inputs.ukraine;

export function householdEstimate(row: Point, power: number): Point | undefined {
  const people = households[String(row.year)];
  if (people === undefined) return;
  return {
    ...row,
    person: (power * 1e9) / people,
    breakBefore: row.year === 2015,
    proxy:
      'Conditional estimate. We multiply the estimated number of private households by their average size.',
    note:
      'Surveys began before the year shown. They exclude Crimea, Sevastopol, conflict areas in the east and people in institutions. Displacement and coverage differences can bias this rate. The method changes in 2019. ' +
      row.note,
  };
}

export function hasLocalBalance(code: string, year: number): boolean {
  return code === 'MNE' && inputs.montenegro.some((r) => r.year === year);
}

export function montenegro(row: Point): Point {
  if (row.year === 2005) return { ...row, breakBefore: true };
  const local = inputs.montenegro.find((r) => r.year === row.year);
  if (!local || row.power !== null) return row;
  return {
    ...row,
    power: local.mw / 1000,
    person: (local.mw * 1e6) / local.residents,
    flag: 'Montenegro’s national climate report.',
    proxy: 'Montenegro’s national climate report with UN WPP 2024 midyear population.',
    note: 'This territorial estimate overlaps the combined Serbia and Montenegro account. Do not add them. Transport fuel coverage may differ. No separate figures for 1991–96. The UN series begins in 2005.',
    breakBefore: row.year === 1990 || row.year === 1997,
  };
}

export const separate = {
  MYT: 'Mayotte · 1990–2010',
  MTQ: 'Martinique · 1990–2010',
  REU: 'Réunion · 1990–2010',
  GUF: 'French Guiana · 1990–2010',
};

export function overseas(code: string): code is keyof typeof inputs.overseas {
  return Object.hasOwn(inputs.overseas, code);
}

function scope(code: string, year: number) {
  if (code === 'MHL')
    return (
      'We added six energy products, including fishing fuel. We excluded fuel for electricity generation and international bunkers. Fleet activity and estimated diesel and biomass can strongly affect the rate. Population is ' +
      (year === 2024 ? 'projected.' : 'estimated.')
    );
  if (code === 'GLP')
    return 'One combined rate for Guadeloupe, Saint Barthélemy and French Saint Martin. From 1998 bagasse goes to energy conversion. From 2011 Guadeloupe joins France’s account and the two northern islands report separately.';
  return 'Separate from France through 2010. France includes this area from 2011. Reported fuels can change over time. The marker locates the area only.';
}

export function commoditySeries(code: string): Point[] {
  const rows = code === 'MHL' ? inputs.marshall : overseas(code) ? inputs.overseas[code] : [];
  return rows.map((row) => {
    const power = (row.tj * 1000) / seconds(row.year);
    return {
      year: row.year,
      power,
      person: (power * 1e9) / row.residents,
      population: null,
      derived: true,
      flag: 'Estimated sum of UNdata end uses.',
      proxy: 'UNdata final-use products with UN WPP 2024 population.',
      note: scope(code, row.year),
      breakBefore: 'changed' in row && row.changed === true,
    };
  });
}

// Petroleum sales can overlap Swiss statistics. Keep this calculation out of
// the comparable series, spike scale, totals and decade comparisons.
export function localIntensity(
  year: number,
): { power: number; person: number; mwh: number; tj: number } | undefined {
  const row = inputs.liechtenstein[year - 1990];
  if (!row) return;
  const { mwh, tj, residents } = row;
  const power = ((tj + mwh * 0.0036) * 1000) / seconds(year);
  return { mwh, tj, power, person: (power * 1e9) / residents };
}

const compact = new Intl.NumberFormat('en', { maximumSignificantDigits: 3 });
export function localLabel(year: number, metric: Metric): string {
  const r = localIntensity(year);
  if (!r) return 'Local proxy unavailable';
  return 'Local proxy ≈' + compact.format(r[metric]) + (metric === 'power' ? ' GW' : ' W/resident');
}
