/**
 * Climate futures' key (#2392), in a line over the years' track: what the colours on the globe
 * stand for, for whichever of its maps is there. It stays with the map while the panel is put
 * away; the fuller keys stay in the panel's rows.
 */

import type { Risk } from '../../data/thamesAreas';
import type { WarmingMap } from '../../data/warmingLevels';
import type { WarmingLevel, WarmingVariable } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import type { FeatureContext } from '../feature';
import { hoursScale } from './heatWork';
import { levelName } from './heatWorkModel';
import { scale } from './panel';
import { RISK_ORDER, RISKS } from './thamesRisk';
import './mapKey.css';

/** The map of Climate futures' on the globe. */
export type MapShown =
  | {
      readonly map: 'field';
      readonly variable: WarmingVariable;
      readonly level: WarmingLevel;
      /** Whether the hatching is drawn, where the models do not agree. */
      readonly hatched: boolean;
    }
  /** The working hours heat takes; `warmer` is the map's place among the study's, coolest first. */
  | { readonly map: 'hours'; readonly warmer: number }
  /** The areas of London's plan. */
  | { readonly map: 'areas' };

export interface FuturesKey {
  show(shown: MapShown | null): void;
}

/** Which map is on the globe: a row's own takes the field's place while it shows. */
export function mapShown(
  row: { readonly areas: boolean; readonly warmer: number | null },
  field: Pick<WarmingMap, 'variable' | 'level'> | undefined,
  hatched: boolean,
): MapShown | null {
  if (row.areas) return { map: 'areas' };
  if (row.warmer !== null) return { map: 'hours', warmer: row.warmer };
  if (field === undefined) return null;
  return { map: 'field', variable: field.variable, level: field.level, hatched };
}

const WHAT: Readonly<Record<WarmingVariable, string>> = {
  temperature: 'Warmer than 1850–1900',
  precipitation: 'Rainfall against 1850–1900',
};
/** The plan's three aims, in a word or two: the row gives them in full. */
const AIMS: Readonly<Record<Risk, string>> = {
  lower: 'less risk',
  same: 'the same',
  higher: 'more risk',
};

const world = (level: number): string => `with the world ${String(level)}°C warmer`;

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
    says: element('span', {}),
    hatching,
  };
}

/** The title, and what follows the colours. */
function words(shown: MapShown): readonly [title: string, says: string] {
  if (shown.map === 'areas') return ['London’s plan', 'than today, from the tide'];
  if (shown.map === 'hours') {
    const when = shown.warmer === 0 ? `in ${levelName(0)}` : world(shown.warmer + 1);
    return ['Hours of heavy work lost to heat a year', when];
  }
  return [WHAT[shown.variable], world(shown.level)];
}

export function futuresKey(context: FeatureContext<'overPage'>): FuturesKey {
  const { title, temperature, precipitation, hours, aims: areas, says, hatching } = parts();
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
    title,
    temperature,
    precipitation,
    hours,
    areas,
    says,
    hatching,
  );
  context.overPage.add(root, 'years');
  return {
    show(shown) {
      root.hidden = shown === null;
      if (shown === null) return;
      const field = shown.map === 'field' ? shown : null;
      temperature.hidden = field?.variable !== 'temperature';
      precipitation.hidden = field?.variable !== 'precipitation';
      hours.hidden = shown.map !== 'hours';
      areas.hidden = shown.map !== 'areas';
      hatching.hidden = field?.hatched !== true;
      [title.textContent, says.textContent] = words(shown);
      root.dataset['map'] = field?.variable ?? shown.map;
    },
  };
}
