/**
 * The key to the globe's colours under the years' temperature strip (#2181): which map it is, and
 * the scale it is painted in. The measured maps have a colder side and grey for no measurements;
 * the projected ones start at no change, and are hatched where the models agree less.
 */

import { TEMPERATURE, UNMEASURED } from '../../globe/warmingPaint';
import { element } from '../../ui/dom';
import { warmingKeyText, type YearsWarming } from './yearsWarming';
import './warmingKey.css';

/** The scale's colours, evenly apart, and its °C under them. */
function scale(from: number): { readonly colours: string; readonly ticks: readonly string[] } {
  const stops = TEMPERATURE.filter(([celsius]) => celsius >= from);
  return {
    colours: `linear-gradient(to right, ${stops.map(([, r, g, b]) => `rgb(${String(r)} ${String(g)} ${String(b)})`).join(', ')})`,
    ticks: stops.map(([celsius]) =>
      celsius === 0 ? '0' : celsius < 0 ? `−${String(-celsius)}` : `+${String(celsius)}`,
    ),
  };
}

export interface WarmingKey {
  /** The map on the globe; null hides the key. */
  render(shown: YearsWarming | null): void;
}

/** The key, put in `slot`. */
export function createWarmingKey(slot: HTMLElement): WarmingKey {
  const bar = element('span', { class: 'warming-key-bar' });
  const ticks = element('span', { class: 'warming-key-ticks' });
  const swatch = element('span', { class: 'warming-key-swatch' });
  const swatchText = element('span', {});
  const which = element('span', { 'data-testid': 'warming-key-which' });
  const why = element('span', { class: 'warming-key-why' });
  const root = element(
    'div',
    {
      class: 'warming-key',
      role: 'group',
      'aria-label': 'What the globe’s colours show',
      'data-testid': 'warming-key',
      hidden: '',
    },
    element('span', { class: 'warming-key-text' }, which, why),
    element('span', { class: 'warming-key-scale', 'aria-hidden': 'true' }, bar, ticks),
    element('span', { class: 'warming-key-other' }, swatch, swatchText),
  );
  slot.append(root);
  swatch.style.setProperty('--unmeasured', `rgb(${UNMEASURED.join(' ')})`);
  let drawn: YearsWarming['kind'] | null = null;
  return {
    render(shown) {
      root.hidden = shown === null;
      if (shown === null) return;
      const words = warmingKeyText(shown);
      which.textContent = words.which;
      why.textContent = words.why;
      if (shown.kind === drawn) return;
      drawn = shown.kind;
      root.dataset['kind'] = drawn;
      const projected = drawn === 'projected';
      const { colours, ticks: labels } = scale(projected ? 0 : -4);
      bar.style.backgroundImage = colours;
      ticks.replaceChildren(
        ...labels.map((label, at) =>
          element('span', {}, at === labels.length - 1 ? `${label} °C` : label),
        ),
      );
      swatchText.textContent = projected ? 'models agree less' : 'not measured';
    },
  };
}
