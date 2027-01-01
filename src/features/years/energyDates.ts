import { inSpan, periods, stops } from '../../data/societyPlaces';
import type { ViewState } from '../../state/viewState';
import type { YearsWindow } from '../../state/yearsWindow';
import { energyHere } from '../energyPlace';
import { LONGEST } from './mapStops';

export interface EnergyDate {
  year: number;
  kind: 'Annual' | 'Coverage' | 'Estimate' | 'Evidence' | 'Period';
  detail: string;
  end?: number;
}

function mark(year: number, kind: EnergyDate['kind'], detail: string): EnergyDate {
  return { year, kind, detail };
}

const countries = [
  mark(1990, 'Annual', 'Final energy use begins. Some areas have no separate account yet.'),
  mark(2000, 'Annual', 'Compare final energy use in 2000.'),
  mark(2010, 'Annual', 'Compare final energy use in 2010.'),
  mark(2024, 'Coverage', 'Last year of final use. Population uses a projection.'),
];

const supply = [
  mark(1965, 'Annual', 'World primary supply begins. Traditional biomass is excluded.'),
  mark(2025, 'Annual', 'Latest world primary supply and fuel mix.'),
];

const swedishBalance = mark(
  1970,
  'Annual',
  'Swedish supply begins. Its accounting differs from US consumption.',
);
const accounts = [
  mark(1949, 'Annual', 'US primary consumption begins.'),
  swedishBalance,
  mark(1980, 'Coverage', 'The US population source changes.'),
  mark(1990, 'Coverage', 'Sweden now excludes international aviation.'),
  mark(2025, 'Annual', 'Latest US and Swedish balances.'),
];

const early: EnergyDate[] = stops
  .filter(({ year }) => year < 1800)
  .map(({ year, name }) => {
    const end = periods.get(year);
    return end === undefined
      ? mark(year, 'Evidence', name)
      : { year, end, kind: 'Period', detail: name };
  });

// The annual inputs workbook changes component coverage, except in the coal column.
const changes = [
  mark(1851, 'Coverage', 'England and Wales · Wood, water and wind coverage changes.'),
  mark(1856, 'Coverage', 'England and Wales · Oil coverage changes.'),
  mark(1864, 'Coverage', 'Sweden · Oil coverage changes.'),
  mark(1895, 'Coverage', 'Sweden · Hydropower coverage changes.'),
];

function societies(coal: boolean) {
  return [
    ...early,
    mark(1800, 'Annual', 'Reconstructed inputs for England and Wales and Sweden begin.'),
    mark(1850, 'Annual', 'Compare England and Wales with Sweden.'),
    ...(coal ? [] : changes),
    mark(1900, 'Evidence', 'UK retained coal and the annual reconstructions.'),
    mark(
      1914,
      'Coverage',
      'Last shared year. The series for England and Wales ends here. Sweden continues alone.',
    ),
    mark(
      1969,
      'Coverage',
      'Last Swedish reconstruction. The national balance uses a different basis.',
    ),
    swedishBalance,
    ...countries,
  ];
}

function dates(state: ViewState): EnergyDate[] {
  switch (state.energyView) {
    case 'countries':
      return countries;
    case 'accounts':
      return accounts;
    case 'societies':
      return societies(state.energyBasis === 'coal');
    case 'planet':
      return supply;
    case 'world':
      return [
        mark(1800, 'Estimate', 'World energy including traditional biomass.'),
        mark(1900, 'Estimate', 'World energy with uncertain fuel coverage.'),
        mark(1950, 'Estimate', 'World energy with uncertain fuel coverage.'),
        ...supply,
      ];
    case 'electricity':
      return [
        mark(1900, 'Estimate', 'Reconstructed electricity generation begins.'),
        mark(1959, 'Coverage', 'Last reconstruction before a gap from 1960 to 1984.'),
        mark(1985, 'Coverage', 'Gross electricity generation begins.'),
        mark(2025, 'Annual', 'Latest electricity generation.'),
      ];
    case 'food':
      return [
        mark(1961, 'Annual', 'World food supply begins.'),
        mark(2010, 'Coverage', 'Two food balance editions overlap through 2013.'),
        mark(2024, 'Annual', 'Latest food supply.'),
      ];
    case 'biomass':
      return [
        mark(1961, 'Annual', 'Wood fuel estimates begin.'),
        mark(2025, 'Annual', 'Latest wood fuel estimate.'),
      ];
    case 'labour':
      return [
        mark(2005, 'Annual', 'World working hours begin.'),
        mark(2024, 'Annual', 'Latest working hours.'),
      ];
  }
}

export function energyDates(state: ViewState, range: YearsWindow): EnergyDate[] {
  if (
    !energyHere(state) ||
    state.planStep !== null ||
    state.layers.has('futures') ||
    range.last - range.first > LONGEST ||
    range.first >= range.last
  )
    return [];
  return dates(state)
    .filter(({ year }) => inSpan(year, range))
    .sort((a, b) => a.year - b.year);
}
