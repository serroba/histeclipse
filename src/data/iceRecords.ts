/**
 * The records of ice and snow (#529), as the layer draws them: the ice sheets' mass (IMBIE) and
 * the glaciers' (GlaMBIE), the sea ice's extent (NSIDC), the north's snow cover (Rutgers) and its
 * permafrost (ESA CCI). Each is kept in its own unit, a line a record, by calendar year.
 */

import type * as v from 'valibot';

import { elementAt } from '../util/arrays';
import { icePlaces, type IcePlaces } from './icePlaces';
import { getJson, type Fetch } from '../util/fetchJson';
import { SeaIceTrendSchema, SnowCoverSchema } from './contracts/climateSeries';
import { ImbieSchema } from './contracts/deepSeries';
import { PermafrostSchema } from './contracts/frozenGroundOceanHeat';
import { GlaciersSchema } from './contracts/glaciersPathways';

/** A year's value; null where the record has none, which breaks its line. */
type IceRow = readonly [year: number, value: number | null];

export interface IceLine {
  readonly id: string;
  readonly name: string;
  /** Oldest first. */
  readonly rows: readonly IceRow[];
}

export type IceChartId = 'land' | 'sea' | 'snow' | 'ground';

interface IceChartRecord {
  readonly id: IceChartId;
  readonly title: string;
  readonly unit: string;
  readonly lines: readonly IceLine[];
}

/** What a body of land ice gained or lost in each year, Gt, with its one-sigma error. */
interface IceRate {
  readonly name: string;
  readonly years: readonly (readonly [year: number, gt: number, error: number])[];
}

export interface IceRecords {
  readonly charts: readonly IceChartRecord[];
  readonly rates: readonly IceRate[];
  /** IMBIE reports uncertainty relative to the start of each record, not 1999. */
  readonly sheets: readonly {
    readonly id: string;
    readonly name: string;
    readonly rows: readonly (readonly [year: number, mass: number, error: number])[];
  }[];
}

export interface IceFiles {
  readonly imbie: v.InferOutput<typeof ImbieSchema>;
  readonly glaciers: v.InferOutput<typeof GlaciersSchema>;
  readonly seaIce: v.InferOutput<typeof SeaIceTrendSchema>;
  readonly snow: v.InferOutput<typeof SnowCoverSchema>;
  readonly permafrost: v.InferOutput<typeof PermafrostSchema>;
}

/** Land ice is counted from the end of this year: the glaciers' record starts in 2000. */
const COUNTED_FROM = 1999;
/** The first year of the permafrost record's second method; its line breaks before it. */
const PERMAFROST_SEAM = 2003;
const JUNE = 5;

function columns(years: readonly number[], values: readonly (number | null)[]): IceRow[] {
  return years.map((year, index) => [year, values[index] ?? null]);
}

/** One of IMBIE's ice sheets: its mass against the end of 1999, and its rate each year. */
function sheet(file: IceFiles['imbie'], id: string) {
  const region = file.regions.find((each) => each.id === id);
  const start = region?.mass[region.years.indexOf(COUNTED_FROM)];
  if (region === undefined || start === undefined) throw new Error(`No ice-sheet record for ${id}`);
  const { label: name, years, mass, massError, rate, rateError } = region;
  return {
    original: {
      id,
      name,
      rows: years.map((year, i) => [year, elementAt(mass, i), elementAt(massError, i)] as const),
    },
    line: {
      id,
      name,
      rows: columns(
        years,
        mass.map((gt) => gt - start),
      ),
    },
    rate: {
      name,
      years: years.map((year, index) => [year, rate[index] ?? 0, rateError[index] ?? 0] as const),
    },
  };
}

function glacierRecord({ world }: IceFiles['glaciers']): { line: IceLine; rate: IceRate } {
  let sum = 0;
  const rows = world.years.map((year, index): IceRow => [year, (sum += world.gt[index] ?? 0)]);
  return {
    line: { id: 'glaciers', name: 'Glaciers', rows: [[COUNTED_FROM, 0], ...rows] },
    rate: {
      name: 'the glaciers',
      years: world.years.map((year, i) => [year, world.gt[i] ?? 0, world.gtError[i] ?? 0]),
    },
  };
}

const SEA_ICE_NAMES: Readonly<Record<string, string>> = {
  'arctic-march': 'Arctic, March',
  'arctic-september': 'Arctic, September',
  'antarctic-february': 'Antarctic, February',
  'antarctic-september': 'Antarctic, September',
};

/** The five files as four charts, and the land ice's yearly rates. */
export function iceRecords(files: IceFiles): IceRecords {
  const sheets = [sheet(files.imbie, 'greenland'), sheet(files.imbie, 'antarctica')];
  const land = [...sheets, glacierRecord(files.glaciers)];
  const { snow } = files;
  const { years, permafrost } = files.permafrost.extent;
  return {
    sheets: sheets.map(({ original }) => original),
    rates: land.map(({ rate }) => rate),
    charts: [
      {
        id: 'land',
        title: 'Ice on land, against the end of 1999',
        unit: 'Gt',
        lines: land.map(({ line }) => line),
      },
      {
        id: 'sea',
        title: 'Sea ice, most and least of the year',
        unit: 'million km²',
        lines: files.seaIce.series.map((series) => ({
          id: series.id,
          name: SEA_ICE_NAMES[series.id] ?? series.label,
          rows: columns(series.years, series.extent),
        })),
      },
      {
        id: 'snow',
        title: 'Snow on the north’s land',
        unit: 'million km²',
        lines: [
          { id: 'snow-year', name: 'Mean of the year', rows: columns(snow.years, snow.annual) },
          {
            id: 'snow-june',
            name: 'June',
            rows: columns(
              snow.years,
              snow.months.map((months) => months[JUNE] ?? null),
            ),
          },
        ],
      },
      {
        id: 'ground',
        title: 'Permafrost in the north',
        unit: 'million km²',
        lines: [
          {
            id: 'permafrost',
            name: 'Permafrost',
            // The method changes there: a step across it would read as thaw or freezing.
            rows: columns(years, permafrost).flatMap((row): IceRow[] =>
              row[0] === PERMAFROST_SEAM ? [[PERMAFROST_SEAM - 0.5, null], row] : [row],
            ),
          },
        ],
      },
    ],
  };
}

/** The charts' records, and the places the same files hold. */
export async function loadIceRecords(
  base: string,
  fetchJson: Fetch,
): Promise<IceRecords & { readonly places: IcePlaces }> {
  const file = (name: string): string => `${base}data/${name}/index.json`;
  const [imbie, glaciers, seaIce, snow, permafrost] = await Promise.all([
    getJson(fetchJson, file('imbie'), ImbieSchema),
    getJson(fetchJson, file('glaciers'), GlaciersSchema),
    getJson(fetchJson, file('seaice-trend'), SeaIceTrendSchema),
    getJson(fetchJson, file('snow-cover'), SnowCoverSchema),
    getJson(fetchJson, file('permafrost'), PermafrostSchema),
  ]);
  const files = { imbie, glaciers, seaIce, snow, permafrost };
  return { ...iceRecords(files), places: icePlaces(files) };
}
