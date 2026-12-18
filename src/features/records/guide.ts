import { element } from '../../ui/dom';
export interface Chapter {
  readonly slug: string;
  readonly title: string;
  readonly next: string;
  content(): HTMLElement;
}

export function action(label: string, run: () => void): HTMLButtonElement {
  const button = element('button', { type: 'button' }, label);
  button.addEventListener('click', run);
  return button;
}
