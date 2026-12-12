// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { createFigureSwitch } from './figureSwitch';

describe('the sky’s Constellations switch', () => {
  it('Given the sky, When a choice is clicked, Then it asks for those figures', () => {
    const onSelect = vi.fn();
    const figures = createFigureSwitch(onSelect);
    for (const button of figures.root.querySelectorAll('button')) button.click();
    expect(onSelect.mock.calls).toEqual([['famous'], ['all'], ['none']]);
  });

  it('Given the figures shown, Then only that choice is pressed', () => {
    const figures = createFigureSwitch(vi.fn());
    figures.render('all', true);
    const pressed = [...figures.root.querySelectorAll('button')].map((button) =>
      button.getAttribute('aria-pressed'),
    );
    expect(pressed).toEqual(['false', 'true', 'false']);
    expect(figures.root.hidden).toBe(false);
  });

  it('Given another culture’s sky, Then "All 88" is just "All", and back again', () => {
    const figures = createFigureSwitch(vi.fn());
    const all = figures.root.querySelectorAll('button')[1];
    figures.render('famous', true, false);
    expect(all?.textContent).toBe('All');
    figures.render('famous', true);
    expect(all?.textContent).toBe('All 88');
  });

  it('Given a view other than the sky, Then the switch is hidden', () => {
    const figures = createFigureSwitch(vi.fn());
    figures.render('famous', false);
    expect(figures.root.hidden).toBe(true);
  });
});
