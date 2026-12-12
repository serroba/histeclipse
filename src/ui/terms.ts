/**
 * Words a newcomer may not know, each explained on a tap (#1571): "AU", "kyr/s", "Neogene",
 * "Annular solar eclipse". A word marked as a term is underlined with dots; a tap, a click or
 * Enter shows its meaning in a small note beside it, and a tap anywhere else, Escape, or the same
 * word again puts the note away. Phones have no hover, so a title alone never reaches them.
 *
 * The meaning is the element's title, so a mouse still shows it on hover, and a readout that
 * changes as time moves keeps its meaning current by setting the title with its text.
 */

import { element } from './dom';
import { placeBubble } from './tourPlace';
import './terms.css';

/** Mark `target` as a term meaning `meaning`; null unmarks it (a readout that needs none now). */
export function markTerm(target: HTMLElement, meaning: string | null): void {
  if (meaning === null) {
    target.classList.remove('term');
    target.removeAttribute('title');
    target.removeAttribute('tabindex');
    return;
  }
  target.classList.add('term');
  target.title = meaning;
  target.tabIndex = 0;
}

/** A word, marked as a term meaning `meaning`. */
export function term(word: string, meaning: string): HTMLElement {
  const span = element('span', {}, word);
  markTerm(span, meaning);
  return span;
}

const px = (value: number): string => `${String(value)}px`;

/** The term under `target`, if it is in one. */
function termAt(target: EventTarget | null): HTMLElement | null {
  return target instanceof Element ? target.closest<HTMLElement>('.term[title]') : null;
}

/**
 * Terms under `holders` (matching `selector`) explained in `note`, a line of its own beside them,
 * as the header's date line does. Known by its text, since the line is rebuilt as time moves.
 */
export function explainInNote(
  holders: readonly HTMLElement[],
  note: HTMLElement,
  selector: string,
): void {
  let shown: string | null = null;
  function explain(word: Element): void {
    const text = word.getAttribute('title');
    shown = text === null || text === shown ? null : text;
    note.textContent = shown ?? '';
    note.hidden = shown === null;
  }
  const wordAt = (target: EventTarget | null): Element | null =>
    target instanceof Element ? target.closest(selector) : null;
  for (const holder of holders) {
    holder.addEventListener('click', (event) => {
      const word = wordAt(event.target);
      if (word !== null) explain(word);
    });
    holder.addEventListener('keydown', (event) => {
      const word = wordAt(event.target);
      if (word !== null && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        explain(word);
      }
    });
  }
}

/**
 * The note that says what a tapped term means, listening on `within` for taps on any term in
 * it; put the returned element on the page once.
 */
export function mountTermTips(within: Document | HTMLElement = document): HTMLElement {
  const tip = element('p', { class: 'term-tip', role: 'status', 'data-testid': 'term-tip' });
  tip.hidden = true;
  let shown: HTMLElement | null = null;

  function hide(): void {
    shown = null;
    tip.hidden = true;
  }
  function show(word: HTMLElement): void {
    if (word === shown) {
      hide();
      return;
    }
    shown = word;
    tip.textContent = word.title;
    tip.hidden = false;
    const spot = placeBubble(
      word.getBoundingClientRect(),
      { width: tip.offsetWidth, height: tip.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight },
    );
    tip.style.left = px(spot.left);
    tip.style.top = px(spot.top);
  }

  within.addEventListener('click', (event) => {
    const word = termAt(event.target);
    if (word !== null) show(word);
    else if (shown !== null) hide();
  });
  within.addEventListener('keydown', (event) => {
    if (!(event instanceof KeyboardEvent)) return;
    if (event.key === 'Escape') {
      hide();
      return;
    }
    const word = termAt(event.target);
    if (word !== null && word === event.target && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      show(word);
    }
  });
  window.addEventListener('resize', hide);
  return tip;
}
