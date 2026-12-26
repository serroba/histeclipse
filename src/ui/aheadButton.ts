/**
 * The years' bar's way into the years ahead (#2286), above the slider. Up to today it names the
 * year it goes on to. Past today it asks what the year could bring, and opens Climate futures:
 * moving the bar alone never covers the globe.
 */

import { FIRST_AHEAD } from '../state/yearsAhead';
import { element } from './dom';
import './aheadButton.css';

/** Past today, to ask what the year could bring; up to today, to go on; or nothing. */
type AheadOffer = 'ask' | 'go' | null;

export interface AheadButton {
  readonly root: HTMLButtonElement;
  render(offer: AheadOffer, year: number): void;
}

export function createAheadButton(handlers: {
  readonly go: () => void;
  readonly ask: () => void;
}): AheadButton {
  const words = element('span');
  const root = element(
    'button',
    { type: 'button', class: 'ahead-way', hidden: '' },
    words,
    element('span', { 'aria-hidden': 'true' }, ' ›'),
  );
  let offered: AheadOffer = null;
  root.addEventListener('click', () => {
    if (offered !== null) handlers[offered]();
  });
  return {
    root,
    render(offer, year) {
      offered = offer;
      root.hidden = offer === null;
      root.dataset['offer'] = offer ?? 'none';
      if (offer !== null) {
        words.textContent =
          offer === 'go'
            ? `Go to ${String(FIRST_AHEAD)}`
            : `What could ${String(year)} bring here?`;
      }
    },
  };
}
