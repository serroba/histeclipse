import { element } from '../../ui/dom';
import { SOURCES } from '../../sources/registry';

export function action(label: string, run: () => void): HTMLButtonElement {
  const button = element('button', { type: 'button' }, label);
  button.onclick = run;
  return button;
}

export function link(href: string, label: string): HTMLAnchorElement {
  return element('a', { href, target: '_blank', rel: 'noopener noreferrer' }, label);
}

export const licence = 'https://creativecommons.org/licenses/by/4.0/';

export interface Exposure {
  file: string;
  credit: string;
  page: string;
  alt: string;
  archive: string;
}

function credited(source: Exposure, image: HTMLImageElement, ...parts: HTMLElement[]) {
  const credit = element(
    'figcaption',
    {},
    link(source.page, source.credit),
    ' · ',
    link(licence, 'CC BY 4.0'),
  );
  const figure = element('figure', {}, ...parts, credit);
  image.onerror = () => {
    figure.replaceChildren(link(source.page, 'Open the image at ' + source.archive + ' ↗'), credit);
  };
  image.src = import.meta.env.BASE_URL + 'pictures/' + source.file;
  return figure;
}

// A tap puts the chosen detail at the centre of the scrollable viewport.
// Native scrolling works by touch, trackpad and arrow keys.
export function photo(source: Exposure): HTMLElement {
  const image = element('img', { alt: source.alt, draggable: 'false' });
  const viewport = element(
    'div',
    { class: 'exposure-view', tabindex: '0', role: 'group', 'aria-label': source.alt },
    image,
  );
  const toggle = action('Enlarge', () => {
    zoom(0.5, 0.5);
  });
  const original = link(source.page, 'Original ↗');
  function zoom(u: number, v: number) {
    const close = viewport.toggleAttribute('data-close');
    toggle.textContent = close ? 'Fit image' : 'Enlarge';
    viewport.scrollLeft = close ? u * viewport.scrollWidth - viewport.clientWidth / 2 : 0;
    viewport.scrollTop = close ? v * viewport.scrollHeight - viewport.clientHeight / 2 : 0;
  }
  image.onclick = (e) => {
    const r = image.getBoundingClientRect();
    zoom((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };
  return credited(
    source,
    image,
    viewport,
    element('div', { class: 'exposure-controls' }, toggle, original),
  );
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
