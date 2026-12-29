/**
 * Climate futures' key (#2392), in a line over the years' track: what the colours on the globe
 * stand for, for whichever of its maps is there. It stays with the map while the panel is put
 * away; the fuller keys stay in the panel's rows.
 *
 * It begins with the maps there are, in one row (#2403): the one on the globe is marked, and a
 * tap on another puts that one there. A phone has them in a list, which takes no line of its own.
 */

import type { Risk } from '../../data/thamesAreas';
import type { WarmingMap } from '../../data/warmingLevels';
import type { WarmingLevel, WarmingVariable } from '../../data/warmingTypes';
import { climateChanged } from '../../state/slices/climate';
import { element } from '../../ui/dom';
import type { FeatureContext } from '../feature';
import { EXPOSED_COLOUR, REFERENCE_COLOUR, SHORE_COLOUR } from './coastTrace';
import type { CoastReport } from './coasts';
import { hoursScale } from './heatWork';
import { levelName } from './heatWorkModel';
import { isMapPick, MAP_NAMES, MAP_PICKS, mapPicked, picking, type MapPick } from './mapPicks';
import { scale } from './panel';
import type { CurtainSides, twoFutures } from './curtain';
import type { ClimateShown } from './shown';
import { RISK_ORDER, RISKS } from './thamesRisk';
import './mapKey.css';

/** The map of Climate futures' on the globe. */
export type MapShown =
  | {
      readonly map: 'field';
      readonly variable: WarmingVariable;
      readonly level: WarmingLevel;
      readonly curtain?: CurtainSides;
      /** Whether the hatching is drawn, where the models do not agree. */
      readonly hatched: boolean;
    }
  /** The working hours heat takes; `warmer` is the map's place among the study's, coolest first. */
  | { readonly map: 'hours'; readonly warmer: number }
  /** The areas of London's plan. */
  | { readonly map: 'areas' }
  /** The shore once the sea has risen. */
  | { readonly map: 'coasts' }
  /** A path is shown and none of its maps is on the globe: one on its way, or a page with none. */
  | { readonly map: 'none' };

export interface FuturesKey {
  /** Regional data and the reference switch can change without moving the time bar. */
  coast: CoastReport;
  /** The map on the globe, and the one picked: the two differ while a map is on its way. */
  show(shown: MapShown | null, picked?: MapPick | null): void;
}

interface Row {
  readonly areas: boolean;
  readonly warmer: number | null;
}
type Field = Pick<WarmingMap, 'variable' | 'level'> | undefined;

/**
 * Which map is on the globe: a row's own takes the field's place while it shows. `selection` is
 * what the panel shows, while a path is shown: without one the key is another's.
 */
export function mapShown(
  row: Row,
  field: Field,
  selection: Pick<ClimateShown, 'page' | 'agreement'> | null,
): MapShown | null {
  if (row.areas) return { map: 'areas' };
  if (row.warmer !== null) return { map: 'hours', warmer: row.warmer };
  if (selection === null) return null;
  if (selection.page === 'coasts') return { map: 'coasts' };
  if (field === undefined) return { map: 'none' };
  const { variable, level } = field;
  return { map: 'field', variable, level, hatched: selection.agreement };
}

/** What the key is given: the map on the globe, and the one picked. `hours`: theirs is asked for. */
export function keyShown(
  row: Row,
  field: Field,
  selection: ClimateShown | null,
  hours: boolean,
  split?: ReturnType<typeof twoFutures>,
): [MapShown | null, MapPick | null] {
  // The comparison path may have the only map this early in the century.
  const shown = mapShown(row, field ?? split?.other ?? undefined, selection);
  const key = shown?.map === 'field' && split?.sides ? { ...shown, curtain: split.sides } : shown;
  return [key, selection === null ? null : mapPicked(selection, hours)];
}
/** The plan's three aims, in a word or two: the row gives them in full. */
const AIMS: Readonly<Record<Risk, string>> = {
  lower: 'less risk',
  same: 'the same',
  higher: 'more risk',
};

const world = (level: number): string => `with the world ${String(level)}°C warmer`;
/** A field's change and the world's warming are counted from the same years: said once. */
const SINCE = 'than 1850–1900';

/** As short as they go, where "risk" is said once after them. */
const AIMS_SHORT: Readonly<Record<Risk, string>> = {
  lower: 'less',
  same: 'the same',
  higher: 'more',
};

/** The colours of the plan's areas, each with its aim; `short` where the line has little room. */
export function aims(short = false): HTMLElement {
  const words = short ? AIMS_SHORT : AIMS;
  return element(
    'span',
    { class: 'futures-aims' },
    ...RISK_ORDER.map((risk) => {
      const swatch = element('i', { 'aria-hidden': 'true' });
      swatch.style.background = RISKS[risk].colour;
      return element('span', {}, swatch, words[risk]);
    }),
  );
}

function coastlineKey() {
  const item = (name: string, colour: string) => {
    const mark = element('i', { 'aria-hidden': 'true' });
    mark.style.background = colour;
    return element('span', {}, mark, name);
  };
  const reference = item('Reference', REFERENCE_COLOUR);
  const wet = item('New water', SHORE_COLOUR);
  const dry = item('Exposed land', EXPOSED_COLOUR);
  const label = element('strong');
  const root = element('span', { class: 'futures-shore' }, label, reference, wet, dry);
  const show: CoastReport = (text, style) => {
    label.textContent = text;
    reference.hidden = style === 'none' || style === 'reference';
    wet.hidden = style !== 'global' && style !== 'regional';
    dry.hidden = style !== 'regional';
  };
  return { root, show };
}

function parts() {
  const hatching = element(
    'span',
    { class: 'climate-key futures-hatching' },
    element('span', { class: 'is-weak' }, 'weak signal'),
    element('span', { class: 'is-conflict' }, 'models disagree'),
  );
  return {
    title: element('span', { class: 'ways-legend-title' }),
    temperature: element('span', { class: 'futures-ramp' }, scale('temperature')),
    precipitation: element('span', { class: 'futures-ramp' }, scale('precipitation')),
    hours: element('span', { class: 'futures-ramp is-hours' }, hoursScale()),
    aims: aims(),
    shore: coastlineKey(),
    says: element('span', {}),
    hatching,
  };
}

/**
 * The title, and what follows the colours: either may be empty. A map the row names needs no
 * title: its name is the marked one's.
 */
function words(shown: MapShown): readonly [title: string, says: string] {
  if (shown.map === 'areas') return ['London’s plan', 'than today, from the tide'];
  if (shown.map === 'hours') {
    const when = shown.warmer === 0 ? `in ${levelName(0)}` : world(shown.warmer + 1);
    return ['Hours of heavy work lost to heat a year', when];
  }
  if (shown.map === 'coasts' || shown.map === 'none') return ['', ''];
  if (shown.curtain) {
    const pair = [shown.curtain.left, shown.curtain.right]
      .map(({ level }) => (level === null ? 'no map' : `+${String(level)}°C`))
      .join(' / ');
    return ['', `World ${pair} vs 1850–1900`];
  }
  return ['', `${world(shown.level)} ${SINCE}`];
}

const PICKS_LABEL = 'Map on the globe';

/** The maps in a row, and in a list for a phone; `choose` hears the one picked. */
function picks(choose: (pick: MapPick) => void) {
  const buttons = MAP_PICKS.map((pick) => {
    const button = element('button', { type: 'button', 'aria-pressed': 'false' }, MAP_NAMES[pick]);
    button.addEventListener('click', () => {
      choose(pick);
    });
    return [pick, button] as const;
  });
  const row = element(
    'span',
    { class: 'futures-picks', role: 'group', 'aria-label': PICKS_LABEL },
    ...buttons.map(([, button]) => button),
  );
  // What the list says on a page with no map: not one of its choices.
  const none = element('option', { value: '', disabled: '', hidden: '' }, 'No map');
  const list = element(
    'select',
    { class: 'futures-pick', 'aria-label': PICKS_LABEL },
    none,
    ...MAP_PICKS.map((pick) => element('option', { value: pick }, MAP_NAMES[pick])),
  );
  list.addEventListener('change', () => {
    if (isMapPick(list.value)) choose(list.value);
  });
  return {
    nodes: [row, list],
    show(picked: MapPick | null, offered: boolean) {
      row.hidden = !offered;
      list.hidden = !offered;
      for (const [each, button] of buttons)
        button.setAttribute('aria-pressed', String(each === picked));
      list.value = picked ?? '';
    },
  };
}

export function futuresKey(
  context: FeatureContext<'overPage'>,
  /** Ask for the hours' map, or for another in its place. */
  hoursAsked: (on: boolean) => void,
): FuturesKey {
  const { title, temperature, precipitation, hours, aims: areas, shore, says, hatching } = parts();
  const maps = picks((pick) => {
    hoursAsked(pick === 'hours');
    context.change((state) => ({
      ...state,
      climateTopic: pick === 'hours' ? 'stories' : state.climateTopic,
      climate: climateChanged(state.climate, picking(pick, state.climate.page)),
    }));
  });
  // The ways of life's key's class with its own, so the bar folds and hides them together.
  const root = element(
    'div',
    {
      class: 'ways-legend futures-key',
      role: 'group',
      'aria-label': 'Climate futures on the globe',
      'data-testid': 'futures-key',
      hidden: '',
    },
    ...maps.nodes,
    title,
    temperature,
    precipitation,
    hours,
    areas,
    shore.root,
    says,
    hatching,
  );
  context.overPage.add(root, 'years');
  return {
    coast: shore.show,
    show(shown, picked = null) {
      root.hidden = shown === null;
      if (shown === null) return;
      const field = shown.map === 'field' ? shown : null;
      // London's plan has the globe to itself while its areas are on it.
      maps.show(picked, shown.map !== 'areas');
      temperature.hidden = field?.variable !== 'temperature';
      precipitation.hidden = field?.variable !== 'precipitation';
      hours.hidden = shown.map !== 'hours';
      areas.hidden = shown.map !== 'areas';
      shore.root.hidden = shown.map !== 'coasts';
      hatching.hidden = field?.hatched !== true;
      [title.textContent, says.textContent] = words(shown);
      title.hidden = title.textContent === '';
      says.hidden = says.textContent === '';
      root.dataset['map'] = field?.variable ?? shown.map;
    },
  };
}
