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
export function elapsed(minutes: number): string {
  const rounded = Math.round(minutes);
  return (
    String(Math.floor(rounded / 60)) +
    'h ' +
    String(rounded % 60).padStart(2, '0') +
    'm after sunset'
  );
}
