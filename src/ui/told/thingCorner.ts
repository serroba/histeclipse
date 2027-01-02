/**
 * The corner where a thing is told of (`things.ts`): at the lower left of the view, and on a phone
 * across its foot, in the place of the year's bar until it is put away. Deep time waits while a
 * thing is read, and plays on from there when asked to.
 */

import { element } from '../dom';
import { thingName } from './thingName';
import { thingStory, type DrawnModel } from './thingStory';
import type { Thing } from './things';
// The corner looks and lies as it does in the Galaxy and beyond it.
import './corner.css';
import './story.css';
import './told.css';
import './things.css';

const titleOf = (thing: Thing | null): string | null =>
  thing === null ? null : 'card' in thing ? thing.card.title : thing.title;

/** What the corner keeps of the story it held, when the same one is told again. */
function left(corner: HTMLElement, again: boolean) {
  return {
    scrolled: again ? corner.scrollTop : 0,
    open: again && corner.querySelector('.thing-more[open]') !== null,
    // What is told replaces the button that asked for it: the reader's place moves to its name.
    within: corner.contains(document.activeElement),
  };
}

/** What is told of it: a card's story, or a list of its own. */
function storyOf(thing: Thing, before: { open: boolean; drawn: DrawnModel | null }) {
  return 'card' in thing
    ? thingStory(thing.card, { ...before, inSight: thing.inSight ?? 1 })
    : { body: thing.body, drawn: null };
}

const emptyCorner = (): HTMLElement =>
  element('section', {
    class: 'sky-notes place-notes thing-notes',
    'aria-label': 'This thing',
    'data-testid': 'thing',
    'data-open': '',
  });

/** A story under its name. */
const framed = (title: string, name: HTMLElement, body: readonly HTMLElement[]): HTMLElement =>
  element(
    'section',
    { class: 'heart-story thing-story', 'aria-label': title },
    name,
    element('div', { class: 'heart-body' }, ...body),
  );

/** Whether the reader was at something that what is told has since hidden, such as a layer's panel. */
function lostPlace(at: Element | null): boolean {
  return at !== null && at !== document.body && !at.checkVisibility();
}

/**
 * Escape puts away what is told in `corner`, as its button does. A menu elsewhere on the page, or
 * a dialog over the view, has the key first.
 */
function onEscape(container: HTMLElement, corner: HTMLElement) {
  return (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    const { target } = event;
    const here = target === document.body || (target instanceof Node && container.contains(target));
    const shown = corner.hasAttribute('data-open') && corner.checkVisibility();
    if (!here || !shown || document.querySelector('dialog[open]') !== null) return;
    event.preventDefault();
    const put = corner.querySelector<HTMLElement>('.thing-put');
    // Folded to its name, its button is what is left of it to be at.
    if (corner.contains(document.activeElement)) put?.focus({ preventScroll: true });
    put?.click();
  };
}

/** `put` is told of a thing put away for good. `hold`: see `mountThings`. */
export function thingCorner(
  container: HTMLElement,
  put: (thing: Thing) => void,
  hold?: () => (() => void) | undefined,
): (thing: Thing | null) => void {
  const corner = emptyCorner();
  let now: Thing | null = null;
  let drawn: DrawnModel | null = null;
  /** Plays on from where deep time was held for the thing told of. */
  let playOn: (() => void) | undefined;

  /** The room it takes is the layout's to give (`shell/layout.ts`). */
  function resized(): void {
    container.dispatchEvent(new Event('science-resize', { bubbles: true }));
  }

  const escaped = onEscape(container, corner);

  // More opened in it takes more room.
  corner.addEventListener('toggle', resized, true);

  function gone(): void {
    if (now === null) return;
    now = null;
    playOn = undefined;
    drawn?.stop();
    drawn = null;
    corner.remove();
    document.removeEventListener('keydown', escaped);
    resized();
  }

  function named(thing: Thing, title: string): HTMLElement {
    // Kept here: putting the thing away forgets it before it is played.
    const play = playOn;
    const playing =
      play &&
      ((): void => {
        playOn = undefined;
        play();
      });
    return thingName({
      corner,
      thing,
      title,
      playOn: playing,
      put: () => {
        put(thing);
      },
      open: (wanted) => {
        corner.toggleAttribute('data-open', wanted);
        resized();
      },
    });
  }

  return (thing) => {
    if (thing === null) {
      gone();
      return;
    }
    if (thing === now) return;
    const title = titleOf(thing) ?? '';
    // A step within its story keeps the corner as it is, and starts at its own top.
    const same = now?.key === thing.key;
    const { scrolled, open, within } = left(corner, same && titleOf(now) === title);
    if (!same) {
      playOn = hold?.();
      if (thing.quiet !== true) corner.toggleAttribute('data-open', true);
    }
    now = thing;
    const at = document.activeElement;
    const told = storyOf(thing, { open, drawn });
    if (told.drawn !== drawn) drawn?.stop();
    drawn = told.drawn;
    corner.replaceChildren(framed(title, named(thing, title), told.body));
    if (!corner.isConnected) {
      container.append(corner);
      document.addEventListener('keydown', escaped);
    }
    corner.scrollTop = scrolled;
    if (within || lostPlace(at))
      corner.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true });
    resized();
  };
}
