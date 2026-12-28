/**
 * A rise of the sea by 2100 as a bar (#2060): the middle estimate, with the likely range as a
 * line over it. The plan's own has no range.
 */

import { element } from '../../ui/dom';
import { LONGEST, type Rise } from './thamesModel';
import './riseBar.css';

const part = (cm: number): string => `${((100 * cm) / LONGEST).toFixed(1)}%`;

/** The bar alone, on the scale every rise shares. */
export function riseTrack({ cm, range }: Pick<Rise, 'cm' | 'range'>): HTMLElement {
  const fill = element('span', { class: 'thames-fill' });
  fill.style.width = part(cm);
  const track = element('span', { class: 'thames-track', 'aria-hidden': 'true' }, fill);
  if (range !== null) {
    const spread = element('span', { class: 'thames-range' });
    spread.style.left = part(range[0]);
    spread.style.width = part(range[1] - range[0]);
    track.append(spread);
  }
  return track;
}

/** A row of the whole plan's list (`thames-rises`): the name, the bar, the figure, the range. */
export function riseBar(rise: Rise): HTMLElement {
  const { name, cm, range, shown } = rise;
  const value = element('strong', {}, `${String(cm)} cm`);
  const row = element('li', {}, element('span', {}, name), riseTrack(rise), value);
  if (range !== null)
    row.append(element('small', {}, `likely ${String(range[0])} to ${String(range[1])}`));
  row.classList.toggle('is-shown', shown);
  row.classList.toggle('is-plan', range === null);
  return row;
}
