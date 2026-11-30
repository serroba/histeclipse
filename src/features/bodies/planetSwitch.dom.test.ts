// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { PLANET_VIEWS } from '../../globe/planetLook';
import type { PlanetLight } from '../../state/viewState';
import { createPlanetSwitch } from './planetSwitch';

/** Each button's view and whether it is pressed. */
function pressed(root: HTMLElement): Record<string, boolean> {
  return Object.fromEntries(
    [...root.querySelectorAll('button')].map((button) => [
      button.dataset['view'] ?? '',
      button.getAttribute('aria-pressed') === 'true',
    ]),
  );
}

describe('the Light switch (#239)', () => {
  const venus = PLANET_VIEWS.venus;
  const [first, second] = venus;

  it('Given no views, or only one, Then it is hidden', () => {
    const lights = createPlanetSwitch(vi.fn());
    lights.render(null, '');
    expect(lights.root.hidden).toBe(true);
    lights.render(venus.slice(0, 1), first?.key ?? '');
    expect(lights.root.hidden).toBe(true);
  });

  it('Given a planet with more than one view, Then each is a button under Light, the one picked pressed', () => {
    const lights = createPlanetSwitch(vi.fn());
    lights.render(venus, second?.key ?? '');
    expect(lights.root.hidden).toBe(false);
    expect(lights.root.querySelector('.switch-label')?.textContent).toBe('Light');
    expect(pressed(lights.root)).toEqual(
      Object.fromEntries(venus.map((view) => [view.key, view.key === second?.key])),
    );
    expect(lights.root.querySelector('button')?.textContent).toBe(
      `${first?.label ?? ''}${first?.detail ?? ''}`,
    );
  });

  it('Given a view picked that is not among them, Then the first, how it looks, is pressed', () => {
    const lights = createPlanetSwitch(vi.fn());
    lights.render(venus, 'none of these');
    expect(pressed(lights.root)[first?.key ?? '']).toBe(true);
  });

  it('Given the same views again, Then the buttons are kept, only which is pressed changes', () => {
    const lights = createPlanetSwitch(vi.fn());
    lights.render(venus, first?.key ?? '');
    const button = lights.root.querySelector('button');
    lights.render(venus, second?.key ?? '');
    expect(lights.root.querySelector('button')).toBe(button);
    expect(pressed(lights.root)[second?.key ?? '']).toBe(true);
    lights.render(PLANET_VIEWS.mercury, '');
    expect(lights.root.querySelector('button')).not.toBe(button);
  });

  it('Given a click, Then the first asks for how it looks, and another for its own light', () => {
    const onSelect = vi.fn<(light: PlanetLight) => void>();
    const lights = createPlanetSwitch(onSelect);
    lights.render(venus, first?.key ?? '');
    const buttons = [...lights.root.querySelectorAll('button')];
    buttons[0]?.click();
    buttons[1]?.click();
    expect(onSelect.mock.calls).toEqual([['look'], [second?.key]]);
  });
});
