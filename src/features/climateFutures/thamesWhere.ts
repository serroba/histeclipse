/**
 * Where London's plan protects more, as much, or less (#2060): the way to the areas on the globe,
 * what their colours mean, and each area by name.
 */

import type { GeoPoint } from '../../core/geo';
import type { ThamesAreas } from '../../data/thamesAreas';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import type { ThamesAsks, ThamesFile } from './thamesGlobe';
import { areasOf, closeOver, pinWords, RISK_ORDER, RISKS, wholeThames } from './thamesRisk';
import './thamesWhere.css';

export interface WhereView {
  readonly file: ThamesFile;
  /** The place pinned, if any. */
  readonly pin: GeoPoint | null;
}

function key(plan: ThamesAreas, go: ThamesAsks['go']): HTMLElement[] {
  return RISK_ORDER.map((risk) => {
    const { colour, title, what } = RISKS[risk];
    const swatch = element('span', { class: 'thames-swatch', 'aria-hidden': 'true' });
    swatch.style.background = colour;
    const areas = areasOf(plan, risk);
    return element(
      'details',
      {},
      element(
        'summary',
        {},
        swatch,
        element('strong', {}, title),
        ` · ${String(areas.length)} areas`,
        element('span', { class: 'thames-what' }, what),
      ),
      element(
        'ul',
        {},
        ...areas.map((area) => {
          const pick = element('button', { type: 'button' }, area.name);
          pick.addEventListener('click', () => {
            go(closeOver(area), area);
          });
          return element('li', {}, pick);
        }),
      ),
    );
  });
}

export function thamesWhere(go: ThamesAsks['go']): {
  /** The way to the areas on the globe: the plan puts it first (#2391). */
  readonly see: HTMLElement;
  readonly nodes: readonly HTMLElement[];
  readonly update: (view: WhereView) => void;
} {
  const see = element(
    'button',
    { type: 'button', class: 'climate-pick thames-see' },
    'See the plan’s 23 areas from above',
  );
  see.addEventListener('click', () => {
    go(wholeThames(window.innerWidth > window.innerHeight));
  });
  const areas = element('div', { class: 'thames-areas' });
  const status = element('p', { class: 'climate-fine', role: 'status' });
  const pin = element('p', { role: 'status' });
  let listed: ThamesAreas | null = null;
  return {
    see,
    nodes: [
      element('h3', {}, 'Is every place protected alike?'),
      citedParagraph(
        'No. The plan sets [an aim for each of 23 areas](te2100Areas): how the risk of flooding should compare with today’s as the sea rises.',
      ),
      pin,
      status,
      areas,
      element(
        'p',
        { class: 'climate-fine' },
        'Colours are for floods from the tide. In Twickenham and Richmond the risk from the river’s own floods is to grow. Within two of the red areas, part of Gravesend and some major works are protected more. Edges are simplified, so don’t read a street or a home from them.',
      ),
    ],
    update({ file: { plan, failed }, pin: at }) {
      status.textContent =
        plan !== null ? '' : failed ? 'Could not load the areas.' : 'Loading the areas…';
      see.disabled = plan === null;
      if (plan === null) return;
      if (plan !== listed) areas.replaceChildren(...key(plan, go));
      listed = plan;
      const words = at === null ? null : pinWords(plan, at);
      pin.hidden = words === null;
      if (pin.textContent !== words) pin.textContent = words;
    },
  };
}
