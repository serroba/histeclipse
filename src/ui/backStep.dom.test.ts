// @vitest-environment happy-dom
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { backStep, followBackSteps } from './backStep';
import { followChoice } from './followChoice';

/** The page's entries, as a browser keeps them: a step back lands later than it is asked for. */
let stack: unknown[];
let at: number;
let asked: number;
const page = vi.fn();
const kept = vi.fn();

const entries = {
  get state() {
    return stack[at];
  },
  pushState(state: unknown) {
    stack = [...stack.slice(0, at + 1), state];
    at += 1;
  },
  replaceState(state: unknown) {
    stack[at] = state;
  },
  back() {
    asked += 1;
  },
};
/** The browser gets to the steps back it was asked for, or the reader presses Back `by` times. */
function land(by = 1) {
  asked = 0;
  at -= by;
  window.dispatchEvent(new PopStateEvent('popstate', { state: stack[at] }));
}
/** What a step is added in: after the task that opened it. */
const added = () => Promise.resolve();

// First, as on the page: a browser calls the window's listeners in the order they were added.
beforeAll(followBackSteps);
beforeEach(() => {
  stack = [{ view: 'before' }, { view: 'map' }];
  at = 1;
  asked = 0;
  page.mockClear();
  kept.mockClear();
  vi.stubGlobal('history', entries);
  window.addEventListener('popstate', page);
  window.addEventListener('view-kept', kept);
});
afterEach(() => {
  window.removeEventListener('popstate', page);
  window.removeEventListener('view-kept', kept);
  vi.unstubAllGlobals();
});

it('takes its entry back when it is closed by other means, and the view stays as it is', async () => {
  const back = vi.fn();
  const undo = backStep(back);
  await added();
  expect(at).toBe(2);
  expect(entries.state).toMatchObject({ view: 'map' });
  undo();
  expect(asked).toBe(1);
  land();
  expect(at).toBe(1);
  expect(back).not.toHaveBeenCalled();
  expect(page).not.toHaveBeenCalled();
  expect(kept).toHaveBeenCalledOnce();
  // There is nothing left to take away.
  undo();
  expect(asked).toBe(0);
});

it('closes on the browser’s Back, without going back again', async () => {
  const back = vi.fn(() => {
    undo();
  });
  const undo = backStep(back);
  await added();
  land();
  expect(back).toHaveBeenCalledOnce();
  expect(asked).toBe(0);
  expect(page).not.toHaveBeenCalled();
  // The next Back is the page's own.
  land();
  expect(back).toHaveBeenCalledOnce();
  expect(page).toHaveBeenCalledOnce();
});

it('goes back through what is open one at a time, the last opened first', async () => {
  const order: string[] = [];
  backStep(() => order.push('nebula'));
  await added();
  backStep(() => order.push('film'));
  await added();
  expect(at).toBe(3);
  land();
  expect(order).toEqual(['film']);
  land();
  expect(order).toEqual(['film', 'nebula']);
  expect(page).not.toHaveBeenCalled();
});

it('takes back every entry when all of it is closed together', async () => {
  const nebula = backStep(vi.fn());
  const film = backStep(vi.fn());
  await added();
  expect(at).toBe(3);
  nebula();
  film();
  expect(asked).toBe(1);
  land();
  expect(asked).toBe(1);
  land();
  expect(at).toBe(1);
  expect(asked).toBe(0);
});

it('keeps what is opened before the last one’s step back has landed', async () => {
  const undo = backStep(vi.fn());
  await added();
  undo();
  const back = vi.fn();
  backStep(back);
  await added();
  expect(at).toBe(2);
  land();
  expect(back).not.toHaveBeenCalled();
  expect(at).toBe(2);
  land();
  expect(back).toHaveBeenCalledOnce();
});

it('adds nothing for what is closed at once', async () => {
  backStep(vi.fn())();
  await added();
  expect(at).toBe(1);
  expect(asked).toBe(0);
});

it('leaves the history alone once the reader has gone on from it', async () => {
  const undo = backStep(vi.fn());
  await added();
  entries.pushState(null);
  undo();
  expect(asked).toBe(0);
});

it('closes, and lets the page show its view, when the reader goes back past it', async () => {
  const back = vi.fn();
  backStep(back);
  await added();
  land(2);
  expect(back).toHaveBeenCalledOnce();
  expect(page).toHaveBeenCalledOnce();
  expect(kept).not.toHaveBeenCalled();
});

it('does not bring Explore back over the view when it was chosen there', async () => {
  const [list, button] = [document.createElement('dialog'), document.createElement('button')];
  list.append(button);
  document.body.append(list);
  list.showModal();
  const back = vi.fn();
  followChoice(list, button, () => {
    backStep(back);
  });
  await added();
  land();
  expect(back).toHaveBeenCalledOnce();
  expect(list.open).toBe(false);
  list.remove();
});
