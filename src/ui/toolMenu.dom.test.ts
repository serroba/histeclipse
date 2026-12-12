// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { createToolMenu } from './toolMenu';

describe('the header’s ⋯ (#1619)', () => {
  it('Given its tools folded, When it is pressed, Then they show; picking one folds them again', () => {
    const animals = document.createElement('button');
    const picked = vi.fn();
    animals.addEventListener('click', picked);
    const menu = createToolMenu([animals]);
    document.body.append(menu);
    const toggle = menu.querySelector<HTMLButtonElement>('.tool-menu-toggle');
    const list = menu.querySelector('.tool-menu-list');
    expect(toggle?.getAttribute('aria-label')).toBe('More tools');
    expect(toggle?.getAttribute('aria-controls')).toBe(list?.id);
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    toggle?.click();
    expect(toggle?.getAttribute('aria-expanded')).toBe('true');
    expect(menu.hasAttribute('data-open')).toBe(true);
    animals.click();
    expect(picked).toHaveBeenCalledOnce();
    expect(menu.hasAttribute('data-open')).toBe(false);
    menu.remove();
  });

  it('Given it open, Then Escape folds it and gives the ⋯ the focus; a press elsewhere folds it too', () => {
    const menu = createToolMenu([document.createElement('button')]);
    document.body.append(menu);
    const toggle = menu.querySelector<HTMLButtonElement>('.tool-menu-toggle');
    toggle?.click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(menu.hasAttribute('data-open')).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
    toggle?.click();
    toggle?.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(menu.hasAttribute('data-open')).toBe(true);
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(menu.hasAttribute('data-open')).toBe(false);
    menu.remove();
  });
});
