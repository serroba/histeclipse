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

/** A way with what is there under it, if it says so. */
function explained(step: RelatedStep): HTMLElement {
  if (step.explain === '') return go(step);
  return element(
    'div',
    { class: 'told-way' },
    go(step),
    element('span', {}, ...citedText(step.explain)),
  );
}

/** The ways most readers take, side by side: what is there stands under each if they are `told`. */
export function firstWays(steps: readonly RelatedStep[], told = false): HTMLElement[] {
  if (steps.length === 0) return [];
  const way = told ? explained : go;
  return [element('div', { class: 'sky-actions' }, ...steps.map((step) => way(step)))];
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
