/**
 * Where the map on the globe changes, as stops under the years' slider (#2403). With Climate
 * futures open on the years ahead, the path picked passes each warming level in some year, and
 * the globe's map is the map of the level passed: so each crossing is a stop, named by its
 * level. That is the bar's answer to "when?". The Coasts' page has a regional map for two years
 * only, and those are its stops. A tap on a stop takes the bar to its year.
 *
 * As London's plan's dates do while the plan is followed (planStops.ts), the stops take the
 * place of the ages' bands in the track they are in: the bar is no taller for them.
 */
import { latestLevel, milestones } from '../../data/warmingCrossings';
import type { WarmingLevels } from '../../data/warmingLevels';
import { SCENARIO_LABELS, type ScenarioId } from '../../data/warmingTypes';
import type { LoadOnce } from '../../state/loadOnce';
import { COAST_YEARS } from '../../state/slices/climate';
import type { ViewState } from '../../state/viewState';
import { isAhead, onPaths } from '../../time/present';
import { element } from '../../ui/dom';
import './planStops.css';

interface MapStop {
  readonly year: number;
  /** What is written under it: a level, or a year. */
  readonly name: string;
  /** In full, for a pointer held over it and for a screen reader. */
  readonly says: string;
  /** Whether the map on the globe is this stop's. */
  readonly current: boolean;
}

export interface MapStopsView {
  /** What the stops are, for a screen reader. */
  readonly label: string;
  readonly stops: readonly MapStop[];
  /** The years the track shows. */
  readonly first: number;
  readonly last: number;
}

export interface MapStops {
  readonly root: HTMLElement;
  render(view: MapStopsView | null, energyVisible?: boolean): void;
}

interface Years {
  readonly first: number;
  readonly last: number;
}

/**
 * The longest bar, in years, that has stops: the industrial era's and shorter. On a longer one
 * the years ahead are a few pixels, the stops would lie on one another, and the ages' bands stay.
 */
export const LONGEST = 400;

/** The years with a regional map of the sea's rise. */
function coastStops(year: number): readonly MapStop[] {
  return COAST_YEARS.map((at) => ({
    year: at,
    name: String(at),
    says: `${String(at)}: a year with a regional map of the sea’s rise. Show ${String(at)}.`,
    current: at === year,
  }));
}

/** The years in which the path passes each warming level, the level passed by `year` marked. */
function crossingStops(index: WarmingLevels, path: ScenarioId, year: number): readonly MapStop[] {
  // The crossings are still ways back to the path when the clock has left it (#2463).
  const passed = onPaths(year) ? latestLevel(index, path, year) : null;
  return milestones(index, path).flatMap(({ level, central, year: at }) => {
    if (at === null || central === null) return [];
    const name = `${String(level)}°C`;
    const [from, to] = central;
    return [
      {
        year: at,
        name,
        says: `${name}, as a 20-year average: the ${SCENARIO_LABELS[path]} path passes it around ${String(at)}, the middle of ${String(from)}–${String(to)} (IPCC AR6, central estimate). Show ${String(at)}.`,
        current: level === passed,
      },
    ];
  });
}

type Asked = Pick<ViewState, 'layers' | 'mode' | 'ma' | 'planStep' | 'climate' | 'time'>;

/** Whether the bar has stops at all: Climate futures open over years that run past today. */
function open(state: Asked, { first, last }: Years): boolean {
  if (!state.layers.has('futures') || state.mode !== 'globe' || state.ma !== null) return false;
  // London's plan has the row while it is followed.
  return state.planStep === null && isAhead(last) && last - first <= LONGEST;
}

/**
 * What the row shows for the view. The year's page follows the bar to the map of the level
 * passed, so its stops are the path's crossings; the Coasts' are its mapped years.
 * A page whose map is picked in the panel, or that has none, has no stops.
 */
export function mapStopsShown(
  state: Asked,
  shown: Years,
  crossings: Pick<LoadOnce<WarmingLevels>, 'want' | 'value'>,
): MapStopsView | null {
  if (!open(state, shown) || state.climate.coast) return null;
  const { page, scenario } = state.climate;
  const year = state.time.date.year;
  const within = (label: string, stops: readonly MapStop[]): MapStopsView | null => {
    const reached = stops.filter((stop) => stop.year >= shown.first && stop.year <= shown.last);
    return reached.length === 0 ? null : { label, stops: reached, ...shown };
  };
  if (page === 'coasts')
    return within('Years with a regional map of the sea’s rise', coastStops(year));
  if (page !== 'timeline') return null;
  crossings.want();
  const index = crossings.value();
  if (index === null) return null;
  return within(
    `When the ${SCENARIO_LABELS[scenario]} path passes each warming level`,
    crossingStops(index, scenario, year),
  );
}

/** A stop as it lies on the row, in pixels. */
export interface Spot {
  /** Its dot's centre, from the row's left. */
  readonly at: number;
  /** How wide its name is. */
  readonly wide: number;
  readonly current: boolean;
  /** At the track's end, where its name ends with its dot and does not run past the row. */
  readonly end: boolean;
}

/** The room kept between two names, and half a dot. */
const CLEAR = 4;
const HALF_DOT = 4.5;

const reach = ({ at, wide, end }: Spot): readonly [number, number] =>
  end ? [at + HALF_DOT - wide, at + HALF_DOT] : [at - wide / 2, at + wide / 2];

/**
 * Which stops are named: the one whose map the globe shows first, then each, in order, that has
 * room beside those already named. The others keep their dots. So a wide track names them all,
 * and a phone's, where two stops are a few pixels apart, names the one that matters now.
 */
export function named(spots: readonly Spot[]): boolean[] {
  const taken: (readonly [number, number])[] = [];
  const result = spots.map(() => false);
  const order = spots
    .map((spot, index) => ({ spot, index }))
    .sort((one, other) => Number(other.spot.current) - Number(one.spot.current));
  for (const { spot, index } of order) {
    const [from, to] = reach(spot);
    if (taken.some(([left, right]) => to + CLEAR > left && from < right + CLEAR)) continue;
    taken.push([from, to]);
    result[index] = true;
  }
  return result;
}

/** How wide a stop is to a finger, where its neighbours leave it the room; and its dot. */
const REACH = 24;
const DOT = 2 * HALF_DOT;

/**
 * How wide each stop is to a tap: 24 px, or as much as lies between it and the stops beside it,
 * so that no stop is under another's. On a phone two crossings are a few pixels apart, and a tap
 * on one dot must not land on the next. A stop at the track's end lies all to the left of its
 * dot, and keeps clear of the stop before it.
 */
export function reaches(spots: readonly Pick<Spot, 'at' | 'end'>[]): number[] {
  const apart = (one: number, other: number): number => {
    const [here, there] = [spots[one], spots[other]];
    return here && there ? Math.abs(here.at - there.at) : Infinity;
  };
  const held = (room: number): number => Math.max(DOT, Math.min(REACH, room));
  const centred = spots.map((_, index) =>
    held(Math.min(apart(index, index - 1), apart(index, index + 1))),
  );
  return spots.map(({ end }, index) => {
    const before = centred[index - 1];
    const own = centred[index] ?? REACH;
    return end && before !== undefined
      ? held(apart(index, index - 1) - before / 2 + HALF_DOT)
      : own;
  });
}

interface Drawn {
  readonly stop: MapStop;
  readonly button: HTMLButtonElement;
  readonly label: HTMLElement;
}

function draw(stop: MapStop, onYear: (year: number) => void): Drawn {
  const label = element('span', { class: 'map-stop-name' }, stop.name);
  const button = element('button', { type: 'button', class: 'map-stop', title: stop.says }, label);
  button.setAttribute('aria-label', stop.says);
  button.addEventListener('click', () => {
    onYear(stop.year);
  });
  return { stop, button, label };
}

export function createMapStops(
  /** Take the bar to a year. */
  onYear: (year: number) => void,
  /** The row's width in pixels; none while it is not laid out. */
  width: (row: HTMLElement) => number = (row) => row.clientWidth,
  /** A name's width in pixels, measured as it is drawn: the site ships no font of its own. */
  measure: (name: HTMLElement) => number = (name) => name.offsetWidth,
): MapStops {
  const root = element('div', {
    class: 'map-stops',
    role: 'group',
    'data-testid': 'map-stops',
    hidden: '',
  });
  let view: MapStopsView | null = null;
  let drawn: readonly Drawn[] = [];
  let built = '';
  /** The row's width, read once for each size it has; the names', once each. */
  let wide = 0;
  const widths = new Map<string, number>();

  function nameWidth({ stop, button, label }: Drawn): number {
    const known = widths.get(stop.name);
    if (known !== undefined) return known;
    // A name left to its dot has no width: it is written to be measured.
    button.classList.remove('is-bare');
    const measured = measure(label);
    if (measured > 0) widths.set(stop.name, measured);
    return measured;
  }

  /** Name the stops the row's width has room for; again when the bar is resized. */
  function fit(): void {
    if (view === null) return;
    if (wide <= 0) wide = width(root);
    if (wide <= 0) return;
    const { first, last } = view;
    const spots = drawn.map((each) => ({
      at: ((each.stop.year - first) / (last - first)) * wide,
      wide: nameWidth(each),
      current: each.stop.current,
      end: each.stop.year >= last,
    }));
    const names = named(spots);
    const taps = reaches(spots);
    drawn.forEach(({ button }, index) => {
      button.classList.toggle('is-bare', names[index] !== true);
      button.style.width = `${String(taps[index] ?? REACH)}px`;
    });
  }

  new ResizeObserver(() => {
    wide = 0;
    fit();
  }).observe(root);
  return {
    root,
    render(next, energyVisible = false) {
      view = next;
      root.hidden = next === null;
      // The ages' bands rest while the stops show (planStops.css): the bar is no taller.
      root.closest('.history-track')?.toggleAttribute('data-stops', energyVisible || next !== null);
      if (next === null) return;
      const { stops, first, last, label } = next;
      root.setAttribute('aria-label', label);
      const key = stops.map(({ says }) => says).join('\n');
      if (key !== built) {
        built = key;
        drawn = stops.map((stop) => draw(stop, onYear));
        root.replaceChildren(...drawn.map(({ button }) => button));
      } else drawn = drawn.map((each, index) => ({ ...each, stop: stops[index] ?? each.stop }));
      for (const { stop, button } of drawn) {
        button.style.left = `${String(((stop.year - first) / (last - first)) * 100)}%`;
        button.classList.toggle('is-end', stop.year >= last);
        if (stop.current) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      }
      fit();
    },
  };
}
