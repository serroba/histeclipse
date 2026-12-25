/** The people a search finds, above its results: each opens the papers of theirs the site cites. */

import { element } from '../../ui/dom';
import type { PersonHit } from './people';

/** How many are shown before asking for the rest. */
const FIRST = 5;

export function peopleMatches(choose: (name: string) => void): {
  readonly root: HTMLElement;
  show(people: readonly PersonHit[]): void;
} {
  const root = element('section', { class: 'search-people', 'aria-label': 'People', hidden: '' });
  const heading = element('h3', {}, 'People');
  function button(person: PersonHit): HTMLElement {
    const count = person.papers.length;
    const go = element(
      'button',
      { type: 'button', class: 'search-anchor' },
      `${person.name} · ${String(count)} ${count === 1 ? 'paper' : 'papers'}`,
    );
    go.addEventListener('click', () => {
      choose(person.name);
    });
    return go;
  }
  return {
    root,
    show(people) {
      root.hidden = people.length === 0;
      const rest = people.slice(FIRST);
      const row = element(
        'div',
        { class: 'search-anchors' },
        ...people.slice(0, FIRST).map(button),
      );
      if (rest.length > 0) {
        const more = element(
          'button',
          { type: 'button', class: 'search-anchor' },
          `${String(rest.length)} more`,
        );
        more.addEventListener('click', () => {
          const added = rest.map(button);
          more.replaceWith(...added);
          added[0]?.focus();
        });
        row.append(more);
      }
      root.replaceChildren(heading, row);
    },
  };
}
