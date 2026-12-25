/**
 * What the curve of carbon-14 in the air leads to, on its strip: where in the sky it is made
 * (#2245), a button that stays down while that is shown, and "How was this dated?" (#270).
 */

import { element } from '../../ui/dom';

export interface RadiocarbonAsks {
  readonly root: HTMLElement;
  /** Whether where carbon-14 is made glows over Earth, as its button says. */
  readonly setMade: (on: boolean) => void;
}

export function radiocarbonAsks(onMade: () => void, onDate: () => void): RadiocarbonAsks {
  const ask = (words: string, run: () => void): HTMLButtonElement => {
    const button = element('button', { type: 'button', class: 'radiocarbon-date' }, words);
    button.addEventListener('click', run);
    return button;
  };
  const made = ask('Where is it made?', onMade);
  made.title = 'Where cosmic rays make carbon-14, high in the air';
  const setMade = (on: boolean): void => {
    made.setAttribute('aria-pressed', String(on));
  };
  setMade(false);
  return {
    root: element('span', { class: 'radiocarbon-asks' }, made, ask('How was this dated?', onDate)),
    setMade,
  };
}
