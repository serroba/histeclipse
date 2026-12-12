// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';

import { markTerm, mountTermTips, term } from './terms';

function page(): { root: HTMLElement; tip: HTMLElement; word: HTMLElement; other: HTMLElement } {
  const root = document.createElement('div');
  const word = term('AU', 'The distance from the Earth to the Sun.');
  const other = document.createElement('p');
  root.append(word, other);
  const tip = mountTermTips(root);
  root.append(tip);
  document.body.append(root);
  return { root, tip, word, other };
}

describe('words explained on a tap', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('Given a term, Then it is marked, focusable, and keeps its meaning as its title', () => {
    const word = term('kyr/s', 'A thousand years a second.');
    expect(word.classList.contains('term')).toBe(true);
    expect(word.tabIndex).toBe(0);
    expect(word.title).toBe('A thousand years a second.');
  });

  it('Given a readout that needs no meaning now, When unmarked, Then it is plain text again', () => {
    const readout = document.createElement('span');
    markTerm(readout, 'AU: the distance to the Sun.');
    markTerm(readout, null);
    expect(readout.classList.contains('term')).toBe(false);
    expect(readout.hasAttribute('title')).toBe(false);
    expect(readout.hasAttribute('tabindex')).toBe(false);
  });

  it('Given a tap on a term, Then its meaning shows; a second tap puts it away', () => {
    const { tip, word } = page();
    expect(tip.hidden).toBe(true);
    word.click();
    expect(tip.hidden).toBe(false);
    expect(tip.textContent).toBe('The distance from the Earth to the Sun.');
    word.click();
    expect(tip.hidden).toBe(true);
  });

  it('Given a meaning shown, When the visitor taps elsewhere or presses Escape, Then it goes', () => {
    const { tip, word, other } = page();
    word.click();
    other.click();
    expect(tip.hidden).toBe(true);
    word.click();
    word.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(tip.hidden).toBe(true);
  });

  it('Given a meaning shown, Then the word’s own tooltip is held back until it goes (#1593)', () => {
    const { tip, word, other } = page();
    word.click();
    expect(word.hasAttribute('title')).toBe(false);
    expect(tip.textContent).toBe('The distance from the Earth to the Sun.');
    other.click();
    expect(word.title).toBe('The distance from the Earth to the Sun.');
  });

  it('Given one meaning shown, When another term is tapped, Then only the new one shows', () => {
    const { tip, word, root } = page();
    const second = term('UT', 'Universal Time');
    root.append(second);
    word.click();
    second.click();
    expect(tip.textContent).toBe('Universal Time');
    expect(word.title).toBe('The distance from the Earth to the Sun.');
    expect(second.hasAttribute('title')).toBe(false);
  });

  it('Given a meaning shown, When Enter is pressed on its word again, Then it goes', () => {
    const { tip, word } = page();
    word.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    word.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(tip.hidden).toBe(true);
  });

  it('Given a readout that writes a new meaning while shown, Then it keeps the new one', () => {
    const { word, other } = page();
    word.click();
    word.title = 'A newer meaning.';
    other.click();
    expect(word.title).toBe('A newer meaning.');
  });

  it('Given the keyboard on a term, When Enter is pressed, Then its meaning shows', () => {
    const { tip, word } = page();
    word.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(tip.hidden).toBe(false);
  });
});
