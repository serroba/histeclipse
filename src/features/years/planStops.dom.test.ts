// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { defaultViewState } from '../../state/viewState';
import { createPlanStops, NEAREST, stopsShown, written } from './planStops';

const base = defaultViewState(new Date('2026-06-01T12:00:00Z'));
const AHEAD = { first: 2026, last: 2100 };

describe('London’s plan on the years’ track (#2397)', () => {
  it('shows the stops while the plan is followed over the years, and not otherwise', () => {
    expect(stopsShown({ ...base, planStep: null }, AHEAD)).toBeNull();
    expect(stopsShown({ ...base, planStep: 2, ma: 66 }, AHEAD)).toBeNull();
    expect(stopsShown({ ...base, planStep: 2, mode: 'sky' }, AHEAD)).toBeNull();
    expect(stopsShown({ ...base, planStep: 2 }, AHEAD)).toEqual({ step: 2, ...AHEAD });
  });

  it('writes each year whole where there is room, and the step’s own always', () => {
    // The plan's nearest stops are ten years apart, the bar's end counted.
    expect(NEAREST).toBe(10);
    expect(written(80, 1)).toEqual(['whole', 'whole', 'whole', 'whole', 'whole', 'whole']);
    // A phone's track: the others by their last two figures, the end by its arrow alone.
    expect(written(29, 1)).toEqual(['short', 'whole', 'short', 'short', 'short', 'none']);
    // At the end the year past it is whole, in the room of the stop before it.
    expect(written(29, 5)).toEqual(['short', 'short', 'short', 'short', 'none', 'whole']);
    // The narrowest tracks keep the dots, and the step's own year.
    expect(written(19, 3)).toEqual(['none', 'none', 'none', 'whole', 'none', 'none']);
  });

  it('puts each stop at its year, marks the step’s own, and takes the bar to a stop’s year on a tap', () => {
    const onYear = vi.fn();
    const stops = createPlanStops(onYear, () => 0);
    const track = document.createElement('div');
    track.className = 'history-track';
    track.append(stops.root);
    expect(stops.root.hidden).toBe(true);
    stops.render({ step: 1, ...AHEAD });
    expect(stops.root.hidden).toBe(false);
    // The track is told, so the ages' bands rest while the stops show.
    expect(track.hasAttribute('data-plan')).toBe(true);
    const buttons = [...stops.root.querySelectorAll<HTMLButtonElement>('button')];
    expect(buttons.map((button) => button.textContent)).toEqual([
      '2030',
      '2040',
      '2050',
      '2070',
      '2090',
      '2120›',
    ]);
    // Each at its share of the years shown; the one past the bar's end at the end, by its class.
    expect(
      buttons.slice(0, 5).map((button) => Math.round(Number.parseFloat(button.style.left))),
    ).toEqual([5, 19, 32, 59, 86]);
    expect(buttons[5]?.className).toBe('plan-stop is-end');
    expect(buttons[5]?.style.left).toBe('');
    expect(buttons.map((button) => button.getAttribute('aria-current'))).toEqual([
      null,
      'step',
      null,
      null,
      null,
      null,
    ]);
    expect(buttons[2]?.getAttribute('aria-label')).toBe('2050: step 3 of 6');
    expect(buttons[5]?.getAttribute('aria-label')).toBe('2120: step 6 of 6, after the bar’s end');
    // The plan follows the bar's year to its step; the end's is the bar's last year.
    buttons[2]?.click();
    buttons[5]?.click();
    expect(onYear.mock.calls).toEqual([[2050], [2100]]);
    // Not laid out, every year is written whole.
    expect(stops.root.querySelectorAll('.is-short, .is-bare')).toHaveLength(0);
    stops.render(null);
    expect(stops.root.hidden).toBe(true);
    expect(track.hasAttribute('data-plan')).toBe(false);
  });

  it('leaves out the stops the years shown do not reach, and the end’s where the track stops short', () => {
    const stops = createPlanStops(vi.fn(), () => 0);
    stops.render({ step: 0, first: 2035, last: 2080 });
    const hidden = [...stops.root.querySelectorAll<HTMLButtonElement>('button')].map(
      (button) => button.hidden,
    );
    expect(hidden).toEqual([true, false, false, false, true, true]);
  });

  it('writes the years short on a narrow track, and whole again when it widens', () => {
    let wide = 214;
    const stops = createPlanStops(vi.fn(), () => wide);
    stops.render({ step: 0, ...AHEAD });
    const kinds = (): string[] =>
      [...stops.root.querySelectorAll('button')].map((button) =>
        button.classList.contains('is-short')
          ? 'short'
          : button.classList.contains('is-bare')
            ? 'none'
            : 'whole',
      );
    // 214 px over 74 years: 29 px between stops ten years apart.
    expect(kinds()).toEqual(['whole', 'short', 'short', 'short', 'short', 'none']);
    wide = 600;
    stops.render({ step: 0, ...AHEAD });
    expect(kinds()).toEqual(['whole', 'whole', 'whole', 'whole', 'whole', 'whole']);
  });
});
