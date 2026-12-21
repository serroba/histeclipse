/** RCMIP scenario inputs for Climate futures, from the site's ssp-pathways index (#525). */
import * as v from 'valibot';
import { getJson, type Fetch } from '../util/fetchJson';
import { SspPathwaysSchema } from './contracts/glaciersPathways';
import { SCENARIOS, type ScenarioId } from './warmingTypes';

export type Pathways = v.InferOutput<typeof SspPathwaysSchema>;

/** The chart covers 2020–2100. Earlier points, including 2015, may precede this span. */
function covers(points: readonly [number, number][], step: number): boolean {
  const years = new Set<number>();
  let previous = -Infinity;
  for (const [year] of points) {
    if (year <= previous) return false;
    years.add(year);
    previous = year;
  }
  for (let year = 2020; year <= 2100; year += step) {
    if (!years.has(year)) return false;
  }
  return true;
}

const pathwaysSchema = v.pipe(
  SspPathwaysSchema,
  v.check(
    ({ scenarios }) =>
      SCENARIOS.every((id) => scenarios.filter((path) => path.name === id).length === 1),
    'Expected each of the five emissions scenarios once',
  ),
  v.check(
    ({ scenarios }) => scenarios.every((path) => covers(path.co2Emissions, 10)),
    'Expected CO₂ emissions every decade from 2020 to 2100 in year order',
  ),
  v.check(
    ({ scenarios }) => scenarios.every((path) => covers(path.co2, 1)),
    'Expected annual CO₂ concentrations from 2020 to 2100 in year order',
  ),
);

export async function loadPathways(url: string, fetchJson: Fetch): Promise<Pathways> {
  return getJson(fetchJson, url, pathwaysSchema);
}

/** Concentration (ppm) is annual. Interpolate only the emissions rate (Gt CO₂/yr). */
export function emissionsAt(
  data: Pathways,
  id: ScenarioId,
  year: number,
): { co2: number; annual: number; estimated: boolean; model: string } {
  const path = data.scenarios.find((row) => row.name === id);
  if (path === undefined) throw new Error(`Missing pathway ${id}`);
  const { co2Emissions, model } = path;
  const co2 = path.co2.find(([at]) => at === year)?.[1];
  const index = co2Emissions.findIndex(([at]) => at >= year);
  const end = co2Emissions[index];
  if (co2 === undefined || end === undefined) {
    throw new RangeError(`No projection for ${id} in ${String(year)}`);
  }
  if (end[0] === year) return { co2, annual: end[1], estimated: false, model };
  const start = co2Emissions[index - 1];
  if (start === undefined) throw new RangeError(`Before the emissions series for ${id}`);
  const share = (year - start[0]) / (end[0] - start[0]);
  const annual = start[1] + (end[1] - start[1]) * share;
  return { co2, annual, estimated: true, model };
}
