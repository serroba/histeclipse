// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { railColumn, railIcons } from './zoomRailIcons';

describe('the layers’ icons on the zoom rail', () => {
  it('Given the rail, Then each icon is named, unpressed and hidden, and calls its own handler', () => {
    const handlers = {
      onOrbits: vi.fn(),
      onSpacecraft: vi.fn(),
      onAsteroids: vi.fn(),
      onWhyHere: vi.fn(),
    };
    const icons = railIcons(handlers);
    expect(Object.values(icons).map((icon) => icon.getAttribute('aria-label'))).toEqual([
      'Orbits',
      'Spacecraft',
      'Asteroids and dwarf planets',
      'Why here?',
    ]);
    for (const icon of Object.values(icons)) {
      expect(icon.hidden).toBe(true);
      expect(icon.getAttribute('aria-pressed')).toBe('false');
      expect(icon.querySelector('svg')).not.toBeNull();
    }
    expect(icons.whyHere.className).toBe('zoom-step zoom-why-here');
    icons.orbits.click();
    icons.spacecraft.click();
    icons.asteroids.click();
    icons.whyHere.click();
    for (const handler of Object.values(handlers)) expect(handler).toHaveBeenCalledOnce();
  });

  it('Given the icons and the layers, Then one column holds them in order, marked while the layers are offered (#1453)', () => {
    const icons = railIcons({
      onOrbits: vi.fn(),
      onSpacecraft: vi.fn(),
      onAsteroids: vi.fn(),
      onWhyHere: vi.fn(),
    });
    const layers = document.createElement('div');
    const column = railColumn(icons, layers);
    expect(column.root.className).toBe('rail-icons');
    expect([...column.root.querySelectorAll('.rail-icon-stack > *')]).toEqual([
      ...Object.values(icons),
      layers,
    ]);
    expect(column.root.hasAttribute('data-layered')).toBe(false);
    column.setLayered(true);
    expect(column.root.hasAttribute('data-layered')).toBe(true);
    column.setLayered(false);
    expect(column.root.hasAttribute('data-layered')).toBe(false);
    expect(railColumn(icons, null).root.querySelectorAll('button')).toHaveLength(4);
  });
});
