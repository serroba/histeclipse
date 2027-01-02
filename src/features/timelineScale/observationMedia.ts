import { element } from '../../ui/dom';
import { SOURCES } from '../../sources/registry';
import { credited, link } from '../../ui/exposure';

export function action(label: string, run: () => void): HTMLButtonElement {
  const button = element('button', { type: 'button' }, label);
  button.onclick = run;
  return button;
}

// ESA/Hubble opo0652a is a five-column contact sheet. Each column shows
// one host at two epochs. Keep the image intact and slide it behind a crop.
export function supernovae(): HTMLElement {
  const source = {
    file: 'hubble/opo0652a.jpg',
    archive: 'ESA/Hubble',
    page: SOURCES.esaHubblePictures.url + 'opo0652a/',
    credit: 'NASA, ESA, and A. Riess (STScI)',
    alt: 'Five galaxies imaged by Hubble, each with and without a bright supernova.',
  };
  const image = element('img', { alt: source.alt });
  let column = 0,
    burst = true;
  const count = element('span', { 'aria-live': 'polite' });
  const previous = action('‹', () => {
    show((column + 4) % 5, burst);
  });
  const next = action('›', () => {
    show((column + 1) % 5, burst);
  });
  previous.setAttribute('aria-label', 'Previous galaxy');
  next.setAttribute('aria-label', 'Next galaxy');
  const on = action('With supernova', () => {
    show(column, true);
  });
  const off = action('Host only', () => {
    show(column, false);
  });
  const crop = element('div', { class: 'burst-crop' }, image);
  function show(n: number, lit: boolean) {
    column = n;
    burst = lit;
    count.textContent = 'Galaxy ' + String(n + 1) + ' of 5';
    on.setAttribute('aria-pressed', String(lit));
    off.setAttribute('aria-pressed', String(!lit));
    image.style.transform = 'translate(' + String(-20 * n) + '%, ' + (lit ? '0' : '-50') + '%)';
    image.alt =
      'Hubble galaxy ' +
      String(n + 1) +
      (lit ? ' with its supernova visible.' : ' with only the host visible.');
  }
  show(0, true);
  return credited(
    source,
    image,
    crop,
    element('div', { class: 'exposure-controls' }, previous, count, next),
    element('div', { class: 'exposure-controls' }, on, off),
    link(source.page, 'All five pairs at ESA/Hubble ↗'),
  );
}
