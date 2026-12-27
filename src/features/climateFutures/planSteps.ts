/**
 * London's plan, one step at a time (#2395): the panel while the plan is followed on the
 * estuary. One step is told, with its year and its place among the six; Back and Next move the
 * bar's year. The whole plan is a tap away, and Leave goes back to where Play was pressed.
 * Under every step, the sea the plan allows for beside the path's (#2398, `planRise.ts`).
 * Short, so that on a phone the estuary keeps most of the screen.
 */

import { LAST_YEAR } from '../../time/present';
import { element } from '../../ui/dom';
import { aims } from './mapKey';
import type { PlanAsks } from './planPlay';
import { planRise, type RiseView } from './planRise';
import { STEPS } from './thamesModel';
import './planSteps.css';

function button(label: string, run: () => void, name = 'climate-pick'): HTMLButtonElement {
  const control = element('button', { type: 'button', class: name }, label);
  control.addEventListener('click', run);
  return control;
}

/** Disable a control, handing its focus on first: a disabled one would drop it. */
function handOn(from: HTMLButtonElement, to: HTMLButtonElement): void {
  if (document.activeElement === from) to.focus();
  from.disabled = true;
}

/**
 * Under the step: what the colours on the estuary are, in one line. Where a step is about walls,
 * the areas they are in are the brighter ones (#2396): `walls` says whether it is.
 */
function notes(): { readonly root: HTMLElement; walls(about: boolean): void } {
  const brighter = element('span', { class: 'plan-step-lit' }, 'Brighter: where these walls are.');
  return {
    // On a phone the bar's key waits while the sheet is open (#2392): the colours are named here.
    root: element(
      'p',
      { class: 'plan-step-key climate-fine' },
      aims(true),
      element('span', {}, 'tide risk than today.'),
      brighter,
    ),
    walls(about) {
      brighter.hidden = !about;
    },
  };
}

/** Put the focus on the panel the steps are in. */
function toPanel(steps: HTMLElement): void {
  const panel = steps.parentElement;
  if (panel === null) return;
  panel.tabIndex = -1;
  panel.focus({ preventScroll: true });
}

export function planSteps(
  asks: Pick<PlanAsks, 'to' | 'leave' | 'stay'>,
  /** Open the whole plan, among the year's evidence. */
  wholePlan: () => void,
): {
  readonly root: HTMLElement;
  /**
   * The step followed, from 0, or null while the plan is not; whether the year's evidence is in
   * the panel, where the whole plan that was asked for from a step is then opened; and the sea
   * the paths picked bring, told beside the plan's while a step is followed.
   */
  update(step: number | null, evidence: boolean, rise?: RiseView): void;
} {
  let at = 0;
  // The whole plan was asked for: it opens once the evidence is back in the panel.
  let whole = false;
  const year = element('strong');
  const place = element('span');
  // "Step" goes where the heading's line is short of room (planSteps.css): "2 of 6" is left.
  const count = element('span', {}, element('span', { class: 'plan-step-word' }, 'Step '), place);
  // Said as they change, to a reader who cannot see them change.
  const when = element('p', { class: 'plan-step-at', 'aria-live': 'polite' }, year, count);
  const what = element('p', { class: 'plan-step-what', 'aria-live': 'polite' });
  // The last step is past the bar's end: said after it, since the bar cannot go to its year.
  const past = element('small', {}, ` The bar stays at ${String(LAST_YEAR)}.`);
  const rise = planRise();
  const back = button('Back', () => {
    asks.to(at - 1);
  });
  const next = button('Next', () => {
    asks.to(at + 1);
  });
  next.classList.add('plan-step-next');
  const all = button('The whole plan', () => {
    whole = true;
    asks.stay();
  });
  const leave = button('Leave', asks.leave, 'climate-close');
  leave.setAttribute('aria-label', 'Leave London’s plan');
  /** Back and Next stop at the plan's ends; whether the step is the last. */
  const ends = (step: number): boolean => {
    const [first, last] = [step === 0, step === STEPS.length - 1];
    // Each is brought back before the other hands its focus to it.
    if (!first) back.disabled = false;
    if (!last) next.disabled = false;
    if (first) handOn(back, next);
    if (last) handOn(next, all);
    return last;
  };
  const key = notes();
  const root = element(
    'section',
    { class: 'plan-steps', 'aria-label': 'London’s plan, one step at a time', hidden: '' },
    // The step's year is on the heading's line: a line less, for the bars under the step.
    element('header', {}, element('h2', {}, 'London’s plan'), when, leave),
    what,
    element(
      'div',
      { class: 'plan-step-moves', role: 'group', 'aria-label': 'Steps of the plan' },
      back,
      next,
      all,
    ),
    rise.root,
    key.root,
  );
  return {
    root,
    update(step, evidence, sea) {
      if (evidence && whole) wholePlan();
      if (step === null) whole = false;
      const shown = step === null ? undefined : STEPS[step];
      const opening = root.hasAttribute('hidden');
      // Left by one of its own buttons, the focus goes on to the panel, not nowhere.
      const held = shown === undefined && root.contains(document.activeElement);
      root.hidden = shown === undefined;
      if (held) toPanel(root);
      if (step === null || shown === undefined) return;
      at = step;
      year.textContent = String(shown.year);
      place.textContent = `${String(step + 1)} of ${String(STEPS.length)}`;
      what.replaceChildren(shown.what, ...(shown.year > LAST_YEAR ? [past] : []));
      if (sea !== undefined) rise.update(sea);
      key.walls(shown.walls !== undefined);
      const last = ends(step);
      // What was tapped to play is gone with the evidence: Next is what is pressed from here.
      if (opening) (last ? all : next).focus({ preventScroll: true });
    },
  };
}
