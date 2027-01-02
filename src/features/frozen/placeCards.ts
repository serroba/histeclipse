/**
 * What is told of the marks Ice and snow puts on the globe (#529): what the glaciers of a region
 * lost, by one method and another, and how a borehole's ground warmed or cooled.
 *
 * Pure.
 */

import {
  glacierYear,
  type Borehole,
  type GlacierPlace,
  type GlacierRegion,
  type IcePlaces,
} from '../../data/icePlaces';
import type { MarkerCardContent } from '../../ui/markerCard';

type Fact = readonly [string, string];

/** A number with a true minus, thousands apart. */
function signed(value: number, digits = 0): string {
  const text = Math.abs(value).toLocaleString('en', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return value < 0 && /[1-9]/.test(text) ? `−${text}` : text;
}

/** Such as "lost 1,474 Gt". */
export const changed = (gt: number): string =>
  `${gt < 0 ? 'lost' : 'gained'} ${signed(Math.abs(gt))} Gt`;

const METHODS = [
  ['altimetry', 'By surface height'],
  ['gravimetry', 'By gravity'],
  ['demdiff_and_glaciological', 'By maps and stakes'],
] as const;

/** Each method's estimate for the glaciers' own year that ends in `year`, where it has one. */
function byMethod({ methods }: GlacierRegion, year: number): Fact[] {
  const row = methods.start.findIndex((start) => Math.floor(start + 1) === year);
  return METHODS.flatMap(([id, name]): Fact[] => {
    const gt = methods[id]?.gt[row] ?? null;
    const error = methods[id]?.gtError[row] ?? null;
    if (gt === null || error === null) return [];
    return [[`${name}, ${String(year)}*`, `${signed(gt)} ± ${signed(error)} Gt`]];
  });
}

/** Hugonnet et al.'s change in the ice's surface over their last five years. */
function surface({ hugonnet }: GlacierRegion): Fact[] {
  const period = hugonnet.periods.at(-1);
  const height = hugonnet.dh.at(-1);
  const error = hugonnet.dhError.at(-1);
  if (period === undefined || height === undefined || error === undefined) return [];
  return [
    [
      `Ice surface, ${String(period[0])}–${String(period[1])}†`,
      `${signed(height, 1)} ± ${signed(error, 1)} m`,
    ],
  ];
}

export function glacierCard(
  places: IcePlaces,
  { region, mass }: GlacierPlace,
  shown: number,
): MarkerCardContent {
  const { calendar } = region;
  const year = glacierYear(places, shown) ?? calendar.years[0] ?? shown;
  const row = calendar.years.indexOf(year);
  const depth = calendar.mwe.slice(0, row + 1).reduce((sum, each) => sum + each, 0);
  return {
    title: `Glaciers: ${region.label}`,
    facts: [
      ['What', 'All the glaciers of the region, taken together.'],
      [`From 2000 to ${String(year)}`, changed(mass[row] ?? 0)],
      ['Spread over their ice', `${signed(depth, 1)} m of water`],
      [
        `In ${String(year)}`,
        `${signed(calendar.gt[row] ?? 0)} ± ${signed(calendar.gtError[row] ?? 0)} Gt`,
      ],
      ...byMethod(region, year),
      ...surface(region),
      ['Area of ice in 2000', `${signed(calendar.area)} km²`],
    ],
    links: [
      { label: 'GlaMBIE data (WGMS)', href: 'https://doi.org/10.5904/wgms-glambie-2024-07' },
      { label: 'Hugonnet et al. 2021', href: 'https://doi.org/10.1038/s41586-021-03436-z' },
    ],
    note: 'The mark stands for the whole region; its place was chosen by hand. A gigatonne (Gt) is a cubic kilometre of water. Errors are one sigma. * Each method counts the glaciers’ own year, which ends in that one. † [Hugonnet et al.](hugonnet2021), from satellite pictures: metres of ice, not of water.',
  };
}

export type Trend = 'warming' | 'cooling' | 'steady' | 'unknown';

/** Which way a borehole's ground went; steady where its trend rounds to nothing. */
export function trendOf({ trend }: Borehole): Trend {
  if (trend === null) return 'unknown';
  if (trend > 0) return 'warming';
  return trend < 0 ? 'cooling' : 'steady';
}

const degrees = (value: number, digits: number): string => `${signed(value, digits)} °C`;

/** The other boreholes the record puts at the very same place, which share its dot. */
const alsoHere = ({ boreholes }: IcePlaces, site: Borehole): readonly Borehole[] =>
  boreholes.filter((each) => each !== site && each.lat === site.lat && each.lon === site.lon);

/** As said of a place in it. */
const within = (country: string): string =>
  country === 'United States' ? 'the United States' : country;

/** What is told of a borehole; `open` tells of another, for those that share its dot. */
export function boreholeCard(
  places: IcePlaces,
  site: Borehole,
  open: (site: Borehole) => void,
): MarkerCardContent {
  const { boreholeYears } = places;
  const measured = site.magt.flatMap((value, i): [number, number][] =>
    value === null ? [] : [[boreholeYears[i] ?? 0, value]],
  );
  const first = measured[0];
  const last = measured.at(-1);
  const { trend } = site;
  return {
    title: `Borehole: ${site.name}`,
    facts: [
      ['What', `A hole drilled to take the ground’s temperature, in ${within(site.country)}.`],
      [
        'Trend',
        trend === null
          ? 'Too few years to tell'
          : `${trend > 0 ? '+' : ''}${degrees(trend, 2)} a decade`,
      ],
      ...[first, last === first ? undefined : last].flatMap((each): Fact[] =>
        each === undefined
          ? []
          : [[`Ground temperature in ${String(each[0])}`, degrees(each[1], 2)]],
      ),
      ['Measured at', `${signed(site.depth, 1)} m deep`],
      ['Height above the sea', `${signed(site.elevation)} m`],
    ],
    links: [
      { label: 'GTN-P borehole data', href: 'https://doi.org/10.1594/PANGAEA.884711' },
      { label: 'Biskaborn et al. 2019', href: 'https://doi.org/10.1038/s41467-018-08240-4' },
    ],
    related: alsoHere(places, site).map((each) => ({
      label: each.name,
      explain: 'The record gives it this same place',
      run: () => {
        open(each);
      },
    })),
    note: 'The trend is this site’s own straight-line fit over the borehole’s years from 2007 to 2016, not the paper’s; ten years at most, so a single place can go against the rest.',
  };
}
