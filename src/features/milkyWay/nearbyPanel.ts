/**
 * The nearby galaxies' panel: a list to find one by and the selected one's card, with
 * its grade chips while the camera turns round it (#2037).
 */

import { element } from '../../ui/dom';
import { neighbourBody } from './bodyModels';
import { gradeChips } from './gradeChips';
import { neighbourClose } from './closeTargets';
import { neighbourCard } from './neighbourCard';
import { NEIGHBOURS, type Neighbour } from './neighbours';

type Select = (key: string | null) => void;

/** Fills `root`; gives what shows the selection `key`, `closeUp` while the camera turns round it. */
export function nearbyControls(
  root: HTMLElement,
  select: Select,
  focus: (item: Neighbour) => void,
): (key: string | null, closeUp?: boolean) => void {
  const title = element('summary', {}, 'Nearby galaxies');
  const choices = element(
    'select',
    { 'aria-label': 'Find a nearby galaxy' },
    element('option', { value: '' }, 'Find a galaxy…'),
    ...NEIGHBOURS.map((g) => element('option', { value: g.id }, g.name)),
  );
  const detail = element('div');
  const hint = element(
    'p',
    {},
    'Selected galaxies only. The ovals show approximate shapes and stay visible at small scales. Mly means million light-years.',
  );
  const controls = element('details', { class: 'sky-nearby' }, title, choices, detail, hint);
  root.append(controls);
  const close = element('button', { type: 'button' }, 'Clear selection');
  close.onclick = () => {
    select(null);
  };
  choices.onchange = () => {
    const item = NEIGHBOURS.find((g) => g.id === choices.value);
    select(item ? 'galaxy-' + item.id : null);
    if (item) focus(item);
  };
  /** The card for a selection: its grade chips, for its close-up, if it has one (#2037). */
  function open(key: string | null): HTMLElement | null {
    const item = NEIGHBOURS.find((g) => 'galaxy-' + g.id === key);
    choices.value = item?.id ?? '';
    title.textContent = item?.name ?? 'Nearby galaxies';
    controls.open = !!item;
    hint.hidden = !!item;
    if (!item) {
      controls.insertBefore(choices, detail);
      detail.replaceChildren();
      return null;
    }
    const centre = element('button', { type: 'button' }, 'Zoom to galaxy');
    centre.onclick = () => {
      focus(item);
    };
    const chips = neighbourClose(item) === null ? null : gradeChips(neighbourBody(item));
    // First: in its close-up, what is on screen and how it is known matters before the way to it.
    detail.replaceChildren(
      ...(chips === null ? [] : [chips]),
      element('div', { class: 'sky-actions' }, centre, close),
      neighbourCard(item),
    );
    controls.append(choices);
    if (root.parentElement) root.parentElement.scrollTop = 0;
    return chips;
  }
  let previous: string | null = null;
  let chips: HTMLElement | null = null;
  return (key: string | null, closeUp = false) => {
    controls.hidden = false;
    if (key !== previous) {
      previous = key;
      chips = open(key);
    }
    if (chips !== null && chips.hidden === closeUp) chips.hidden = !closeUp;
  };
}
