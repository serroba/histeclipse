/**
 * The Temperature legend's past warm periods (#533): the picker of a map, the words about the
 * one on the globe, and the heading that says what the colours show.
 */

import type { WarmPast } from '../data/warmPast';
import { warmKey, warmMa, warmText, type WarmShown } from '../deepTime/warmPast';
import { citedText } from './citedText';
import { element } from './dom';

/** The maps on offer, and the one on the globe; null until they load. */
export type WarmView = { readonly index: WarmPast; readonly shown: WarmShown | null } | null;

interface WarmPicker {
  readonly label: HTMLElement;
  readonly words: HTMLElement;
  render(warm: WarmView): void;
}

/** The picker of a warm period's map (#533): each period's maps, its moment gone to when picked. */
export function warmPicker(onWarm: (picked: string | null, ma: number | null) => void): WarmPicker {
  const picker = element('select', { class: 'deep-coast', 'aria-label': 'Past warm period' });
  const label = element('label', { hidden: '' }, ' Past warm periods ', picker);
  const words = element('p', { hidden: '', 'data-testid': 'warm-past' });
  let listed: WarmPast | null = null;
  const maOf = new Map<string, number>();
  picker.addEventListener('change', () => {
    onWarm(picker.value === '' ? null : picker.value, maOf.get(picker.value) ?? null);
  });
  function list(index: WarmPast): void {
    listed = index;
    picker.replaceChildren(
      element('option', { value: '' }, 'none picked'),
      ...index.periods.map((period) => {
        const options = period.maps.map((map) => {
          maOf.set(warmKey(period, map), warmMa(period));
          return element('option', { value: warmKey(period, map) }, map.label);
        });
        return element('optgroup', { label: period.name }, ...options);
      }),
    );
  }
  return {
    label,
    words,
    render(warm: WarmView): void {
      label.hidden = warm === null;
      const shown = warm?.shown ?? null;
      words.hidden = shown === null;
      if (warm === null) return;
      if (listed !== warm.index) list(warm.index);
      picker.value = shown === null ? '' : warmKey(shown.period, shown.map);
      if (shown !== null) words.replaceChildren(...citedText(warmText(warm.index, shown)));
    },
  };
}

/** What the colours show: a warm period's change, the change from today, or the temperature. */
export function headingText(changing: boolean, warm: WarmView): string {
  const season = warm?.shown?.map.season;
  if (season !== undefined) {
    return `Colours: how much warmer or colder than before industry, over ${season === 'annual' ? 'a year' : 'June to August'}`;
  }
  return changing
    ? 'Colours: how much warmer or colder than today, over a year'
    : 'Colours: the average temperature at the surface over a year';
}
