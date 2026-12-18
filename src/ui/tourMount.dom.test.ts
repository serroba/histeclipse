// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { mountTour } from './tourMount';

/** Frames asked for, run by hand. */
let frames: FrameRequestCallback[] = [];
function drawn(): void {
  while (frames.length > 0) frames.shift()?.(0);
}

/** A page with the first stop's control laid out, as on a first visit. */
function page(): { root: HTMLElement; line: HTMLElement; button: HTMLButtonElement } {
  const root = document.createElement('div');
  const scale = document.createElement('div');
  scale.className = 'time-scale';
  scale.getBoundingClientRect = () => new DOMRect(10, 10, 100, 30);
  const button = document.createElement('button');
  button.textContent = 'Animals';
  const line = document.createElement('p');
  root.append(scale, button, line);
  document.body.append(root);
  return { root, line, button };
}

const open = (root: HTMLElement): boolean =>
  root.querySelector<HTMLElement>('.tour')?.hidden === false;

beforeEach(() => {
  frames = [];
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.push(callback);
    return frames.length;
  });
  localStorage.clear();
});

afterEach(() => {
  // An open tour ends, taking its page listeners with it.
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe('where and when the tour starts (#1556, #1593)', () => {
  it('waits for an explicit choice when the welcome offers a tour', () => {
    const { root, line, button } = page();
    button.className = 'welcome-tour';
    mountTour(root, line, true, root);
    drawn();
    expect(open(root)).toBe(false);
    button.click();
    expect(open(root)).toBe(true);
  });

  it('Given a first, bare visit, Then it starts once the page is drawn, its replay in the line', () => {
    const { root, line } = page();
    mountTour(root, line, true);
    expect(open(root)).toBe(false);
    drawn();
    expect(open(root)).toBe(true);
    expect(line.querySelector('.tour-replay')).not.toBeNull();
  });

  it('Given the page, Then the tour comes first in it, so the first Tab reaches the bubble', () => {
    const { root, line } = page();
    mountTour(root, line, true);
    expect(root.firstElementChild?.classList.contains('tour-ring')).toBe(true);
    expect(root.children[1]?.classList.contains('tour')).toBe(true);
  });

  it('Given the visitor pressed something before then, Then it leaves them to it, unseen', () => {
    const { root, line, button } = page();
    mountTour(root, line, true);
    button.click();
    drawn();
    expect(open(root)).toBe(false);
    expect(localStorage.getItem('histeclipse.toured')).toBeNull();
  });

  it('Given a press on no control, Then it still starts', () => {
    const { root, line } = page();
    mountTour(root, line, true);
    root.click();
    drawn();
    expect(open(root)).toBe(true);
  });

  it('Given a visit with a link of its own, Then it does not start', () => {
    const { root, line } = page();
    mountTour(root, line, false);
    drawn();
    expect(open(root)).toBe(false);
  });
});
