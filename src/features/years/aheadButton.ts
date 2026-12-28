/**
 * The years' bar's way into the years ahead (#2286), above the slider. Up to today it names the
 * year it goes on to. Past today it asks what the year could bring, and opens Climate futures:
 * moving the bar alone never covers the globe.
 */

import { FIRST_AHEAD, futuresOpened, inYearsAhead } from '../../state/yearsAhead';
import { presetWindow } from '../../state/timeAxis';
import type { ViewState } from '../../state/viewState';
import { LAST_YEAR } from '../../time/present';
import { element } from '../../ui/dom';
import { aheadOffer } from '../climateFutures';
import './aheadButton.css';

/** Past today, to ask what the year could bring; up to today, to go on; or nothing. */
type AheadOffer = 'ask' | 'go' | null;

/**
 * The button, and what draws it. `step` changes the view as a step of its own in history; `first`
 * is the first year the bar shows. Only the industrial era's bar has it: the Holocene's ends today.
 */
export function aheadButton(step: (change: (state: ViewState) => ViewState) => void): {
  readonly root: HTMLButtonElement;
  show(state: ViewState, first: number): void;
} {
  const words = element('span');
  const root = element(
    'button',
    { type: 'button', class: 'ahead-way', hidden: '' },
    words,
    element('span', { 'aria-hidden': 'true' }, ' ›'),
  );
  let offered: AheadOffer = null;
  const focusYear = () =>
    root.parentElement?.querySelector<HTMLInputElement>('.history-slider')?.focus();
  root.addEventListener('click', () => {
    if (offered !== null) step(offered === 'go' ? inYearsAhead : futuresOpened);
  });
  return {
    root,
    show(state, first) {
      const industrial = first >= presetWindow('industrial', LAST_YEAR).first;
      const wasAsking = offered === 'ask';
      offered = industrial ? aheadOffer(state) : null;
      // Keep keyboard users on the same year when the question gives way to the evidence.
      if (wasAsking && offered === null && document.activeElement === root) focusYear();
      const returning =
        root.hasAttribute('hidden') &&
        offered === 'ask' &&
        document.activeElement?.matches('.climate-close') === true;
      root.hidden = offered === null;
      root.dataset['offer'] = offered ?? 'none';
      if (offered === null) return;
      words.textContent =
        offered === 'go'
          ? `Go to ${String(FIRST_AHEAD)}`
          : `What could ${String(state.time.date.year)} bring here?`;
      if (returning) {
        root.focus();
        // On short phones the question waits until playback pauses.
        if (document.activeElement !== root) focusYear();
      }
    },
  };
}
