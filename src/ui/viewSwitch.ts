/**
 * One-click views: orbit the body in focus, stand on Earth facing the Moon or the reverse, see
 * Earth rise over the Moon's horizon from lunar orbit (#1464), or stand on the ground and look
 * at the sky. Away from Earth and the Moon, the third looks back at Earth from the body in
 * focus: Earth from Jupiter, Earth from the Sun (#245), and Moon from Earth and Earthrise go
 * (#329).
 *
 * On a phone the five are one picker, "View: Orbit ▾" (#1619), its choices folded under it
 * (`foldAway`); a wider screen shows them side by side and leaves the picker out (switches.css).
 */

import { DWARF_NAMES } from '../globe/dwarfLook';
import { MOON_NAMES } from '../globe/moonLook';
import { atPlanetScale, type Body, type ViewState, type Viewpoint } from '../state/viewState';
import { element } from './dom';
import { foldAway } from './foldAway';
import { uiIcon, type UiIcon } from './icons';
import './switches.css';

export type ViewChoice = Viewpoint | 'sky';

export interface ViewSwitch {
  readonly root: HTMLElement;
  render(state: ViewState, moonReady: boolean): void;
}

const LABELS: readonly (readonly [ViewChoice, string, UiIcon])[] = [
  ['free', 'Orbit', 'orbit'],
  ['moon-from-earth', 'Moon from Earth', 'moonFromEarth'],
  ['earth-from-moon', 'Earth from Moon', 'earthFromMoon'],
  ['earthrise', 'Earthrise', 'earthrise'],
  ['sky', 'Sky', 'sky'],
];

/** How the body in focus is named after "Earth from". */
const FROM: Readonly<Record<Exclude<Body, 'earth' | 'moon'>, string>> = {
  sun: 'the Sun',
  mercury: 'Mercury',
  venus: 'Venus',
  mars: 'Mars',
  jupiter: 'Jupiter',
  saturn: 'Saturn',
  uranus: 'Uranus',
  neptune: 'Neptune',
  ...DWARF_NAMES,
  ...MOON_NAMES,
};

/** The "look back at Earth" choice and its words, for the body in focus. */
export function lookBack(focus: Body): readonly [ViewChoice, string] {
  return focus === 'earth' || focus === 'moon'
    ? ['earth-from-moon', 'Earth from Moon']
    : ['earth-from-here', `Earth from ${FROM[focus]}`];
}

export function createViewSwitch(onSelect: (choice: ViewChoice) => void): ViewSwitch {
  const choices = new Map<HTMLButtonElement, ViewChoice>();
  const buttons = LABELS.map(([choice, label, glyph]) => {
    // The icon and the word; on a phone the word is for screen readers and the tooltip.
    const word = element('span', { class: 'icon-label' }, label);
    const button = element(
      'button',
      { type: 'button', 'aria-pressed': 'false', title: label },
      uiIcon(glyph),
      word,
    );
    choices.set(button, choice);
    button.addEventListener('click', () => {
      onSelect(choices.get(button) ?? choice);
    });
    return [button, word] as const;
  });
  const options = element(
    'div',
    { class: 'view-options', id: 'view-options', role: 'group', 'aria-label': 'Viewpoint' },
    ...buttons.map(([button]) => button),
  );
  const current = element('span', { class: 'view-pick-name' }, 'Orbit');
  const pick = element(
    'button',
    { type: 'button', class: 'view-pick', 'aria-controls': 'view-options' },
    element('span', { class: 'view-pick-lead' }, 'View: '),
    current,
    uiIcon('caret', 16),
  );
  const root = element('div', { class: 'view-switch viewpoints' }, pick, options);
  const setOpen = foldAway(root, pick);
  const [, , [back, backWord] = []] = buttons;
  return {
    root,
    render(state, moonReady) {
      const { mode, view: viewpoint, focus } = state;
      root.hidden = state.ma !== null || atPlanetScale(state);
      if (root.hidden) {
        setOpen(false);
        return;
      }
      if (back !== undefined && backWord !== undefined) {
        const [choice, label] = lookBack(focus);
        choices.set(back, choice);
        backWord.textContent = label;
        back.title = label;
      }
      for (const [button] of buttons) {
        const option = choices.get(button);
        const pressed = mode === 'sky' ? option === 'sky' : option === viewpoint;
        button.setAttribute('aria-pressed', String(pressed));
        // From a planet or the Sun, standing on Earth to face the Moon is beside the point.
        button.hidden =
          (option === 'moon-from-earth' || option === 'earthrise') &&
          focus !== 'earth' &&
          focus !== 'moon';
        // The attached views need the Moon's position, which loads just after the page.
        button.disabled = option !== 'free' && option !== 'sky' && !moonReady;
        if (pressed) current.textContent = button.title;
      }
    },
  };
}
