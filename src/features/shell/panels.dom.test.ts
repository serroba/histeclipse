// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createToolMenu } from '../../ui/toolMenu';
import { createPanels } from './panels';

describe('the full view (#451)', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('Given the panels shown, When Full view is pressed, Then they hide and Show controls brings them back to it', () => {
    const root = document.createElement('div');
    const panels = createPanels(root);
    root.append(panels.fullView, panels.showControls);
    document.body.append(root);
    panels.fullView.click();
    expect(root.dataset['panels']).toBe('hidden');
    expect(document.activeElement).toBe(panels.showControls);
    panels.showControls.click();
    expect(root.dataset['panels']).toBe('shown');
    expect(document.activeElement).toBe(panels.fullView);
    panels.show();
    expect(root.dataset['panels']).toBe('shown');
  });

  it('Given Full view folded behind a phone’s ⋯, When the panels come back, Then the ⋯ has the focus (#1619)', () => {
    const root = document.createElement('div');
    const panels = createPanels(root);
    const menu = createToolMenu([panels.fullView]);
    root.append(menu, panels.showControls);
    document.body.append(root);
    panels.toggle();
    // Folded away, its button cannot take the focus.
    vi.spyOn(panels.fullView, 'focus').mockImplementation(() => undefined);
    panels.show();
    expect(document.activeElement).toBe(menu.querySelector('.tool-menu-toggle'));
  });
});
