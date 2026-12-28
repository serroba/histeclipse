/**
 * London's plan, one step at a time (#2395): the panel while the plan is followed on the
 * estuary. One step is told, with its year and its place among the six; Back and Next move the
 * bar's year. The whole plan is a tap away, and Leave goes back to where Play was pressed.
 * Under every step, the sea the plan allows for beside the path's (#2398, `planRise.ts`).
 * Short, so that on a phone the estuary keeps most of the screen.
 */

import { LAST_YEAR } from '../../time/present';
import { element } from '../../ui/dom';
import type { ThamesArea } from '../../data/thamesAreas';
import { aims } from './mapKey';
import { areaLine } from './planArea';
import type { PlanAsks } from './planPlay';
import { planRise, type RiseView } from './planRise';
import { planQuestions } from './planQuestions';
import { STEPS } from './thamesModel';
import './planSteps.css';

/** What is told beside a step: the sea the paths picked bring, and the area a tap asked about. */
export interface StepBeside {
  readonly rise: RiseView;
  readonly area: ThamesArea | null;
}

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
function notes(): {
  readonly root: HTMLElement;
  walls(about: boolean): void;
  /** An area is asked about: in a phone's sheet its answer takes the key's line. */
  asked(area: boolean): void;
} {
  const brighter = element('span', { class: 'plan-step-lit' }, 'Brighter: where these walls are.');
  // On a phone the bar's key waits while the sheet is open (#2392): the colours are named here.
  const root = element(
    'p',
    { class: 'plan-step-key climate-fine' },
    aims(true),
    element('span', {}, 'tide risk than today.'),
    brighter,
  );
  return {
    root,
    walls(about) {
      brighter.hidden = !about;
    },
    asked(area) {
      root.toggleAttribute('data-asked', area);
    },
  };
}

/**
 * Under the step and its moves: the sea's rise, the colours' key, an area a tap asked about, and,
 * one level down, what else is asked of the plan. Beside the globe those follow the step; on a
 * phone they wait until the sheet is opened whole (planSteps.css).
 */
function under(): {
  readonly nodes: readonly HTMLElement[];
  walls(about: boolean): void;
  update(beside: StepBeside): void;
} {
  const rise = planRise();
  const key = notes();
  const asked = areaLine();
  const more = element('div', { class: 'plan-step-more' }, ...planQuestions());
  return {
    nodes: [rise.root, key.root, asked.root, more],
    walls(about) {
      key.walls(about);
    },
    update({ rise: sea, area }) {
      rise.update(sea);
      asked.update(area);
      key.asked(area !== null);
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
   * the panel, where the whole plan that was asked for from a step is then opened; and what is
   * told beside a step while one is followed.
   */
  update(step: number | null, evidence: boolean, beside?: StepBeside): void;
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
  const below = under();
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
    ...below.nodes,
  );
  return {
    root,
    update(step, evidence, beside) {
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
      if (beside !== undefined) below.update(beside);
      below.walls(shown.walls !== undefined);
      const last = ends(step);
      if (!opening) return;
      // It takes the panel wherever that was scrolled to, and starts from its own top.
      root.scrollIntoView({ block: 'start' });
      // What was tapped to play is gone with the evidence: Next is what is pressed from here.
      (last ? all : next).focus({ preventScroll: true });
    },
  };
}
