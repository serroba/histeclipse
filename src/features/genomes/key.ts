/**
 * What the numbers on the globe are (#2212), in a line over the years' track: how many people's
 * DNA is counted, and when they are dated to. In a time with few of them it offers the century
 * with the most; time moves only on a tap, and Back returns.
 */

import {
  fullerYear,
  fullestYear,
  genomesLead,
  type AncientGenomes,
  type FullYear,
  type GenomesNear,
} from '../../data/ancientGenomes';
import { awayFromEarth, type ViewState } from '../../state/viewState';
import { astronomicalYear, formatYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { element } from '../../ui/dom';
import type { MethodId } from '../../sources/datingMethods';
import type { FeatureContext, LayerAction } from '../feature';
import { keepDated } from './datedOnly';

/** Whether the numbers are on screen: on the globe in historical time, with Earth in view. */
export function keyShows(state: ViewState): boolean {
  return (
    state.layers.has('genomes') &&
    state.ma === null &&
    state.mode === 'globe' &&
    !awayFromEarth(state)
  );
}

/** The view at `year`, its day and place kept; the whole track shows if its part does not. */
export function atYear(state: ViewState, year: number): ViewState {
  const { yearsWindow } = state;
  const inside = yearsWindow !== null && year >= yearsWindow.first && year <= yearsWindow.last;
  return {
    ...state,
    time: moveToYear(state.time, astronomicalYear(year)),
    yearsWindow: inside ? yearsWindow : null,
    selection: null,
  };
}

export interface GenomesKey {
  /** What is counted now: only what `dated` dated, if a method is picked. */
  count(data: AncientGenomes, near: GenomesNear, dated: MethodId | null, travelling: boolean): void;
  /** Nothing is counted: off, or not loaded. */
  clear(): void;
  /** Shown or not, as the view has the numbers on screen. */
  show(state: ViewState): void;
  /** The step it offers now, as the Layers panel's row offers it too. */
  offer(): LayerAction | null;
}

export function genomesKey(context: FeatureContext<'overPage'>): GenomesKey {
  const said = element('span', { class: 'genomes-key-said' });
  const go = element('button', { type: 'button', class: 'genomes-key-go', hidden: '' });
  // The ways of life's key's class with its own, so the bar folds and hides them together.
  const root = element(
    'div',
    {
      class: 'ways-legend genomes-key',
      role: 'group',
      'aria-label': 'Ancient genomes',
      'data-testid': 'genomes-key',
      hidden: '',
    },
    said,
    go,
  );
  context.overPage.add(root, 'years');
  let counted = false;
  let offered: LayerAction | null = null;
  // The fullest century, of every genome or of one method's, each worked out once.
  const fullest = new Map<MethodId | null, FullYear | null>();
  go.addEventListener('click', () => offered?.run());

  function fullestOf(data: AncientGenomes, dated: MethodId | null): FullYear | null {
    const kept = fullest.get(dated) ?? fullestYear(data, keepDated(data, dated));
    fullest.set(dated, kept);
    return kept;
  }

  return {
    count(data, near, dated, travelling) {
      counted = true;
      said.textContent = genomesLead(near);
      // While the years play they are on their way already: an offer would only flicker by.
      const fuller = travelling ? null : fullerYear(near, fullestOf(data, dated));
      offered =
        fuller === null
          ? null
          : {
              label: `Go to ${formatYear(astronomicalYear(fuller.year))}: ${fuller.total.toLocaleString('en')} people`,
              run: () => {
                context.change((state) => atYear(state, fuller.year), 'step');
              },
            };
      go.hidden = offered === null;
      go.textContent = offered?.label ?? '';
    },
    clear() {
      counted = false;
      offered = null;
    },
    show(state) {
      root.hidden = !counted || !keyShows(state);
    },
    offer: () => offered,
  };
}
