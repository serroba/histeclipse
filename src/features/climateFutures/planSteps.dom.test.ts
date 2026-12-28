// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import file from '../../../public/data/thames-areas.json';
import type { ThamesArea, ThamesAreas } from '../../data/thamesAreas';
import { planSteps } from './planSteps';

const { areas } = file as unknown as ThamesAreas;
const named = (name: string): ThamesArea => {
  const area = areas.find((each) => each.name === name);
  if (area === undefined) throw new Error(`No area ${name}`);
  return area;
};

function mounted() {
  const asks = { to: vi.fn(), leave: vi.fn(), stay: vi.fn() };
  const wholePlan = vi.fn();
  const steps = planSteps(asks, wholePlan);
  // While a step is told the year's evidence is out of the panel.
  const view = {
    root: steps.root,
    update(step: number | null, area: ThamesArea | null = null) {
      steps.update(step, false, {
        rise: { sea: null, failed: false, paths: ['SSP2-4.5'] },
        area,
      });
    },
  };
  document.body.replaceChildren(view.root);
  const button = (name: string) => {
    const found = [...view.root.querySelectorAll('button')].find(
      (item) => item.textContent === name,
    );
    if (found === undefined) throw new Error(`No ${name} button`);
    return found;
  };
  const text = (selector: string) => view.root.querySelector(selector)?.textContent;
  return { asks, wholePlan, steps, view, button, text };
}

describe('London’s plan in the panel, one step at a time (#2395)', () => {
  it('is out of the way until the plan is followed', () => {
    const { view } = mounted();
    expect(view.root.hidden).toBe(true);
    view.update(null);
    expect(view.root.hidden).toBe(true);
  });

  it('tells one step: its year, its place among the six, and what is due', () => {
    const { view, button, text } = mounted();
    const scrolled = vi.spyOn(view.root, 'scrollIntoView');
    view.update(1);
    expect(view.root.hidden).toBe(false);
    // It takes the panel wherever that was scrolled to, and starts from its own top: once, as
    // it opens, and not at each step after.
    expect(scrolled).toHaveBeenCalledExactlyOnceWith({ block: 'start' });
    view.update(2);
    view.update(1);
    expect(scrolled).toHaveBeenCalledOnce();
    expect(view.root.getAttribute('aria-label')).toBe('London’s plan, one step at a time');
    expect(text('h2')).toBe('London’s plan');
    expect(text('.plan-step-at strong')).toBe('2040');
    expect(text('.plan-step-at span')).toBe('Step 2 of 6');
    // The step's year is on the heading's line, between the name and Leave (#2398).
    expect(view.root.querySelector('header .plan-step-at')).not.toBeNull();
    expect(text('.plan-step-what')).toContain('The barrier’s future is chosen.');
    // The colours on the estuary are named, in one short line.
    expect(text('.plan-step-key')).toBe(
      'lessthe samemoretide risk than today.Brighter: where these walls are.',
    );
    // That last is said only at a step about walls (#2396): 2040 is, 2030 is about the barrier.
    const brighter = view.root.querySelector<HTMLElement>('.plan-step-lit');
    expect(brighter?.hidden).toBe(false);
    view.update(0);
    expect(brighter?.hidden).toBe(true);
    view.update(1);
    // Under the step, the sea the plan allows for beside the path's (#2398), with its source.
    expect(view.root.querySelector('.plan-rise a:nth-of-type(2)')?.textContent).toBe('plan');
    expect(text('.plan-rise .plan-rise-status')).toBe('Loading the paths’ sea levels…');
    // Opened, Next has the focus: it is what is pressed from here.
    expect(document.activeElement).toBe(button('Next'));
  });

  it('names an area a tap asked about, with its aim, in the key’s place on a phone (#2398)', () => {
    const { view, text } = mounted();
    const line = () => view.root.querySelector<HTMLElement>('.plan-step-area');
    const key = () => view.root.querySelector<HTMLElement>('.plan-step-key');
    view.update(1);
    expect(line()?.hidden).toBe(true);
    expect(key()?.hasAttribute('data-asked')).toBe(false);
    const shown = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
    view.update(1, named('Canvey Island'));
    expect(line()?.hidden).toBe(false);
    // Where the panel is short and scrolls, the answer is brought into it.
    expect(shown).toHaveBeenCalledExactlyOnceWith({ block: 'nearest' });
    expect(text('.plan-step-asked')).toBe('Canvey Island · The same risk as today');
    expect(line()?.querySelector('i')?.style.background).toBe('#e6c34a');
    // With its source and the plan's own caution: the answer is an area's, not a home's.
    expect(text('.plan-step-edges')).toBe(
      'From the plan’s 23 areas. Edges are simplified, so don’t read a street or a home from them.',
    );
    expect(view.root.querySelector('.plan-step-edges a')?.textContent).toBe('the plan’s 23 areas');
    const apart = () => view.root.querySelector<HTMLElement>('.plan-step-apart');
    expect(apart()?.hidden).toBe(true);
    // Said as it changes, and the key gives it its line where there is one line only.
    expect(line()?.getAttribute('aria-live')).toBe('polite');
    expect(key()?.hasAttribute('data-asked')).toBe(true);
    // It stays through the steps, and another tap asks about another area.
    view.update(2, named('Canvey Island'));
    expect(text('.plan-step-asked')).toBe('Canvey Island · The same risk as today');
    expect(shown).toHaveBeenCalledOnce();
    view.update(2, named('Twickenham'));
    expect(text('.plan-step-asked')).toBe('Twickenham · Less tide risk, more river risk');
    view.update(2, named('Hadleigh Marshes'));
    expect(text('.plan-step-asked')).toBe('Hadleigh Marshes · More risk than today');
    expect(apart()?.hidden).toBe(true);
    // Two of the red areas set a part apart on their own pages: the answer does not stop short.
    view.update(2, named('North Kent Marshes'));
    expect(text('.plan-step-asked')).toBe('North Kent Marshes · More risk than today');
    expect(apart()?.hidden).toBe(false);
    expect(apart()?.textContent).toBe('Except east Gravesend: the same risk as today.');
    view.update(2, named('Shell Haven & Fobbing Marshes'));
    expect(apart()?.textContent).toBe('Except some major works, which are protected.');
    view.update(2, named('Canvey Island'));
    expect(apart()?.hidden).toBe(true);
    // A tap off the areas: the key is back.
    view.update(2);
    expect(line()?.hidden).toBe(true);
    expect(key()?.hasAttribute('data-asked')).toBe(false);
    expect(shown).toHaveBeenCalledTimes(6);
    shown.mockRestore();
  });

  it('keeps the plan’s four further questions one level down, each shut (#2398)', () => {
    const { view } = mounted();
    view.update(0);
    const rows = [...view.root.querySelectorAll<HTMLDetailsElement>('.plan-step-more details')];
    expect(rows.map((row) => row.querySelector('summary')?.textContent)).toEqual([
      'What could replace the barrier?',
      'What stays at risk?',
      'What does it cost?',
      'Is it on track?',
    ]);
    expect(rows.every((row) => !row.open)).toBe(true);
    expect(rows[2]?.textContent).toContain('£16.2 billion');
  });

  it('moves a step at a time with Back and Next, which stop at the ends', () => {
    const { asks, view, button } = mounted();
    view.update(0);
    expect(button('Back').disabled).toBe(true);
    button('Next').click();
    expect(asks.to).toHaveBeenLastCalledWith(1);
    view.update(1);
    expect(button('Back').disabled).toBe(false);
    button('Back').click();
    expect(asks.to).toHaveBeenLastCalledWith(0);
    view.update(4);
    button('Next').focus();
    button('Next').click();
    expect(asks.to).toHaveBeenLastCalledWith(5);
    // The last step is past the bar's end, and says that the bar stays.
    view.update(5);
    expect(button('Next').disabled).toBe(true);
    expect(view.root.querySelector('.plan-step-at strong')?.textContent).toBe('2120');
    expect(view.root.querySelector('.plan-step-at span')?.textContent).toBe('Step 6 of 6');
    expect(view.root.querySelector('.plan-step-what')?.textContent).toBe(
      'A barrier with locks and a second set of gates, whatever was chosen in 2040. The bar stays at 2100.',
    );
    // Next was being pressed: the focus goes on to the whole plan, not nowhere.
    expect(document.activeElement).toBe(button('The whole plan'));
    button('Back').focus();
    view.update(0);
    expect(document.activeElement).toBe(button('Next'));
    // A step the bar can go to says nothing of the bar's end.
    expect(view.root.querySelector('.plan-step-what small')).toBeNull();
  });

  it('opens the whole plan once the evidence is back, and only when it was asked for', () => {
    const { asks, wholePlan, steps, button } = mounted();
    steps.update(2, false);
    // Left, the evidence comes back as it was.
    steps.update(null, true);
    expect(wholePlan).not.toHaveBeenCalled();
    steps.update(2, false);
    button('The whole plan').click();
    expect(asks.stay).toHaveBeenCalledOnce();
    expect(wholePlan).not.toHaveBeenCalled();
    steps.update(null, true);
    expect(wholePlan).toHaveBeenCalledOnce();
    // Once: the row is the reader's to shut from there.
    steps.update(null, true);
    expect(wholePlan).toHaveBeenCalledOnce();
    // Asked for, but the year turned out to have no path: the wish does not wait for another.
    steps.update(2, false);
    button('The whole plan').click();
    steps.update(null, false);
    steps.update(null, true);
    expect(wholePlan).toHaveBeenCalledOnce();
  });

  it('opens on the last step with the focus on the whole plan, and leaves', () => {
    const { asks, view, button } = mounted();
    view.update(5);
    expect(document.activeElement).toBe(button('The whole plan'));
    const leave = button('Leave');
    expect(leave.getAttribute('aria-label')).toBe('Leave London’s plan');
    leave.click();
    expect(asks.leave).toHaveBeenCalledOnce();
    // Left by its own button, which goes with it: the focus goes on to the panel around it.
    const panel = document.createElement('section');
    document.body.append(panel);
    panel.append(view.root);
    leave.focus();
    view.update(null);
    expect(view.root.hidden).toBe(true);
    expect(document.activeElement).toBe(panel);
    // Left from elsewhere, by the browser's Back, the focus stays where it is.
    view.update(2);
    document.body.focus();
    view.update(null);
    expect(document.activeElement).not.toBe(panel);
    // A step the plan does not have is not shown.
    view.update(9);
    expect(view.root.hidden).toBe(true);
  });
});
