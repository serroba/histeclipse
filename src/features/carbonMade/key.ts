/**
 * What the glow over Earth is (#2245), in a line in the time bar: the field and Sun carbon-14 is
 * drawn for, and the way to its card. The curve of carbon-14 in the air turns the layer on, not
 * Layers, so what the layer says of itself is said here, on the years' bar and on deep time's.
 *
 * DOM glue, covered by the Playwright suite.
 */

import { awayFromEarth, type ViewState } from '../../state/viewState';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import type { FeatureContext, LayerAction } from '../feature';
import './key.css';

export interface CarbonMadeKey {
  /** What it says now, on the bar of the time shown; null hides it. */
  render(state: ViewState, said: string | null): void;
}

export function carbonMadeKey(
  context: FeatureContext<'overPage' | 'deepTime'>,
  action: LayerAction,
): CarbonMadeKey {
  const line = (): { readonly root: HTMLElement; readonly say: (text: string | null) => void } => {
    const words = element('span', { class: 'carbon-made-said' });
    const open = element('button', { type: 'button', class: 'carbon-made-how' }, action.label);
    open.addEventListener('click', action.run);
    // The ways of life's key's class with its own, so the bar folds and hides them together.
    const root = element(
      'div',
      { class: 'ways-legend carbon-made-key', hidden: '' },
      element('span', { class: 'ways-legend-title' }, 'Carbon-14 made in the sky'),
      words,
      open,
    );
    let shown: string | null = null;
    return {
      root,
      say(text) {
        root.hidden = text === null;
        // Built again only when its words change: a link in them keeps the focus.
        if (text === null || text === shown) return;
        shown = text;
        words.replaceChildren(...citedText(text));
      },
    };
  };
  const [years, deep] = [line(), line()];
  context.overPage.add(years.root, 'years');
  context.deepTime.chartSlot.append(deep.root);
  return {
    render(state, said) {
      const here = awayFromEarth(state) ? null : said;
      years.say(state.ma === null ? here : null);
      deep.say(state.ma === null ? null : here);
    },
  };
}
