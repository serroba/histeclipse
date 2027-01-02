// @vitest-environment happy-dom
import { beforeEach, expect, it, vi } from 'vitest';

import { fingersOnNames } from './fingersOnNames';

const heard = vi.fn();

beforeEach(() => {
  heard.mockClear();
  document.body.innerHTML =
    '<div id="globe"><canvas></canvas><button class="space-name">Sun</button><div id="card"></div></div>' +
    '<div id="rail"><span class="zoom-reading">62 million light-years</span></div>';
  fingersOnNames(at('#globe'), at('#rail'));
  at('canvas').addEventListener('pointerdown', (event) => {
    heard(event.pointerId);
  });
});

function at(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (found === null) throw new Error(`no ${selector}`);
  return found;
}

function finger(type: string, pointerId: number, selector: string, pointerType = 'touch') {
  at(selector).dispatchEvent(new PointerEvent(type, { pointerId, pointerType, bubbles: true }));
}

it('hands the map a second finger put down on a name or the ruler’s distance', () => {
  finger('pointerdown', 1, 'canvas');
  finger('pointerdown', 2, '.zoom-reading');
  expect(heard.mock.calls).toEqual([[1], [2]]);
  finger('pointerup', 2, '.zoom-reading');
  finger('pointerdown', 3, '.space-name');
  expect(heard.mock.lastCall).toEqual([3]);
});

it('hands it the first finger too once there are two, and each only once', () => {
  finger('pointerdown', 1, '.space-name');
  expect(heard).not.toHaveBeenCalled();
  finger('pointerdown', 2, '.zoom-reading');
  expect(heard.mock.calls).toEqual([[1], [2]]);
  finger('pointerdown', 3, 'canvas');
  expect(heard.mock.calls).toEqual([[1], [2], [3]]);
});

it('leaves one finger to the name, and a mouse, and fingers on a card', () => {
  finger('pointerdown', 1, '.space-name');
  finger('pointercancel', 1, '.space-name');
  finger('pointerdown', 2, '.zoom-reading');
  finger('pointerdown', 3, '#card');
  finger('pointerdown', 4, '.space-name', 'mouse');
  expect(heard).not.toHaveBeenCalled();
});
