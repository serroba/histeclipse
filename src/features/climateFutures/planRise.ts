/**
 * The sea the plan allows for beside the path's (#2398), while London's plan is followed: two
 * bars that stay with every step. The plan's rise by 2100, and what the path picked brings near
 * the river's mouth, with its likely range; with two paths compared, both. The two count from
 * different years, and the note that says so stays with the bars.
 */

import type { ScenarioId } from '../../data/warmingTypes';
import type { LoadOnce } from '../../state/loadOnce';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { riseTrack } from './riseBar';
import type { SeaLevels } from './seaLevel';
import { risesPicked, type PathRise } from './thamesModel';
import './planRise.css';

export interface RiseView {
  /** The paths' sea levels, once loaded. */
  readonly sea: SeaLevels | null;
  readonly failed: boolean;
  /** The path picked, and the one beside it, if any. */
  readonly paths: readonly ScenarioId[];
}

/** What the bars are told: the sea's file as far as it has come, and the paths picked. */
export function riseView(
  sea: Pick<LoadOnce<SeaLevels>, 'value' | 'status'>,
  { scenario, compare }: { readonly scenario: ScenarioId; readonly compare: ScenarioId | null },
): RiseView {
  return {
    sea: sea.value(),
    failed: sea.status() === 'failed',
    paths: compare === null ? [scenario] : [scenario, compare],
  };
}

/** The sea point the paths' rise is read at, said where a pointer rests on the row. */
const WHERE = 'At the IPCC’s sea point nearest the river’s mouth';

/** A row: what it is and its figure on a line, with its bar under them, the whole width. */
function row(name: string, figure: string, aside: string, ...bar: HTMLElement[]): HTMLElement {
  return element(
    'li',
    {},
    element('span', {}, name),
    element('strong', {}, figure),
    element('small', {}, aside),
    ...bar,
  );
}

/** A path's row; where the sea's maps leave the path out, that they do. */
function pathRow({ name, rise }: PathRise): HTMLElement {
  const told =
    rise === null
      ? row(`${name}, here`, '', 'no estimate')
      : row(
          `${name}, here`,
          `${String(rise.cm)} cm`,
          `likely ${String(rise.range[0])} to ${String(rise.range[1])}`,
          riseTrack(rise),
        );
  told.title = WHERE;
  return told;
}

export function planRise(): { readonly root: HTMLElement; update(view: RiseView): void } {
  const bars = element('ul', {
    class: 'plan-rise-rows',
    'aria-label': 'Sea rise by 2100 at the river’s mouth',
  });
  // Said as it changes. Not a `status`: the panel's own is the one its readers look for.
  const status = element('p', { class: 'climate-fine plan-rise-status', 'aria-live': 'polite' });
  const root = element(
    'div',
    { class: 'plan-rise' },
    bars,
    status,
    element(
      'p',
      { class: 'climate-fine' },
      ...citedText(
        'Counted from [1981–2000](te2100Review2026) ([plan](te2100Barrier)), 1995–2014 ([paths](garner2021)).',
      ),
    ),
  );
  return {
    root,
    update({ sea, failed, paths }) {
      status.textContent =
        sea !== null
          ? ''
          : failed
            ? 'Could not load the paths’ sea levels.'
            : 'Loading the paths’ sea levels…';
      status.hidden = sea !== null;
      if (sea === null) {
        bars.replaceChildren();
        return;
      }
      const { plan, paths: picked } = risesPicked(sea, paths);
      const planned = row(
        'Sea rise the plan allows for',
        `${String(plan.cm)} cm`,
        'by 2100',
        riseTrack(plan),
      );
      planned.classList.add('is-plan');
      bars.replaceChildren(planned, ...picked.map(pathRow));
    },
  };
}
