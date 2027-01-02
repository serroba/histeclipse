// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { createStore } from '../../state/store';
import { defaultViewState } from '../../state/viewState';
import { mountCosmicClock } from './cosmicClock';

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
  history.replaceState(null, '');
});

/** The clock on a page whose address each visit elsewhere adds to, as the site's does. */
function page() {
  history.replaceState(null, '');
  const store = createStore(defaultViewState(new Date('2026-12-01')));
  const clock = mountCosmicClock(store);
  document.body.replaceChildren(clock.root);
  store.subscribe((state) => {
    clock.render(state);
  });
  clock.render(store.get());
  const story = clock.root.querySelector('dialog');
  const corner = story?.querySelector<HTMLElement>('.cosmic-notes');
  if (!story || !corner) throw Error('missing story');
  return {
    store,
    clock,
    story,
    opened: () => corner.dataset['opened'] ?? null,
    at: () => story.querySelector<HTMLInputElement>('.cosmic-slider')?.value,
    press: (label: string) => {
      const button = [...clock.root.querySelectorAll<HTMLElement>('button, summary')].find(
        (each) => each.textContent === label || each.getAttribute('aria-label') === label,
      );
      if (!button) throw Error(label);
      button.click();
    },
    back: async () => {
      const moved = new Promise((done) => {
        window.addEventListener('popstate', done, { once: true });
      });
      history.back();
      await moved;
    },
    escape: (cancelable = true) => story.dispatchEvent(new Event('cancel', { cancelable })),
  };
}

it('puts away what is read at the first Back, and leaves the story at the next', async () => {
  const { press, back, story, opened, clock } = page();
  press('Big Bang');
  press('Cosmic web');
  press('About A bridge between galaxies');
  expect(opened()).toBe('observed');
  // From one to the other is the same step.
  press('Sources and credits');
  expect(opened()).toBe('sources');
  await back();
  expect(opened()).toBeNull();
  expect(story.open).toBe(true);
  window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
  expect(story.open).toBe(true);
  history.replaceState(null, '');
  window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
  expect(story.open).toBe(false);
  clock.stop();
});

it('leaves no step behind for what is put away by hand', async () => {
  const { press, story, opened, clock } = page();
  press('Big Bang');
  const steps = history.length;
  press('About A trace of the hot beginning');
  expect(history.length).toBe(steps + 1);
  const moved = new Promise((done) => {
    window.addEventListener('popstate', done, { once: true });
  });
  press('Put away');
  expect(opened()).toBeNull();
  await moved;
  expect(story.open).toBe(true);
  // Back again leaves the story: there is nothing left to put away.
  const kept: unknown = history.state;
  expect(JSON.stringify(kept)).toContain('"reading":null');
  clock.stop();
});

it('goes back into the story from a galaxy it led to, where it was left', async () => {
  const { press, back, story, opened, at, store, clock } = page();
  press('Big Bang');
  press('First stars');
  press('About JADES-GS-z14-0');
  press('Find in 3D');
  expect(story.open).toBe(false);
  expect(store.get().cosmos).toBe('webb-jades-gs-z14-0');
  history.pushState(null, '', '?cosmos=webb-jades-gs-z14-0');
  // A step on from there is not the story's.
  history.pushState(null, '', '?cosmos=mom-z14');
  await back();
  expect(story.open).toBe(false);
  await back();
  expect(story.open).toBe(true);
  expect(at()).toBe('300');
  expect(opened()).toBe('observed');
  expect(store.get().cosmos).toBeNull();
  // Left for good, it is not gone back into.
  press('Exit');
  window.dispatchEvent(new PopStateEvent('popstate'));
  expect(story.open).toBe(false);
  clock.stop();
});

it('takes Escape one step at a time, also where the browser closes it unasked', () => {
  const { press, story, opened, escape, clock } = page();
  press('Big Bang');
  press('Sources and credits');
  escape();
  expect(opened()).toBeNull();
  expect(story.open).toBe(true);
  escape();
  expect(story.open).toBe(false);
  press('Big Bang');
  press('Sources and credits');
  story.close();
  story.dispatchEvent(new Event('close'));
  // Its Play and slider are back with the map's clock.
  expect(story.querySelector('.cosmic-slider')).toBeNull();
  press('Big Bang');
  press('Sources and credits');
  escape(false);
  expect(story.open).toBe(false);
  clock.stop();
});

it('gives what is read a step of its own where a browser closes things itself', () => {
  const steps: { onclose: (() => void) | null; destroyed: boolean }[] = [];
  class CloseWatcher {
    onclose: (() => void) | null = null;
    destroyed = false;
    constructor() {
      steps.push(this);
    }
    destroy() {
      this.destroyed = true;
    }
  }
  vi.stubGlobal('CloseWatcher', CloseWatcher);
  const { press, story, opened, clock } = page();
  press('Big Bang');
  expect(steps).toHaveLength(0);
  press('About A trace of the hot beginning');
  press('Sources and credits');
  expect(steps).toHaveLength(1);
  // However often: the dialog itself is asked nothing.
  steps[0]?.onclose?.();
  expect(opened()).toBeNull();
  expect(story.open).toBe(true);
  press('About A trace of the hot beginning');
  expect(steps).toHaveLength(2);
  press('Put away');
  expect(steps[1]).toMatchObject({ destroyed: true, onclose: null });
  press('Exit');
  clock.stop();
  vi.unstubAllGlobals();
});

it('keeps what is opened again before the step back has landed', async () => {
  const { press, back, story, opened, clock } = page();
  press('Big Bang');
  const name = 'About A trace of the hot beginning';
  press(name);
  const moved = new Promise((done) => {
    window.addEventListener('popstate', done, { once: true });
  });
  press('Put away');
  press(name);
  press('Put away');
  press('Sources and credits');
  await moved;
  await Promise.resolve();
  expect(opened()).toBe('sources');
  await back();
  expect(opened()).toBeNull();
  expect(story.open).toBe(true);
  press('Exit');
  clock.stop();
});

it('puts away what is read when the story plays on, and tells of the next chapter when it does not', () => {
  vi.stubGlobal('requestAnimationFrame', () => 1);
  const { press, opened, story, clock } = page();
  press('Big Bang');
  press('About A trace of the hot beginning');
  press('Acceleration');
  expect(opened()).toBe('observed');
  expect(story.querySelector('.cosmic-notes h3')?.textContent).toBe('A flash in a distant galaxy');
  press('Sources and credits');
  expect(story.querySelector('.cosmic-sources h3')?.textContent).toBe('Expansion speeds up');
  press('Cosmic web');
  expect(story.querySelector('.cosmic-sources h3')?.textContent).toBe('The cosmic web');
  press('Play the universe');
  expect(opened()).toBeNull();
  press('Pause');
  clock.stop();
  vi.unstubAllGlobals();
});
