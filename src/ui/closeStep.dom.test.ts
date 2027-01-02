// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { keepAsking } from './closeStep';

/** The browser's steps still standing, the last opened last. Escape closes the last. */
let steps: Step[] = [];
class Step {
  onclose: (() => void) | null = null;
  constructor() {
    steps.push(this);
  }
  destroy() {
    steps = steps.filter((step) => step !== this);
  }
}
function escape() {
  const step = steps.pop();
  step?.onclose?.();
}

let scene: HTMLDialogElement;
beforeEach(() => {
  steps = [];
  vi.stubGlobal('CloseWatcher', Step);
  scene = document.createElement('dialog');
  Object.defineProperty(scene, 'closedBy', { value: '', writable: true });
  document.body.append(scene);
  scene.showModal();
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

it('asks the scene on every Escape, however many it refuses', () => {
  const asked = vi.fn((event: Event) => {
    event.preventDefault();
  });
  scene.addEventListener('cancel', asked);
  keepAsking(scene);
  expect(scene.closedBy).toBe('none');
  for (let i = 0; i < 5; i++) escape();
  expect(asked).toHaveBeenCalledTimes(5);
  expect(scene.open).toBe(true);
  // Left by a button: no step stays behind to take the page's next Back.
  scene.close();
  expect(steps).toHaveLength(0);
});

it('closes a scene that does not mind', () => {
  keepAsking(scene);
  escape();
  expect(scene.open).toBe(false);
  expect(steps).toHaveLength(0);
});

it('keeps the step of a scene opened again before its close was told', () => {
  keepAsking(scene);
  scene.dispatchEvent(new Event('close'));
  expect(steps).toHaveLength(1);
});

it('leaves the dialog to browsers that ask it every time', () => {
  vi.unstubAllGlobals();
  keepAsking(scene);
  expect(scene.closedBy).toBe('');
  expect(steps).toHaveLength(0);
});
