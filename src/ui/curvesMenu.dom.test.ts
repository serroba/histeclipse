// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Layer } from '../state/viewState';
import { createCurvesMenu, openCurves } from './curvesMenu';

function setUp() {
  const onCurve = vi.fn<(layer: Layer, on: boolean) => void>();
  const menu = createCurvesMenu(onCurve, () => document.createElement('button'));
  const toggle = menu.root.querySelector<HTMLButtonElement>('.curves-toggle');
  const list = menu.root.querySelector<HTMLElement>('.curves-list');
  if (toggle === null || list === null) throw new Error('no menu');
  const offered = () =>
    [...list.querySelectorAll<HTMLElement>('.curves-row')]
      .filter((row) => row.hidden === false)
      .map((row) => row.dataset['layer']);
  return { menu, toggle, list, offered, onCurve };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('Curves on the time bar (#2245)', () => {
  it('Given a span, Then the curves it draws are offered, those on ticked and counted', () => {
    const { menu, toggle, offered } = setUp();
    menu.render('years', new Set<Layer>(['air', 'eclipses']));
    expect(offered()).toEqual(['warming', 'amoc', 'sealevel', 'air', 'radiocarbon']);
    expect(toggle.textContent).toBe('Curves1');
    expect(menu.root.querySelector<HTMLInputElement>('[data-layer=air] input')?.checked).toBe(true);
    menu.render('ice', new Set<Layer>(['warming']));
    expect(offered()).toEqual(['sealevel', 'air']);
    // On, but of another span: not one of the bar's.
    expect(menu.root.querySelector<HTMLElement>('.curves-count')?.hidden).toBe(true);
    menu.render(null, new Set());
    expect(menu.root.hidden).toBe(true);
  });

  it('When the list is opened and a curve ticked, Then its layer goes on, and the list stays', () => {
    const { menu, toggle, list, onCurve } = setUp();
    document.body.append(menu.root);
    menu.render('years', new Set());
    expect(list.hidden).toBe(true);
    toggle.click();
    expect([list.hidden, toggle.getAttribute('aria-expanded')]).toEqual([false, 'true']);
    menu.root.querySelector<HTMLInputElement>('[data-layer=sealevel] input')?.click();
    expect(onCurve).toHaveBeenCalledWith('sealevel', true);
    expect(list.hidden).toBe(false);
    toggle.click();
    expect(list.hidden).toBe(true);
  });

  it('When opened from Layers, Then the bar shown unfolds, and its list opens and has the focus', () => {
    openCurves();
    const { menu, toggle, list } = setUp();
    menu.render('years', new Set());
    const fold = vi.fn();
    const bar = (className: string, data: Record<string, string>, opener: string) => {
      const root = document.createElement('div');
      root.className = className;
      Object.assign(root.dataset, data);
      const button = document.createElement('button');
      button.className = opener;
      button.addEventListener('click', fold);
      root.append(button, menu.root);
      document.body.replaceChildren(root);
    };
    bar('holocene-bar', { fold: 'folded' }, 'bar-fold');
    openCurves();
    expect(fold).toHaveBeenCalledOnce();
    expect(list.hidden).toBe(false);
    expect(document.activeElement).toBe(toggle);
    // Open already: it stays open.
    bar('deep-time', { position: 'map' }, 'deep-handle');
    openCurves();
    expect(fold).toHaveBeenCalledTimes(2);
    expect(list.hidden).toBe(false);
  });
});
