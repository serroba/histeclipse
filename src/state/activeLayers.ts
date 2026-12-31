/**
 * The layers on, as the chips beside Layers show them (#728): each by name, and whether it has
 * data at the moment shown (#751): available, drawn on another span, outside the times its data
 * covers, or a year it has none for; with what it reaches and where its data is. Available does
 * not claim data at every place. A layer whose data is still loading, or could not load, says so
 * and offers to try again: its feature reports how its load stands. Turning a layer on or off
 * never moves time or the camera; going to where its data is, is a choice of its own.
 */

import { formatMa } from '../time/format';
import { astronomicalYear, formatYear } from '../time/year';
import { LAYER_GROUPS, type Coverage as Covers, type LayerChoice } from './layerCatalog';
import { LAYERS, SPAN_LABELS, type Layer, type Span, type ViewState } from './viewState';

/** Whether a layer on has data at the moment shown (#751). */
type Coverage = 'available' | 'other-span' | 'outside' | 'gap' | 'loading' | 'failed';

/** How a layer's load stands, as its feature reports it, while it is loading or has failed. */
export type LayerLoad =
  { readonly state: 'loading' } | { readonly state: 'failed'; readonly retry: () => void };

/** Where to go for a layer's data: a span (at a moment of its own there), or a year. */
export interface GoTo {
  readonly span: Span;
  readonly ma?: number;
  readonly year?: number;
  /** The years its record covers, for the bar to show (#1078), where the year lies outside them. */
  readonly years?: { readonly first: number; readonly last: number };
  readonly label: string;
}

export interface ActiveLayer {
  readonly layer: Layer;
  readonly label: string;
  /** Whether it has data at the moment shown, and if not why. */
  readonly coverage: Coverage;
  /** Whether it draws here: its coverage is available. */
  readonly draws: boolean;
  /** Where it has none here, why, in a few words a phone shows: "none in 1995". */
  readonly why: string | null;
  /** How far its data reaches. */
  readonly reach: string;
  /** Where its data is, where it has none here. */
  readonly goTo: GoTo | null;
  /** Try its load again, where it failed. */
  readonly retry: (() => void) | null;
  /** Whether it has a list to find its things in (#850). */
  readonly list: boolean;
  /** What it says beside its name where it draws (#1159), in a few words, and in full. */
  readonly brief: Brief | null;
}

/** A layer's few words beside its name on its chip, and the whole of what they stand for. */
export interface Brief {
  readonly short: string;
  readonly full: string;
}

const CHOICES: ReadonlyMap<Layer, LayerChoice> = new Map(
  LAYER_GROUPS.flatMap((group) => group.layers.map((choice) => [choice.id, choice] as const)),
);

/** The span a view shows. */
export function spanShown(state: Pick<ViewState, 'ma' | 'deepScale'>): Span {
  return state.ma === null ? 'years' : state.deepScale;
}

type Moment = Pick<ViewState, 'layers' | 'ma' | 'deepScale' | 'time'> &
  Partial<Pick<ViewState, 'energyView'>>;
// Only the map of national final use has the catalogue's 1990–2024 limits.
// Other energy accounts show their own observations, gaps and date controls.
function nationalOnly(layer: Layer, state: Moment) {
  return layer !== 'energy' || (state.energyView ?? 'countries') === 'countries';
}

const yearWords = (year: number): string => formatYear(astronomicalYear(year));

type Within = Pick<ActiveLayer, 'coverage' | 'why' | 'goTo'>;

const AVAILABLE: Within = { coverage: 'available', why: null, goTo: null };

/** Where it has data here by its record, how its load stands, if loading or failed. */
function loaded(load: LayerLoad | undefined): Pick<ActiveLayer, 'coverage' | 'why' | 'retry'> {
  if (load === undefined) return { ...AVAILABLE, retry: null };
  if (load.state === 'loading') return { coverage: 'loading', why: 'loading…', retry: null };
  return { coverage: 'failed', why: 'could not load', retry: load.retry };
}

/** In the years: outside the years its data covers, or a year it has none for. */
function withinYears(covers: Covers, year: number): Within {
  if (covers.years === undefined) return AVAILABLE;
  const [from, to] = covers.years;
  if (year < from || year > to) {
    const nearest = year < from ? from : to;
    const why = year < from ? `none before ${yearWords(from)}` : `none after ${yearWords(to)}`;
    return {
      coverage: 'outside',
      why,
      goTo: {
        span: 'years',
        year: nearest,
        years: { first: from, last: to },
        label: yearWords(nearest),
      },
    };
  }
  if (covers.gaps?.includes(year) !== true) return AVAILABLE;
  // A gap lies inside the record (the catalogue ends a record at its last year measured).
  let next = year + 1;
  while (covers.gaps.includes(next)) next += 1;
  return {
    coverage: 'gap',
    why: `none in ${yearWords(year)}`,
    goTo: { span: 'years', year: next, label: yearWords(next) },
  };
}

/** In deep time: older than its data reaches (every deep record reaches the present). */
function withinMa(covers: Covers, ma: number, span: Span): Within {
  const oldest = covers.oldestMa;
  if (oldest === undefined || ma <= oldest) return AVAILABLE;
  return {
    coverage: 'outside',
    why: `none before ${formatMa(oldest)}`,
    goTo: { span, ma: oldest, label: formatMa(oldest) },
  };
}

/**
 * The layers on, in the catalogue's order, each with whether it has data here: by its span and
 * record first (no load can bring data where there is none), then by how its load stands, as
 * the features report it (null: neither loading nor failed); and, where one draws, what its
 * feature says beside its name (#1159).
 */
export function activeLayers(
  state: Moment,
  reported: Iterable<readonly [Layer, LayerLoad | null]> = [],
  briefs: Iterable<readonly [Layer, Brief | null]> = [],
): ActiveLayer[] {
  const loads = new Map<Layer, LayerLoad>();
  for (const [layer, load] of reported) if (load !== null) loads.set(layer, load);
  const said = new Map(briefs);
  const span = spanShown(state);
  return LAYERS.filter((layer) => state.layers.has(layer)).flatMap((layer): ActiveLayer[] => {
    const choice = CHOICES.get(layer);
    if (choice === undefined) return [];
    const base = {
      layer,
      label: choice.label,
      reach: choice.reach,
      list: choice.list === true,
      brief: null,
    };
    const to = choice.spans[0];
    if (!choice.spans.includes(span) && to !== undefined) {
      const goTo: GoTo = {
        span: to,
        ...(choice.arrive === undefined ? {} : { ma: choice.arrive.ma }),
        label: choice.arrive?.label ?? SPAN_LABELS[to],
      };
      const only = choice.spans.map((each) => SPAN_LABELS[each]).join(', ');
      return [
        { ...base, coverage: 'other-span', draws: false, why: `on ${only}`, goTo, retry: null },
      ];
    }
    const covers = nationalOnly(layer, state) ? choice.covers : undefined;
    // On a span it draws on: the years when no deep time is shown, else deep time.
    const within =
      covers === undefined
        ? AVAILABLE
        : state.ma === null
          ? withinYears(covers, state.time.date.year)
          : withinMa(covers, state.ma, span);
    if (within.coverage !== 'available') return [{ ...base, ...within, draws: false, retry: null }];
    const load = loaded(loads.get(layer));
    const draws = load.coverage === 'available';
    const brief = draws ? (said.get(layer) ?? null) : null;
    return [{ ...base, ...load, goTo: null, draws, brief }];
  });
}

/** A layer on that draws on this span but has nothing here: why, and its step, as its chip has. */
export interface Absent {
  readonly why: string;
  readonly goTo: GoTo | null;
  readonly retry: (() => void) | null;
}

/**
 * The layers on with nothing here on a span they draw on (#751): outside their record, a gap in
 * it, loading or failed. The Layers panel's rows say the same as the chips from these; a layer
 * on another span says so in its own way, and one that draws has nothing to say here.
 */
export function absentLayers(active: readonly ActiveLayer[]): ReadonlyMap<Layer, Absent> {
  return new Map(
    active.flatMap((each): (readonly [Layer, Absent])[] =>
      each.draws || each.coverage === 'other-span' || each.why === null
        ? []
        : [[each.layer, { why: each.why, goTo: each.goTo, retry: each.retry }]],
    ),
  );
}

/** A step a row offers: its words, and what it does. */
interface Step {
  readonly label: string;
  readonly run: () => void;
}

/**
 * The layers on with nothing here (`absentLayers`), each with its step as a row's button: Go to
 * where its data is, or Try again.
 */
/** A layer with nothing here, as a row or the dock says it: why, and its step, if any. */
export interface AbsentStep {
  readonly why: string;
  readonly step: Step | null;
}

export function absentSteps(
  active: readonly ActiveLayer[],
  onGoTo: (to: GoTo) => void,
): Map<Layer, AbsentStep> {
  return new Map(
    [...absentLayers(active)].map(([layer, { why, goTo, retry }]) => {
      const go = (to: GoTo): Step => ({
        label: `Go to ${to.label}`,
        run: () => {
          onGoTo(to);
        },
      });
      const step =
        goTo !== null ? go(goTo) : retry === null ? null : { label: 'Try again', run: retry };
      return [layer, { why, step }] as const;
    }),
  );
}
