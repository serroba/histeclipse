/**
 * The name of a thing told of in the corner, which stays in reach while the rest is read: how old
 * it is, the way to put it away, and, where deep time was held for it, to play on.
 */

import { element } from '../dom';
import type { RelatedStep } from '../markerCard';
import type { Thing } from './things';

interface Named {
  readonly corner: HTMLElement;
  readonly thing: Thing;
  readonly title: string;
  /** Puts it away for good. One the camera is on folds to its name instead. */
  readonly put: () => void;
  /** Folds its story away, or opens it again. */
  readonly open: (wanted: boolean) => void;
  /** Plays on from where deep time was held, if it was. */
  readonly playOn: (() => void) | undefined;
}

/** From a step within its story, the way back to where it was opened. */
function wayBack(step: RelatedStep | undefined): HTMLElement[] {
  if (step === undefined) return [];
  const back = element('button', { type: 'button', class: 'heart-link thing-back' }, step.label);
  back.addEventListener('click', step.run);
  return [back];
}

export function thingName({ corner, thing, title, put, open, playOn }: Named): HTMLElement {
  const stays = thing.stays === true;
  const card = 'card' in thing ? thing.card : undefined;
  const age = card?.fossilAge;
  const away = element('button', { type: 'button', class: 'thing-put' });
  const say = (): void => {
    const shown = corner.hasAttribute('data-open');
    away.textContent = stays ? (shown ? '–' : '+') : '×';
    away.setAttribute('aria-label', shown ? 'Put away' : `About ${title}`);
    if (stays) away.setAttribute('aria-expanded', String(shown));
  };
  const fold = (wanted: boolean): void => {
    if (!stays) {
      put();
      return;
    }
    open(wanted);
    say();
  };
  away.addEventListener('click', () => {
    fold(!corner.hasAttribute('data-open'));
  });
  say();
  const resume = element('button', { type: 'button', class: 'thing-resume' }, 'Resume');
  resume.addEventListener('click', () => {
    resume.remove();
    fold(false);
    playOn?.();
  });
  return element(
    'header',
    { class: 'thing-name' },
    element(
      'div',
      {},
      ...wayBack(card?.related?.find(({ back }) => back)),
      element('h3', { tabindex: '-1' }, title),
      ...(age === undefined ? [] : [element('small', { class: 'thing-age' }, age)]),
    ),
    ...(playOn === undefined ? [] : [resume]),
    away,
  );
}
