/**
 * The nearby galaxies' panel: a list to find one by and the selected one's card, with
 * its grade chips while the camera turns round it (#2037).
 */

import type { Frame } from '../../closeUp/volume';
import { element } from '../../ui/dom';
import { neighbourBody } from './bodyModels';
import { gradeChips } from './gradeChips';
import { neighbourClose } from './closeTargets';
import { neighbourCard } from './neighbourCard';
import { NEIGHBOURS, type Neighbour } from './neighbours';

type Select = (key: string | null) => void;

/** Turns the camera to see a disc in `frame` from Earth, from above, or from its edge. */
type Turn = (view: 'earth' | 'face' | 'edge', frame: Frame, item: Neighbour) => void;

/** The galaxies whose discs are drawn in 3D with their arms or rings to look down on. */
const TURNED: Readonly<Record<string, string>> = { m31: 'Andromeda views', m51: 'Whirlpool views' };

function angles(turn: Turn) {
  let current: Frame | undefined;
  let galaxy: Neighbour | undefined;
  const row = element('div', { class: 'sky-actions disc-angles', hidden: '', role: 'group' });
  for (const [name, label] of [
    ['earth', 'From Earth'],
    ['face', 'Face-on'],
    ['edge', 'Edge-on'],
  ] as const) {
    const button = element('button', { type: 'button' }, label);
    button.onclick = () => {
      if (current && galaxy) turn(name, current, galaxy);
    };
    row.append(button);
  }
  return {
    /** The buttons, for `item`'s card: none, but for a disc to turn. */
    rowFor(item: Neighbour): HTMLElement[] {
      const label = TURNED[item.id];
      if (label === undefined) return [];
      galaxy = item;
      row.setAttribute('aria-label', label);
      return [row];
    },
    show(frame: Frame | undefined) {
      if (current === frame) return;
      current = frame;
      row.hidden = !frame;
    },
  };
}

/** Fills `root`; gives what shows the selection `key`, `closeUp` while the camera turns round it.
 * `more`: what else a galaxy's card shows; `inward`: the way on in from its close-up, if any. */
export function nearbyControls(
  root: HTMLElement,
  select: Select,
  focus: (item: Neighbour) => void,
  turn: Turn,
  more: (item: Neighbour) => readonly HTMLElement[] = () => [],
  inward: (item: Neighbour) => HTMLElement | null = () => null,
): (key: string | null, closeUp?: boolean, frame?: Frame) => void {
  const views = angles(turn);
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
  let further: HTMLElement | null = null;
  /** The card for a selection: its grade chips, for its close-up, if it has one (#2037). */
  function open(key: string | null): HTMLElement | null {
    const item = NEIGHBOURS.find((g) => 'galaxy-' + g.id === key);
    choices.value = item?.id ?? '';
    title.textContent = item?.name ?? 'Nearby galaxies';
    controls.open = !!item;
    hint.hidden = !!item;
    if (!item) {
      further = null;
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
    further = chips === null ? null : inward(item);
    detail.replaceChildren(
      ...(further === null ? [] : [further]),
      ...views.rowFor(item),
      ...(chips === null ? [] : [chips]),
      element('div', { class: 'sky-actions' }, centre, close),
      neighbourCard(item, ...more(item)),
    );
    controls.append(choices);
    if (root.parentElement) root.parentElement.scrollTop = 0;
    return chips;
  }
  let previous: string | null = null;
  let chips: HTMLElement | null = null;
  return (key: string | null, closeUp = false, frame?: Frame) => {
    views.show(closeUp ? frame : undefined);
    controls.hidden = false;
    if (key !== previous) {
      previous = key;
      chips = open(key);
    }
    if (chips?.hidden === closeUp) chips.hidden = !closeUp;
    if (further?.hidden === closeUp) further.hidden = !closeUp;
  };
}
