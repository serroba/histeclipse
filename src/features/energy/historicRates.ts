import {
  householdEstimate,
  montenegro,
  hasLocalBalance,
  separate,
  commoditySeries,
} from './territoryRates';
import type { Point } from '../../data/societyRates';
import type { Area } from './societyData';
import data from './historicGaps.json';

interface Input {
  year: number;
  tj: number;
  days: number;
  personDays: number;
}
const series: Record<string, Input[]> = data.balances;
export const groups = {
  GLP: 'Guadeloupe and northern islands · 1990–2010',
  XSD: 'Former Sudan · 1990–2011',
  ANT: 'Netherlands Antilles · 1990–2011',
  XSM: 'Serbia and Montenegro · 1990–2004',
  XET: 'Ethiopia with Eritrea · 1990–91',
};
export const evidence = {
  LIE: 'Liechtenstein',
  MCO: 'Monaco',
  SMR: 'San Marino',
  VAT: 'Holy See',
};

export function isGroup(code: string): code is keyof typeof groups {
  return Object.hasOwn(groups, code);
}
export function isContext(code: string): code is keyof typeof evidence {
  return Object.hasOwn(evidence, code);
}
export function hasIEA(code: string, year: number): boolean {
  return series[code]?.some((r) => r.year === year) ?? false;
}
export function jointAccount(code: string, year: number): keyof typeof groups | null {
  if (year < 2011 && ['BLM', 'MAF'].includes(code)) return 'GLP';
  if (year < 2012 && ['SDN', 'SSD'].includes(code)) return 'XSD';
  if (year < 2012 && ['CUW', 'BES', 'SXM'].includes(code)) return 'ANT';
  if (year < 2005 && (code === 'SRB' || code === 'MNE' || (code === 'KSV' && year < 2000)))
    return 'XSM';
  if (year < 1992 && ['ETH', 'ERI'].includes(code)) return 'XET';
  return null;
}

function scope(code: string, year: number) {
  if (code === 'XSM') {
    const boundary =
      year < 2000 ? 'Combined with Kosovo through 1999.' : 'Kosovo reported separately since 2000.';
    return hasLocalBalance('MNE', year)
      ? boundary + ' Includes Montenegro. Do not add its separate estimate.'
      : boundary;
  }
  if (code === 'ANT')
    return 'Curaçao, Sint Maarten and the Caribbean Netherlands together, including the transition through 2011.';
  if (code === 'XSD') return 'Sudan and South Sudan together, including the transition year 2011.';
  if (code === 'XET') return 'Ethiopia and Eritrea together.';
  if (code === 'GEO')
    return 'Electricity coverage and population boundaries can differ in Abkhazia and South Ossetia.';
  if (code === 'MDA') return 'The treatment of Transnistria can differ between sources.';
  return 'Retrospective territory. State boundaries and reporting methods can differ.';
}

function historic(code: string, row: Input): Point {
  const { year, days, tj, personDays } = row;
  const fiscal = code === 'ETH' || code === 'XET';
  return {
    year,
    power: (tj * 1000) / (days * 86400),
    person: (tj * 1e12) / (personDays * 86400),
    population: null,
    flag: 'IEA sector sum.',
    proxy: 'IEA sector sum with UN WPP 2024 population estimates.',
    note: [
      scope(code, year),
      fiscal ? 'July to June, labelled by start year.' : '',
      isGroup(code)
        ? 'One combined rate for the whole area. The pin marks the seat of government.'
        : '',
      'Rounded sectors exclude non-energy use. Outside UN totals.',
    ]
      .filter(Boolean)
      .join(' '),
    breakBefore: code === 'XSM' && year === 2000,
  };
}

function ukraine(row: Point): Point {
  if (row.year < 2014 || row.power === null) return row;
  const surveyed = householdEstimate(row, row.power);
  if (surveyed) return surveyed;
  const annual = row.year === 2019 ? 42027809 : row.year === 2020 ? 41745385 : null;
  if (annual === null) {
    const reason =
      row.year < 2019
        ? 'No annual population aligned with the exclusions in Crimea, Sevastopol and parts of Donetsk and Luhansk.'
        : row.year === 2021
          ? 'Final energy estimates change in 2021. The earlier population adjustment may no longer apply.'
          : 'Displacement and changing control prevent a reliable annual population match. A snapshot cannot capture a full year.';
    return { ...row, note: reason + ' ' + row.note, breakBefore: true };
  }
  return {
    ...row,
    person: (row.power * 1e9) / (annual - 4634000),
    breakBefore: row.year === 2019,
    proxy:
      'Conditional estimate. We subtract 4.634 million from the official annual average, holding the December 2019 population gap fixed.',
    note:
      'This assumes a stable difference through 2020. Migration and reporting boundaries make this uncertain. ' +
      row.note,
  };
}

// Apply supplements after the strict and existing proxy series. Never replace a balance.
export function supplement(points: Point[], code: string): Point[] {
  if (code === 'UKR') return points.map(ukraine);
  if (code === 'MNE') return points.map(montenegro);
  const extra = series[code];
  if (!extra) return points;
  return points.map((p) => {
    const row = extra.find((r) => r.year === p.year);
    if (row && p.power === null) return historic(code, row);
    return hasIEA(code, p.year - 1) ? { ...p, breakBefore: true } : p;
  });
}

export function otherAreas(): Area[] {
  return Object.entries({ ...groups, ...evidence, ...separate, MHL: 'Marshall Islands' }).map(
    ([code, name]) => ({
      code,
      name,
      point: data.places[code as keyof typeof data.places],
      series: series[code]?.map((row) => historic(code, row)) ?? commoditySeries(code),
    }),
  );
}
