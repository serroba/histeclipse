// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { element } from '../../ui/dom';
import { nebulaDrawer } from './drawer';

it('restores the reading height and keeps the same evidence when folded', () => {
  const { root } = nebulaDrawer(element('div'), []);
  const toggle = root.querySelector<HTMLButtonElement>('.neb-fold');
  const size = root.querySelector<HTMLButtonElement>('.neb-size');
  const reading = root.querySelector<HTMLElement>('.neb-reading');
  if (!toggle || !size || !reading) throw new Error('Missing drawer controls');
  size.click();
  expect(root.dataset['position']).toBe('full');
  reading.scrollTop = 60;
  toggle.click();
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(root.dataset['position']).toBe('map');
  toggle.click();
  expect(root.dataset['position']).toBe('full');
  expect(reading.scrollTop).toBe(60);
  size.click();
  expect(root.dataset['position']).toBe('half');
});

it('only takes over a drag on the controls when they form a phone sheet', () => {
  const views = element('div');
  const { root } = nebulaDrawer(views, []);
  const height = vi.spyOn(root, 'offsetHeight', 'get').mockReturnValue(0);
  root.style.maxHeight = '550px';
  views.setPointerCapture = vi.fn();
  function drag() {
    for (const [type, clientY] of [
      ['pointerdown', 400],
      ['pointermove', 600],
      ['pointerup', 600],
    ] as const)
      views.dispatchEvent(new PointerEvent(type, { isPrimary: true, clientY }));
  }
  drag();
  expect(root.dataset['position']).toBe('half');
  height.mockReturnValue(320);
  drag();
  expect(root.dataset['position']).toBe('map');
});
