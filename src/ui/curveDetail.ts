import { element } from './dom';
import { isAhead, LAST_YEAR } from '../time/present';
import { astronomicalYear, formatYear } from '../time/year';
import type { YearsWindow } from '../state/yearsWindow';
import type { StripPaths } from './stripPaths';

/** Show only readings at the cursor. A line may stop before the selected year. */
export function projectedValue(
  paths: StripPaths | null,
  year: number,
  format: (value: number) => string,
): string {
  if (!isAhead(year)) return '';
  const values = paths?.lines
    .filter((line) => line.role !== 'other')
    .reverse()
    .flatMap((line) => {
      const row = line.points.find(([at]) => at === year);
      return row ? [format(row[1])] : [];
    });
  return values && values.length > 0 ? values.join(' / ') : 'No projection';
}

/** The disclosure is separate from the plot so a tap on a reading still sets the year. */
export function curveDetail(root: HTMLElement, name: string): HTMLSpanElement {
  const value = element('span', { class: 'curve-value' });
  const toggle = element(
    'button',
    { type: 'button', class: 'curve-detail', 'aria-expanded': 'false' },
    element('span', { class: 'curve-name' }, name),
    value,
    element('span', { class: 'panel-fold-chevron', 'aria-hidden': 'true' }),
  );
  root.prepend(toggle);
  function close() {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus({ preventScroll: true });
  }
  toggle.addEventListener('click', () => {
    if (toggle.getAttribute('aria-expanded') === 'true') {
      close();
      return;
    }
    const stack = root.parentElement;
    stack
      ?.querySelector('.curve-detail[aria-expanded="true"]')
      ?.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-expanded', 'true');
    if (stack) stack.scrollTop = 0;
  });
  root.addEventListener('keydown', (event) => {
    if (
      event.key === 'Escape' &&
      toggle.getAttribute('aria-expanded') === 'true' &&
      toggle.checkVisibility()
    ) {
      event.stopPropagation();
      close();
    }
  });
  return value;
}

/** A reversible shortcut for records compressed against the end of the Holocene.
 * A manual zoom or pan replaces the shortcut. Never move the date to fit the range. */
export function curveRange(set: (years: YearsWindow | null) => void): {
  button: HTMLButtonElement;
  show: (shown: YearsWindow, year: number) => void;
} {
  const modern = { first: 1750, last: LAST_YEAR };
  const button = element('button', { class: 'curve-range', type: 'button', hidden: '' });
  let previous: YearsWindow | null = null;
  let current = modern;
  const atModern = () => current.first === modern.first && current.last === modern.last;
  button.addEventListener('click', () => {
    if (!previous && atModern()) {
      set(null);
      return;
    }
    const to = previous ?? modern;
    previous = previous ? null : current;
    set(to);
  });
  return {
    button,
    show(shown: YearsWindow, year: number) {
      current = shown;
      if (!atModern()) previous = null;
      if (!previous && atModern()) {
        button.hidden = false;
        button.removeAttribute('aria-label');
        button.textContent = 'Show Holocene';
        return;
      }
      const target = previous ?? modern;
      button.hidden =
        year < target.first ||
        year > target.last ||
        (!previous && shown.first >= modern.first && shown.last === modern.last);
      const first =
        target.first < 1 ? formatYear(astronomicalYear(target.first)) : String(target.first);
      button.setAttribute(
        'aria-label',
        previous
          ? 'Return to ' + first + ' through ' + String(target.last)
          : 'Show 1750 through ' + String(LAST_YEAR),
      );
      button.textContent = previous
        ? `↶ ${first}–${String(target.last)}`
        : `Show 1750–${String(LAST_YEAR)}`;
    },
  };
}
