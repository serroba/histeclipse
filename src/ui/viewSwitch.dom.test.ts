// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { LAYERS } from '../layers/layers';
import type { SourceKind } from '../sources/registry';
import { defaultViewState } from '../state/viewState';
import { PRESETS } from '../state/timeAxis';
import { bookIcon, KIND_NAMES, kindIcon, layerIcon, spanIcon, uiIcon } from './icons';
import { createViewSwitch, lookBack } from './viewSwitch';

const base = defaultViewState(new Date(2024, 0, 1));

/** The switch's buttons by their words, with whether each is pressed, hidden and disabled. */
function buttons(root: HTMLElement): Record<string, [boolean, boolean, boolean]> {
  return Object.fromEntries(
    [...root.querySelectorAll<HTMLButtonElement>('.view-options button')].map((button) => [
      button.title,
      [button.getAttribute('aria-pressed') === 'true', button.hidden === true, button.disabled],
    ]),
  );
}

describe('the viewpoints', () => {
  it('Given Earth in focus, Then all five are offered, each with its icon and word, Earthrise among them (#1464)', () => {
    const view = createViewSwitch(vi.fn());
    view.render({ ...base, mode: 'globe', view: 'earthrise', focus: 'earth' }, true);
    expect(view.root.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Viewpoint');
    expect(buttons(view.root)).toEqual({
      Orbit: [false, false, false],
      'Moon from Earth': [false, false, false],
      'Earth from Moon': [false, false, false],
      Earthrise: [true, false, false],
      Sky: [false, false, false],
    });
    for (const button of view.root.querySelectorAll<HTMLButtonElement>('.view-options button')) {
      expect(button.querySelectorAll('svg')).toHaveLength(1);
      expect(button.querySelector('.icon-label')?.textContent).toBe(button.title);
    }
  });

  it('Given the Moon’s place not yet known, Then the views standing on the bodies wait', () => {
    const view = createViewSwitch(vi.fn());
    view.render(base, false);
    const shown = buttons(view.root);
    expect(shown['Orbit']).toEqual([true, false, false]);
    expect(shown['Earthrise']).toEqual([false, false, true]);
    expect(shown['Earth from Moon']).toEqual([false, false, true]);
    expect(shown['Sky']).toEqual([false, false, false]);
  });

  it('Given Jupiter in focus, Then the third looks back at Earth from it, and the Moon’s views go', () => {
    const view = createViewSwitch(vi.fn());
    view.render({ ...base, mode: 'globe', view: 'free', focus: 'jupiter' }, true);
    const shown = buttons(view.root);
    expect(shown['Earth from Jupiter']).toEqual([false, false, false]);
    expect(shown['Moon from Earth']?.[1]).toBe(true);
    expect(shown['Earthrise']?.[1]).toBe(true);
    expect(lookBack('moon')).toEqual(['earth-from-moon', 'Earth from Moon']);
    expect(lookBack('sun')).toEqual(['earth-from-here', 'Earth from the Sun']);
  });

  it('Given the sky shown, Then Sky is pressed; a click picks the view the button stands for', () => {
    const onSelect = vi.fn();
    const view = createViewSwitch(onSelect);
    view.render({ ...base, mode: 'sky', view: 'free', focus: 'mars' }, true);
    expect(buttons(view.root)['Sky']?.[0]).toBe(true);
    const back = [...view.root.querySelectorAll('button')].find(
      (button) => button.title === 'Earth from Mars',
    );
    back?.click();
    expect(onSelect).toHaveBeenLastCalledWith('earth-from-here');
    [...view.root.querySelectorAll('button')].find((b) => b.title === 'Earthrise')?.click();
    expect(onSelect).toHaveBeenLastCalledWith('earthrise');
  });

  it('folds the phone picker when zoom hides the row and restores it closed', () => {
    const view = createViewSwitch(vi.fn());
    const pick = view.root.querySelector<HTMLButtonElement>('.view-pick');
    pick?.click();
    view.render({ ...base, camera: { ...base.camera, distance: 60000 } }, true);
    expect(view.root.hidden).toBe(true);
    view.render(base, true);
    expect(view.root.hidden).toBe(false);
    expect(pick?.getAttribute('aria-expanded')).toBe('false');
  });

  it('Given a phone’s picker, Then it names the view shown, opens its choices, and a pick or Escape folds them (#1619)', () => {
    const onSelect = vi.fn();
    const view = createViewSwitch(onSelect);
    document.body.append(view.root);
    view.render({ ...base, mode: 'globe', view: 'earthrise', focus: 'earth' }, true);
    const pick = view.root.querySelector<HTMLButtonElement>('.view-pick');
    expect(pick?.textContent).toBe('View: Earthrise');
    expect(pick?.getAttribute('aria-controls')).toBe('view-options');
    pick?.click();
    expect(pick?.getAttribute('aria-expanded')).toBe('true');
    expect(view.root.hasAttribute('data-open')).toBe(true);
    [...view.root.querySelectorAll('button')].find((b) => b.title === 'Sky')?.click();
    expect(onSelect).toHaveBeenLastCalledWith('sky');
    expect(pick?.getAttribute('aria-expanded')).toBe('false');
    pick?.click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(view.root.hasAttribute('data-open')).toBe(false);
    expect(document.activeElement).toBe(pick);
    pick?.click();
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(view.root.hasAttribute('data-open')).toBe(false);
    view.root.remove();
  });
});

describe('the site’s icons', () => {
  it('draws each as a decorative line drawing of the size asked', () => {
    const drawn = [
      bookIcon(),
      uiIcon('earthrise', 20),
      ...Object.keys(KIND_NAMES).map((kind) => kindIcon(kind as SourceKind)),
      ...PRESETS.map((preset) => spanIcon(preset)),
      ...LAYERS.map((layer) => layerIcon(layer)),
    ];
    for (const svg of drawn) {
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
      expect(svg.querySelectorAll('path').length).toBeGreaterThan(0);
    }
    expect(drawn[1]?.getAttribute('width')).toBe('20');
    expect(drawn[0]?.getAttribute('width')).toBe('16');
  });
});
