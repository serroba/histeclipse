/**
 * An area asked about by a tap, while London's plan is followed on the estuary (#2398). The pin
 * put in one of the plan's areas names it, on the map and under the step, with what the plan
 * aims for there. The pin the plan was entered with is a place, not a question: its area is
 * told once the pin is moved.
 */

import type { GeoPoint } from '../../core/geo';
import { areaAt, type Risk, type ThamesArea, type ThamesAreas } from '../../data/thamesAreas';
import type { ViewState } from '../../state/viewState';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { RISKS } from './thamesRisk';
import './planArea.css';

const same = (a: GeoPoint | null, b: GeoPoint | null): boolean =>
  a === b || (a !== null && b !== null && a.latitude === b.latitude && a.longitude === b.longitude);

/** An area a tap asked about, and the pin the tap put there. */
export interface Asked {
  readonly area: ThamesArea;
  readonly pin: GeoPoint;
}

/**
 * Which area a tap asked about. `seen` is told each view as it is shown, and gives the same
 * answer, the very same, until the pin moves: the map lays its names out again only for a new one.
 */
export function areaAsked(): {
  seen(state: Pick<ViewState, 'planStep' | 'location'>, plan: ThamesAreas | null): Asked | null;
} {
  let following = false;
  // The pin as the plan began to be followed.
  let from: GeoPoint | null = null;
  // The last pin looked up: the view is shown far more often than the pin moves.
  let found: { pin: GeoPoint; plan: ThamesAreas; asked: Asked | null } | null = null;
  return {
    seen({ planStep, location: pin }, plan) {
      if (planStep === null) {
        following = false;
        return null;
      }
      if (!following) [following, from] = [true, pin];
      if (plan === null || pin === null || same(pin, from)) return null;
      if (found?.plan !== plan || !same(found.pin, pin)) {
        const area = areaAt(plan, pin);
        found = { pin, plan, asked: area && { area, pin } };
      }
      return found.asked;
    },
  };
}

const SHORT: Readonly<Record<Risk, string>> = { lower: 'Less', same: 'The same', higher: 'More' };

/** What the plan aims for in an area, in a line's worth of words. */
export function aimOf({ tide, river }: Pick<ThamesArea, 'tide' | 'river'>): string {
  // In two areas upstream the river's own floods are to grow while the tide's risk falls.
  return tide === river
    ? RISKS[tide].title
    : `${SHORT[tide]} tide risk, ${SHORT[river].toLowerCase()} river risk`;
}

/**
 * Where an area's own page sets part of it apart from its aim. Both are areas where the plan
 * accepts more risk (its policy P3): North Kent Marshes proposes the same risk as today (P4) for
 * the east end of Gravesend, and Shell Haven and Fobbing Marshes has exceptions to protect major
 * infrastructure. The answer to a tap there must not say "more risk" and stop. Each is short
 * enough for one line of a narrow phone's sheet, which is a line taller for it.
 */
export const APART: Readonly<Record<string, string>> = {
  'North Kent Marshes': 'Except east Gravesend: the same risk as today.',
  'Shell Haven & Fobbing Marshes': 'Except some major works, which are protected.',
};

/**
 * Under the step: the area asked about, in its colour, with its aim, any part of it the plan sets
 * apart, and what the answer cannot tell. The whole is said as it changes, since it answers a tap
 * on the map.
 */
export function areaLine(): { readonly root: HTMLElement; update(area: ThamesArea | null): void } {
  const swatch = element('i', { 'aria-hidden': 'true' });
  const name = element('strong');
  const aim = element('span');
  const apart = element('p', { class: 'plan-step-apart climate-fine' });
  const root = element(
    'div',
    { class: 'plan-step-area', 'aria-live': 'polite', hidden: '' },
    element('p', { class: 'plan-step-asked' }, swatch, name, aim),
    apart,
    // The source, and the plan's own caution (thamesWhere.ts), where a reader may look for a home.
    element(
      'p',
      { class: 'plan-step-edges climate-fine' },
      ...citedText(
        'From [the plan’s 23 areas](te2100Areas). Edges are simplified, so don’t read a street or a home from them.',
      ),
    ),
  );
  let told: ThamesArea | null = null;
  return {
    root,
    update(area) {
      root.hidden = area === null;
      if (area === told) return;
      told = area;
      if (area === null) return;
      swatch.style.background = RISKS[area.tide].colour;
      name.textContent = area.name;
      aim.textContent = ` · ${aimOf(area)}`;
      apart.textContent = APART[area.name] ?? '';
      apart.hidden = apart.textContent === '';
      // Beside the globe a short panel scrolls: the answer to a tap is not left under its edge.
      root.scrollIntoView({ block: 'nearest' });
    },
  };
}
