// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { filmStep, type FilmStep } from './filmStep';

const back = vi.fn();
const push = vi.fn<(data: unknown) => void>();
let step: FilmStep;
let close: ReturnType<typeof vi.fn<() => void>>;

/** A step back lands when the browser gets to it, not when it is asked for. */
function land() {
  window.dispatchEvent(new PopStateEvent('popstate'));
}

beforeEach(() => {
  vi.spyOn(history, 'back').mockImplementation(back);
  vi.spyOn(history, 'pushState').mockImplementation(push);
  // What puts the film away says so, whoever asked for it.
  close = vi.fn(() => {
    step.put();
  });
  step = filmStep(close);
});

afterEach(() => {
  step.end();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  back.mockClear();
  push.mockClear();
});

it('gives the film an entry of its own, which closing it takes back', () => {
  step.opened();
  expect(push).toHaveBeenCalledTimes(1);
  expect(push.mock.calls[0]?.[0]).toMatchObject({ hubbleFilm: true });
  step.put();
  expect(back).toHaveBeenCalledTimes(1);
  land();
  expect(close).not.toHaveBeenCalled();
  // There is nothing left to put away.
  step.put();
  expect(back).toHaveBeenCalledTimes(1);
});

it('puts the film away on the browser’s Back, without going back again', () => {
  step.opened();
  land();
  expect(close).toHaveBeenCalledTimes(1);
  expect(back).not.toHaveBeenCalled();
  // With no film, Back is not the film's.
  land();
  expect(close).toHaveBeenCalledTimes(1);
});

it('keeps a film opened before the last one’s step back has landed', () => {
  step.opened();
  step.put();
  step.opened();
  expect(push).toHaveBeenCalledTimes(1);
  land();
  expect(close).not.toHaveBeenCalled();
  expect(push).toHaveBeenCalledTimes(2);
  land();
  expect(close).toHaveBeenCalledTimes(1);
});

it('closes on Escape where the browser has steps of its own, and not after it was put away', () => {
  const watchers: { onclose: (() => void) | null; destroy: () => void }[] = [];
  vi.stubGlobal(
    'CloseWatcher',
    class {
      onclose: (() => void) | null = null;
      destroy = vi.fn();
      constructor() {
        watchers.push(this);
      }
    },
  );
  step.opened();
  watchers[0]?.onclose?.();
  expect(close).toHaveBeenCalledTimes(1);
  expect(watchers[0]?.destroy).toHaveBeenCalled();
  expect(watchers[0]?.onclose).toBeNull();
});

it('hears nothing once the nebulae are left', () => {
  step.opened();
  step.end();
  land();
  expect(close).not.toHaveBeenCalled();
});
