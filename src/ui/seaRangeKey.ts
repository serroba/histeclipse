/**
 * The switch for how far the sea could have reached in the warm period on the globe (#2328), and
 * while it is on, its key and what it leaves out.
 */

import { seaRange, SEA_RANGE_COLOURS, seaRangeText, type WarmSea } from '../deepTime/seaRange';
import { citedText } from './citedText';
import { element } from './dom';
import type { WarmView } from './warmPicker';

interface SeaRangeKey {
  readonly root: HTMLElement;
  render(warm: WarmView): void;
}

function keyRow(colour: string, text: string): HTMLElement {
  const swatch = element('span', { class: 'colour-swatch', 'aria-hidden': 'true' });
  swatch.style.background = colour;
  return element('li', {}, swatch, text);
}

export function seaRangeKey(handlers: { onSea(sea: WarmSea): void }): SeaRangeKey {
  const box = element('input', { type: 'checkbox' });
  box.addEventListener('change', () => {
    handlers.onSea(box.checked ? 'range' : 'off');
  });
  const key = element('ul', { class: 'colour-key', 'data-testid': 'sea-range-key' });
  const words = element('p', { 'data-testid': 'sea-range' });
  const root = element(
    'div',
    { hidden: '' },
    element('label', {}, box, ' Show land the sea could have covered'),
    key,
    words,
  );
  return {
    root,
    render(warm) {
      const period = warm?.shown?.period;
      const range = period === undefined ? null : seaRange(period);
      root.hidden = range === null;
      if (warm === null || period === undefined || range === null) return;
      box.checked = warm.sea === 'range';
      key.hidden = !(box.checked && warm.seaDrawn);
      words.hidden = !box.checked;
      if (words.hidden) return;
      if (key.hidden) {
        words.textContent = 'Working out how far the sea reaches…';
        return;
      }
      key.replaceChildren(
        keyRow(SEA_RANGE_COLOURS.low, `Under water with the sea ${String(range.low)} m higher`),
        keyRow(SEA_RANGE_COLOURS.high, `Under water only with it ${String(range.high)} m higher`),
      );
      words.replaceChildren(...citedText(seaRangeText(period, range)));
    },
  };
}
