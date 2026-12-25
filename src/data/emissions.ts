/** RCMIP and IPCC AR6 scenario inputs for Climate futures, from the site's ssp-pathways index (#525). */
import * as v from 'valibot';
import { getJson, type Fetch } from '../util/fetchJson';
import { SspPathwaysSchema } from './contracts/glaciersPathways';
import { SCENARIOS, type ScenarioId } from './warmingTypes';

export type Pathways = v.InferOutput<typeof SspPathwaysSchema>;

/** The charts share a historical segment and branch into scenarios in 2015. */
export const HISTORY_START = 1750;
function covers(
  points: readonly (readonly number[])[],
  first: number,
  last: number,
  step = 1,
): boolean {
  const years = points.map(([year]) => year);
  return (
    years.length === 1 + (last - first) / step &&
    years.every((year, index) => year === first + index * step)
  );
}

const pathwaysSchema = v.pipe(
  SspPathwaysSchema,
  v.check(
    ({ scenarios }) =>
      SCENARIOS.every((id) => scenarios.filter((path) => path.name === id).length === 1),
    'Expected each of the five emissions scenarios once',
  ),
  v.check(
    ({ historyEnd, history }) =>
      historyEnd === 2014 &&
      [history.co2, history.co2Emissions, history.co2Fossil, history.forcing].every((series) =>
        covers(
          series.filter(([year]) => year >= HISTORY_START),
          HISTORY_START,
          historyEnd,
        ),
      ),
    'Expected annual history through 2014',
  ),
  v.check(
    ({ scenarios }) =>
      scenarios.every((path) =>
        [path.co2Emissions, path.co2Fossil].every(
          (series) => series[0]?.[0] === 2015 && covers(series.slice(1), 2020, 2100, 10),
        ),
      ),
    'Expected CO₂ emissions and their fossil part every decade from 2020 to 2100 in year order',
  ),
  v.check(
    ({ scenarios }) => scenarios.every((path) => covers(path.co2, 2015, 2100)),
    'Expected annual CO₂ concentrations from 2015 to 2100 in year order',
  ),
  v.check(
    ({ scenarios }) =>
      scenarios.every(
        (path) =>
          covers(path.forcing, 2015, 2100) &&
          covers(path.forcingRcmip, 2015, 2100) &&
          path.forcing.every(([, best, low, high]) => low <= best && best <= high),
      ),
    'Expected annual radiative forcing and ordered IPCC bounds',
  ),
);

export async function loadPathways(url: string, fetchJson: Fetch): Promise<Pathways> {
  return getJson(fetchJson, url, pathwaysSchema);
}

export function pathway(data: Pathways, id: ScenarioId): Pathways['scenarios'][number] {
  const path = data.scenarios.find((row) => row.name === id);
  if (path === undefined) throw new Error(`Missing pathway ${id}`);
  return path;
}

export interface ScenarioPoint {
  readonly annual: number;
  readonly estimated: boolean;
  readonly co2: number;
  readonly model: string;
  readonly forcing: number;
  readonly low: number;
  readonly high: number;
  readonly rcmip: number;
}

/** Concentration (ppm) is annual. Interpolate only the emissions rate (Gt CO₂/yr). */
export function emissionsAt(data: Pathways, id: ScenarioId, year: number): ScenarioPoint {
  const path = pathway(data, id);
  const range = path.forcing.find(([at]) => at === year);
  const rcmip = path.forcingRcmip.find(([at]) => at === year)?.[1];
  const { co2Emissions, model } = path;
  const co2 = path.co2.find(([at]) => at === year)?.[1];
  const index = co2Emissions.findIndex(([at]) => at >= year);
  const end = co2Emissions[index];
  if (co2 === undefined || end === undefined || range === undefined || rcmip === undefined) {
    throw new RangeError(`No projection for ${id} in ${String(year)}`);
  }
  const [, forcing, low, high] = range;
  const inputs = { co2, model, forcing, low, high, rcmip };
  if (end[0] === year) return { ...inputs, annual: end[1], estimated: false };
  const start = co2Emissions[index - 1];
  if (start === undefined) throw new RangeError(`Before the emissions series for ${id}`);
  const share = (year - start[0]) / (end[0] - start[0]);
  const annual = start[1] + (end[1] - start[1]) * share;
  return { ...inputs, annual, estimated: true };
}
