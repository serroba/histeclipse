/**
 * The corner where a thing is told of (`things.ts`): at the lower left of the view, and on a phone
 * across its foot, in the place of the year's bar until it is put away.
 */

import { element } from '../dom';
import { thingStory } from './thingStory';
import type { Thing } from './things';
// The corner looks and lies as it does in the Galaxy and beyond it.
import './corner.css';
import './story.css';
import './told.css';
import './things.css';

/** `put` is told of a thing put away for good. */
export function thingCorner(
  container: HTMLElement,
  put: (thing: Thing) => void,
): (thing: Thing | null) => void {
  const corner = element('section', {
    class: 'sky-notes place-notes thing-notes',
    'aria-label': 'This thing',
    'data-testid': 'thing',
  });
  let now: Thing | null = null;
  let stop: (() => void) | null = null;

  /** The room it takes is the layout's to give (`shell/layout.ts`). */
  function resized(): void {
    container.dispatchEvent(new Event('science-resize', { bubbles: true }));
  }

  // More opened in it takes more room.
  corner.addEventListener('toggle', resized, true);

  function open(wanted: boolean): void {
    corner.toggleAttribute('data-open', wanted);
    resized();
  }

  function header(thing: Thing, title: string): HTMLElement {
    const name = element('h3', {}, title);
    const button = element('button', { type: 'button', class: 'thing-put' });
    const say = (): void => {
      const shown = corner.hasAttribute('data-open');
      button.textContent = thing.stays === true ? (shown ? '–' : '+') : '×';
      button.setAttribute('aria-label', shown ? 'Put away' : `About ${title}`);
      if (thing.stays === true) button.setAttribute('aria-expanded', String(shown));
    };
    button.addEventListener('click', () => {
      if (thing.stays !== true) {
        put(thing);
        return;
      }
      open(!corner.hasAttribute('data-open'));
      say();
    });
    say();
    return element('header', { class: 'thing-name' }, name, button);
  }

  return (thing) => {
    if (thing === null) {
      if (now === null) return;
      now = null;
      stop?.();
      stop = null;
      corner.remove();
      resized();
      return;
    }
    if (thing === now) return;
    const same = now?.key === thing.key;
    const scrolled = same ? corner.scrollTop : 0;
    const more = same && corner.querySelector('.thing-more[open]') !== null;
    now = thing;
    stop?.();
    const title = 'card' in thing ? thing.card.title : thing.title;
    const told = 'card' in thing ? thingStory(thing.card, more) : { body: thing.body, stop: null };
    stop = told.stop;
    if (!same) corner.toggleAttribute('data-open', true);
    corner.replaceChildren(
      element(
        'section',
        { class: 'heart-story thing-story', 'aria-label': title },
        header(thing, title),
        element('div', { class: 'heart-body' }, ...told.body),
      ),
    );
    if (!corner.isConnected) container.append(corner);
    corner.scrollTop = scrolled;
    resized();
  };
}
