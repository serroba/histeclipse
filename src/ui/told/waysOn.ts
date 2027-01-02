/**
 * Where a story told in the view leads on to: each way a button, and what is there. It opens in
 * place, and nothing covers the scene.
 */

import { citedText } from '../citedText';
import { element } from '../dom';
import type { RelatedStep } from '../markerCard';

function go({ label, run }: Pick<RelatedStep, 'label' | 'run'>, className?: string) {
  const button = element(
    'button',
    { type: 'button', ...(className === undefined ? {} : { class: className }) },
    label,
  );
  button.addEventListener('click', run);
  return button;
}

/** The ways most readers take, side by side. */
export function firstWays(steps: readonly RelatedStep[]): HTMLElement[] {
  if (steps.length === 0) return [];
  return [element('div', { class: 'sky-actions' }, ...steps.map((step) => go(step)))];
}

/** The others, folded away under `Where next?`, unless they are `open`. */
export function waysOn(steps: readonly RelatedStep[], open = false): HTMLElement[] {
  if (steps.length === 0) return [];
  return [
    element(
      'details',
      { class: 'told-more', ...(open ? { open: '' } : {}) },
      element('summary', {}, 'Where next?'),
      element(
        'ul',
        { class: 'told-ways' },
        ...steps.map((step) =>
          element(
            'li',
            {},
            go(step, 'heart-link'),
            element('span', {}, ...citedText(step.explain)),
          ),
        ),
      ),
    ),
  ];
}
