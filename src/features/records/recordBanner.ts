import { element } from '../../ui/dom';

export function recordBanner(): {
  text: HTMLElement;
  mark: HTMLElement;
  back: HTMLButtonElement;
  close: HTMLButtonElement;
  banner: HTMLElement;
} {
  const text = element('span', { class: 'tablet-record-text' });
  const mark = element('span', { class: 'tablet-mark' });
  const back = element(
    'button',
    { type: 'button', class: 'tablet-record-back' },
    'Back to the tablet',
  );
  const close = element(
    'button',
    { type: 'button', class: 'tablet-record-close', 'aria-label': 'Stop pointing out the record' },
    '×',
  );
  const banner = element(
    'div',
    { class: 'tablet-record', 'data-testid': 'tablet-record', hidden: '' },
    element('p', {}, text, ' ', mark),
    element('div', { class: 'tablet-record-actions' }, back, close),
  );

  return { text, mark, back, close, banner };
}
