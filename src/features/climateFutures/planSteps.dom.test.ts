// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { planSteps } from './planSteps';

function mounted() {
  const asks = { to: vi.fn(), leave: vi.fn(), stay: vi.fn() };
  const wholePlan = vi.fn();
  const steps = planSteps(asks, wholePlan);
  // While a step is told the year's evidence is out of the panel.
  const view = {
    root: steps.root,
    update(step: number | null) {
      steps.update(step, false);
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
    view.update(1);
    expect(view.root.hidden).toBe(false);
    expect(view.root.getAttribute('aria-label')).toBe('London’s plan, one step at a time');
    expect(text('h2')).toBe('London’s plan');
    expect(text('.plan-step-at strong')).toBe('2040');
    expect(text('.plan-step-at span')).toBe('Step 2 of 6');
    expect(text('.plan-step-what')).toContain('The barrier’s future is chosen.');
    // The colours on the estuary are named, and the plan is one city's, with its source.
    expect(text('.plan-step-key')).toBe(
      'less riskthe samemore riskthan today, from the tide.Brighter: where these walls are.',
    );
    // That last is said only at a step about walls (#2396): 2040 is, 2030 is about the barrier.
    const brighter = view.root.querySelector<HTMLElement>('.plan-step-lit');
    expect(brighter?.hidden).toBe(false);
    view.update(0);
    expect(brighter?.hidden).toBe(true);
    view.update(1);
    expect(view.root.textContent).toContain('One city’s plan, with its own dates.');
    expect(view.root.querySelector('a')?.textContent).toBe('One city’s plan');
    // Opened, Next has the focus: it is what is pressed from here.
    expect(document.activeElement).toBe(button('Next'));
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
    expect(view.root.querySelector('.plan-step-at span')?.textContent).toBe(
      'Step 6 of 6 · the years’ bar stays at 2100',
    );
    // Next was being pressed: the focus goes on to the whole plan, not nowhere.
    expect(document.activeElement).toBe(button('The whole plan'));
    button('Back').focus();
    view.update(0);
    expect(document.activeElement).toBe(button('Next'));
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
