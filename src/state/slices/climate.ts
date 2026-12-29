import {
  SCENARIOS,
  type ScenarioId,
  WARMING_LEVELS,
  type WarmingLevel,
  type WarmingVariable,
} from '../../data/warmingTypes';
import { choice, oneOf, type Param, type Params } from '../slice';

/** The topic shown on the year's page. Old links start at the pin. */
export const CLIMATE_TOPICS = ['here', 'heat', 'water', 'food', 'sea', 'life', 'stories'] as const;

const PAGES = ['map', 'timeline', 'coasts', 'amoc'] as const;

/**
 * "When?" was a page of its own until the bar marked the path's crossings and its table joined
 * the Levels' page (#2403): a link written before opens there.
 */
const PAGE_BEFORE = 'when';

/** A hypothetical rise, or a dated assessment grouped by end-of-century warming. */
export type CoastChoice =
  | { readonly kind: 'height'; readonly cm: number }
  | { readonly kind: 'warming'; readonly degrees: WarmingLevel; readonly year: 2050 | 2100 };

function readCoast(raw: string): CoastChoice {
  if (/^\d{1,3}cm$/.test(raw)) {
    const cm = Number(raw.slice(0, -2));
    if (cm <= 500) return { kind: 'height', cm };
  }
  const [level, year, extra] = raw.split('C-');
  const degrees = WARMING_LEVELS.find((value) => String(value) === level);
  if (degrees !== undefined && (year === '2050' || year === '2100') && extra === undefined)
    return { kind: 'warming', degrees, year: year === '2050' ? 2050 : 2100 };
  throw new Error('expected a sea rise from 0cm to 500cm or a warming assessment such as 2C-2100');
}

/**
 * What Climate futures shows, and the path the years past today follow. Its year is the bar's
 * (#2182): none is kept here.
 */
export interface ClimateSelection {
  /** The level compared on the Levels page, at no year of its own. */
  readonly level: WarmingLevel;
  readonly variable: WarmingVariable;
  readonly agreement: boolean;
  readonly page: (typeof PAGES)[number];
  readonly scenario: ScenarioId;
  readonly compare: ScenarioId | null;
  /** Absent while the coast follows the bar's path and year. */
  readonly coast?: CoastChoice | null;
}

/** Leave a fixed sea level behind when returning to the projection or another map. */
export function climateChanged(
  current: ClimateSelection,
  patch: Partial<ClimateSelection>,
): ClimateSelection {
  const { coast, ...next } = { ...current, ...patch };
  return next.page === 'coasts' && coast ? { ...next, coast } : next;
}

export const DEFAULT_CLIMATE: ClimateSelection = {
  level: 2,
  variable: 'temperature',
  agreement: true,
  page: 'timeline',
  scenario: 'SSP2-4.5',
  compare: null,
};

/** A link that names a level and no page is from before pages: the map of that level. */
const PAGE_UNNAMED = 'map';

/** The years the panel's own clock had, until it followed the bar (#2182). */
const OLD_CLOCK = { first: 2020, last: 2100, start: 2050 } as const;

function oldYear(raw: string): number {
  const year = Number(raw);
  if (!Number.isInteger(year) || year < OLD_CLOCK.first || year > OLD_CLOCK.last)
    throw new Error('expected a scenario year from 2020 to 2100');
  return year;
}

/**
 * The year of the panel's own clock in a link from before it followed the bar (#2182), which
 * the bar opens at; null for a link written since, whose year is the bar's. Since, the place
 * the year had is kept empty: an old link on the timeline that names none was at 2050.
 */
export function oldClimateYear(raw: string): number | null {
  const parts = raw.split(':');
  const [, , , page, , time] = parts;
  if (time !== undefined && time !== '') {
    try {
      return oldYear(time);
    } catch {
      return null;
    }
  }
  return page === 'timeline' && time === undefined ? OLD_CLOCK.start : null;
}

/** The optional final slot is reserved for Coasts. Leave the second path empty if needed. */
function readOptions(
  page: string | undefined,
  other: string | undefined,
  coast: string | undefined,
) {
  if (coast !== undefined && page !== 'coasts') throw new Error('a rise requires the Coasts map');
  const compare =
    other === undefined || (other === '' && coast !== undefined)
      ? null
      : oneOf(other, SCENARIOS, 'comparison scenario');
  return coast === undefined ? { compare } : { compare, coast: readCoast(coast) };
}

/** Example link setting: climate=3:precipitation:plain. The place is the globe's usual loc. */
const CLIMATE_PARAM: Param<ClimateSelection> = {
  key: 'climate',
  parse(raw) {
    const [degrees, variable, pattern, page, scenario, time, other, coast, extra] = raw.split(':');
    if (time !== undefined && time !== '') oldYear(time);
    const level = WARMING_LEVELS.find((value) => String(value) === degrees);
    if (
      level === undefined ||
      (variable !== 'temperature' && variable !== 'precipitation') ||
      (pattern !== 'agreement' && pattern !== 'plain') ||
      extra !== undefined
    ) {
      throw new Error(
        'expected a warming level, field and pattern, such as 2:precipitation:agreement',
      );
    }
    const primary = oneOf(scenario ?? DEFAULT_CLIMATE.scenario, SCENARIOS, 'emissions scenario');
    const options = readOptions(page, other, coast);
    if (primary === options.compare) throw new Error('choose two different emissions scenarios');
    return {
      level,
      variable,
      agreement: pattern === 'agreement',
      page: oneOf(page === PAGE_BEFORE ? 'map' : (page ?? PAGE_UNNAMED), PAGES, 'climate view'),
      scenario: primary,
      ...options,
    };
  },
  format({ level, variable, agreement, page, scenario, compare, coast }) {
    if (
      level === DEFAULT_CLIMATE.level &&
      variable === DEFAULT_CLIMATE.variable &&
      agreement &&
      page === DEFAULT_CLIMATE.page &&
      scenario === DEFAULT_CLIMATE.scenario &&
      compare === null
    )
      return null;
    const field = `${String(level)}:${variable}:${agreement ? 'agreement' : 'plain'}`;
    // The empty place is the old clock's year: the year is in `t`, as for everything else.
    const path = `${field}:${page}:${scenario}:`;
    if (page !== 'coasts' || !coast) return path + (compare === null ? '' : ':' + compare);
    const choice =
      coast.kind === 'height'
        ? `${String(coast.cm)}cm`
        : `${String(coast.degrees)}C-${String(coast.year)}`;
    return `${path}:${compare ?? ''}:${choice}`;
  },
};

/**
 * The dates of the steps of London's plan (#2395): the plan's own, held to its list by a test.
 * The years' bar marks them while the plan is followed (#2397).
 */
export const LONDON_YEARS = [2030, 2040, 2050, 2070, 2090, 2120] as const;

/**
 * The years the sea's rise has a regional map for, as well as the global curve. The Coasts' page
 * offers them, and the years' bar marks them as its stops (#2403).
 */
export const COAST_YEARS: readonly number[] = [2050, 2100];

/** How many steps the plan has: what a link can name. */
export const LONDON_STEPS = LONDON_YEARS.length;

/**
 * The step of London's plan followed on the estuary (#2395), from 0; null while it is not
 * followed. Example link setting: plan=london:3, its third step. The city is named, so that
 * another's plan can be told from it.
 */
const PLAN_PARAM: Param<number | null> = {
  key: 'plan',
  parse(raw) {
    const [city, step, extra] = raw.split(':');
    const number = Number(step);
    if (
      city !== 'london' ||
      extra !== undefined ||
      !Number.isInteger(number) ||
      number < 1 ||
      number > LONDON_STEPS
    )
      throw new Error('expected a step of London’s plan, such as london:3');
    return number - 1;
  },
  format: (step) => (step === null ? null : `london:${String(step + 1)}`),
};

export interface ClimateState {
  /** The globe behind the Warming curve. Explicit map layers take precedence. */
  readonly warmingMap: 'temperature' | 'natural';
  readonly climate: ClimateSelection;
  /** The evidence to return to when a subject has a map of its own (#2404). */
  readonly climateTopic: (typeof CLIMATE_TOPICS)[number];
  /** The step of London's plan followed on the estuary (#2395), from 0; null while it is not. */
  readonly planStep: number | null;
}

export const CLIMATE_DEFAULTS: ClimateState = {
  warmingMap: 'temperature',
  climate: DEFAULT_CLIMATE,
  climateTopic: 'here',
  planStep: null,
};

export const CLIMATE_PARAMS: Params<ClimateState> = {
  warmingMap: choice('warmingMap', ['temperature', 'natural'], CLIMATE_DEFAULTS.warmingMap),
  climate: CLIMATE_PARAM,
  climateTopic: choice('climateTopic', CLIMATE_TOPICS, CLIMATE_DEFAULTS.climateTopic),
  planStep: PLAN_PARAM,
};
