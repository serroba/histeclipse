import { element } from '../../ui/dom';
export function menu(
  label: string,
  choices: readonly (readonly [string, string])[],
): HTMLSelectElement {
  return element(
    'select',
    { 'aria-label': label },
    ...choices.map(([value, name]) => element('option', { value }, name)),
  );
}
