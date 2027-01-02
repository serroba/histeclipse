/**
 * What is known of a wave, told in the stage itself with nothing over the scene: its facts with
 * their ranges, what the papers can and cannot say, and where to read them. One is open at a time,
 * and the button that opened it folds it away.
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { cardFacts, cardLinks, type MarkerCardContent } from '../../ui/markerCard';

export interface Known {
  readonly root: HTMLElement;
  /** Opens what is known, or folds it away if it is what is open. */
  toggle(by: HTMLElement, what: MarkerCardContent, offers?: HTMLElement): void;
  /** Folds it away, or only if `by` opened it: whether it was open. */
  close(by?: HTMLElement): boolean;
}

export function createKnown(): Known {
  const root = element('section', { class: 'wave-known', hidden: '' });
  let opened: HTMLElement | null = null;

  function close(by?: HTMLElement): boolean {
    if (opened === null || (by !== undefined && by !== opened)) return false;
    opened.setAttribute('aria-expanded', 'false');
    opened = null;
    root.hidden = true;
    root.replaceChildren();
    return true;
  }

  return {
    root,
    close,
    toggle(by, { title, facts, note, links }, offers) {
      if (close(by)) return;
      close();
      opened = by;
      by.setAttribute('aria-expanded', 'true');
      root.setAttribute('aria-label', title);
      root.replaceChildren(
        element('h3', {}, title),
        cardFacts(facts),
        ...(note === undefined ? [] : [element('p', {}, ...citedText(note))]),
        ...cardLinks(links),
        ...(offers === undefined ? [] : [offers]),
      );
      root.hidden = false;
      root.scrollTop = 0;
    },
  };
}
