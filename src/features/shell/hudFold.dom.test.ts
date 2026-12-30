// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { foldBar, foldForSky, foldHud } from './hudFold';

describe('foldHud', () => {
  it('starts folded, with a button that says what it opens', () => {
    const hud = document.createElement('header');
    const button = foldHud(hud);
    expect(hud.lastElementChild).toBe(button);
    expect(hud.dataset['fold']).toBe('folded');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.textContent).toBe('More controls');
  });

  it('opens and folds again with each press', () => {
    const hud = document.createElement('header');
    const button = foldHud(hud);
    button.click();
    expect(hud.dataset['fold']).toBe('open');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.textContent).toBe('Fewer controls');
    button.click();
    expect(hud.dataset['fold']).toBe('folded');
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('folds the controls used to enter Sky only on a phone', () => {
    const hud = document.createElement('header');
    const button = foldHud(hud);
    button.click();
    const media = vi.spyOn(window, 'matchMedia');
    media.mockReturnValue({ matches: false } as MediaQueryList);
    foldForSky(hud, 'globe', 'sky');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    media.mockReturnValue({ matches: true } as MediaQueryList);
    foldForSky(hud, 'sky', 'sky');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    foldForSky(hud, 'globe', 'sky');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    foldForSky(hud, 'globe', 'sky');
    expect(hud.dataset['fold']).toBe('folded');
    media.mockRestore();
  });
});

describe('foldHud, when the page opens something in it', () => {
  it('opens to show it, and stays as the reader has it otherwise (#2245)', () => {
    const hud = document.createElement('header');
    const here = document.createElement('details');
    hud.append(here);
    foldHud(hud);
    here.dispatchEvent(new Event('toggle'));
    expect(hud.dataset['fold']).toBe('folded');
    here.open = true;
    here.dispatchEvent(new Event('toggle'));
    expect(hud.dataset['fold']).toBe('open');
    here.dispatchEvent(new Event('toggle'));
    expect(hud.dataset['fold']).toBe('open');
  });
});

describe('foldBar', () => {
  /** A bottom bar: the year's bar, its track, then the year's row. */
  function bottom(): { bottom: HTMLElement; bar: HTMLElement; year: HTMLElement } {
    const root = document.createElement('div');
    const bar = document.createElement('div');
    bar.className = 'holocene-bar';
    const track = document.createElement('div');
    const year = document.createElement('nav');
    year.className = 'timeline';
    bar.append(track, year);
    root.append(bar);
    return { bottom: root, bar, year };
  }

  it('Given the year’s bar, Then its button goes just above the year’s row, folded (#1049)', () => {
    const { bottom: root, bar, year } = bottom();
    const button = foldBar(root);
    expect(year.previousElementSibling).toBe(button);
    expect(bar.dataset['fold']).toBe('folded');
    expect(button?.textContent).toBe('Year and speed');
    expect(button?.getAttribute('aria-expanded')).toBe('false');
  });

  it('opens the year’s row and folds it again with each press', () => {
    const { bottom: root, bar, year } = bottom();
    const button = foldBar(root);
    const path = document.createElement('select');
    path.className = 'history-path';
    button?.before(path);
    const scroll = vi.spyOn(year, 'scrollIntoView');
    button?.click();
    expect(bar.dataset['fold']).toBe('open');
    expect(scroll).toHaveBeenCalledWith({ block: 'nearest' });
    expect(button?.textContent).toBe('Hide year and speed');
    button?.click();
    expect(bar.dataset['fold']).toBe('folded');
  });

  it('Given no year’s bar, Then there is nothing to fold', () => {
    expect(foldBar(document.createElement('div'))).toBeNull();
  });
});
