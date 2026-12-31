import { elementAt } from '../../util/arrays';
import { england, sweden, stops } from '../../data/societyPlaces';
import { labelPoint } from '../../data/empires';
import type { EnergyFile } from '../../data/energyMetabolism';
import { parseTable } from '../../data/energyTables';
import { industrial } from '../../data/industrialRates';
import { countryAt, type CountryShape } from '../../data/nationalCarbon';
import {
  britain,
  eastern,
  national as snapshot,
  rome,
  tikal,
  western,
  type Snapshot,
} from '../../data/societyCases';
import { national, type Point } from '../../data/societyRates';
import { type WorldEnergy, WorldEnergySchema, WorldPopulationSchema } from '../../data/worldEnergy';
import { WORLD_YEARS } from '../../data/worldYears';
import { loadOnce, type LoadOnce } from '../../state/loadOnce';
import type { GeoPoint, ViewState } from '../../state/viewState';
import { getJson } from '../../util/fetchJson';
import type { FeatureContext } from '../feature';
import type { EnergyNeeds } from './needs';

type Context = FeatureContext<EnergyNeeds>;
export interface Area {
  name: string;
  code: string;
  point: GeoPoint | undefined;
  series: Point[];
}
export interface Evidence {
  name: string;
  point: GeoPoint;
  rows: Snapshot[];
  id: string;
}
export interface Records {
  areas: Area[];
  cases: Evidence[];
  selected: string[];
}
export const industryYears = { first: 1800, last: 1914 };
export const nationalYears = { first: 1990, last: 2024 };
export function inSpan(year: number, span: { first: number; last: number }): boolean {
  return year >= span.first && year <= span.last;
}
async function rows(context: Context, path: string) {
  const response = await context.fetchJson(context.base + 'downloads/' + path + '.csv');
  if (!response.ok) throw new Error(path);
  return parseTable(await response.text(), path).rows;
}
function reports(context: Context) {
  return loadOnce({
    context,
    what: 'the selected historical accounts',
    fetch: async () => {
      const data = await rows(context, 'comparison/snapshots');
      return {
        us: data.map((r) => snapshot(r, false)),
        se: data.filter((r) => Number(r[0]) >= 1970).map((r) => snapshot(r, true)),
      };
    },
  });
}
export function sources(
  context: Context,
  data: LoadOnce<EnergyFile>,
  borders: LoadOnce<CountryShape[]>,
): Sources {
  const table = (path: string) =>
    loadOnce({ context, what: 'the historical inputs', fetch: () => rows(context, path) });
  const world = loadOnce({
    context,
    what: 'world supply',
    fetch: () =>
      getJson(context.fetchJson, context.base + 'data/world-energy.json', WorldEnergySchema),
  });
  const people = loadOnce({
    context,
    what: 'world population',
    fetch: () =>
      getJson(
        context.fetchJson,
        context.base + 'data/world-energy-population.json',
        WorldPopulationSchema,
      ),
  });
  const industry = table('comparison/industry'),
    coal = table('accounts/coal'),
    roman = table('energy-society/cases/roman-scenarios'),
    modern = reports(context);
  function needed(year: number, planet: boolean) {
    if (planet) return inSpan(year, WORLD_YEARS) ? [world, people] : [];
    const files: LoadOnce<unknown>[] = [];
    if (inSpan(year, nationalYears)) files.push(data, borders);
    if (inSpan(year, industryYears)) files.push(industry);
    if (year === 100) files.push(roman);
    if (year >= 1850 && year <= 1900 && year % 10 === 0) files.push(coal);
    if (year >= 1800 && year <= 2025) files.push(modern);
    return files;
  }
  return { data, borders, world, people, industry, coal, roman, modern, needed };
}
export interface Sources {
  data: LoadOnce<EnergyFile>;
  borders: LoadOnce<CountryShape[]>;
  world: LoadOnce<WorldEnergy>;
  people: LoadOnce<{ worldPopulation: number[] }>;
  industry: LoadOnce<string[][]>;
  coal: LoadOnce<string[][]>;
  roman: LoadOnce<string[][]>;
  modern: ReturnType<typeof reports>;
  needed(year: number, planet: boolean): LoadOnce<unknown>[];
}

function accounts(s: Sources, year: number) {
  const cases: Evidence[] = [];
  function add(id: string, name: string, start: number, items: Snapshot[]) {
    const point = stops.find((stop) => stop.year === start)?.point;
    const rows = items.filter(
      (row) =>
        year >= row.year && year <= (row.year === 31 ? 38 : row.year === 600 ? 850 : row.year),
    );
    if (point && rows.length) cases.push({ name, point, rows, id });
  }
  add('western-han', 'Jincheng', -60, western);
  for (const row of eastern)
    add('eastern-han', elementAt(row.label.split(' · '), 1), row.year, [row]);
  add('tikal', 'Tikal', 600, tikal);
  add('rome', 'Rome', 100, s.roman.value()?.map(rome) ?? []);
  add('industrial-britain', 'UK and Ireland', 1900, s.coal.value()?.map(britain) ?? []);
  add('united-states', 'United States', 1949, s.modern.value()?.us ?? []);
  add('sweden', 'Sweden', 1970, s.modern.value()?.se ?? []);
  return cases;
}

function reporting(file: EnergyFile, shapes: CountryShape[]) {
  const points = new Map(
    shapes.map(({ code, rings }) => [code, labelPoint({ name: code, wikipedia: '', rings })]),
  );
  return Object.entries(file.countries)
    .map(([code, { name }]) => ({
      code,
      name,
      point: points.get(code),
      series: national(file, code),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
}
function pair(state: ViewState, file: EnergyFile, shapes: CountryShape[]) {
  const pick = state.energyArea ?? (state.location && countryAt(shapes, state.location));
  const first = pick !== null && file.countries[pick] ? pick : 'DNK';
  const other = state.energyPeer;
  return [
    first,
    other !== null && file.countries[other] && other !== first
      ? other
      : first === 'CHN'
        ? 'DNK'
        : 'CHN',
  ];
}

export function observations(s: Sources): (state: ViewState) => Records {
  let mapped: Area[] | undefined, previous: CountryShape[] | undefined;
  return (state) => {
    const year = state.time.date.year;
    const cases = accounts(s, year);
    const file = s.data.value(),
      rows = s.industry.value();
    if (inSpan(year, nationalYears) && file) {
      const shapes = s.borders.value() ?? [];
      if (!mapped || previous !== shapes) mapped = reporting(file, shapes);
      previous = shapes;
      return { areas: mapped, selected: pair(state, file, shapes), cases };
    }
    if (inSpan(year, industryYears) && rows) {
      const series = (code: string) => industrial(rows, code, state.energyBasis);
      return {
        areas: [
          { name: 'England and Wales', code: 'EW', point: england, series: series('EW') },
          { name: 'Sweden', code: 'SE', point: sweden, series: series('SE') },
        ],
        selected: ['EW', 'SE'],
        cases,
      };
    }
    return { areas: [], selected: [], cases };
  };
}
