/**
 * A telescope's picture where it is told of: enlarged in its own frame, with nothing opened over
 * the view, and its credit and licence under it. The archive's page stands in for a missing copy.
 */

import { element } from './dom';
import './exposure.css';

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

export function credited(
  source: Exposure,
  image: HTMLImageElement,
  ...parts: HTMLElement[]
): HTMLElement {
  const credit = element(
    'figcaption',
    {},
    link(source.page, source.credit),
    ' · ',
    link(licence, 'CC BY 4.0'),
  );
  const figure = element('figure', { class: 'exposure' }, ...parts, credit);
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
  const toggle = element('button', { type: 'button' }, 'Enlarge');
  toggle.onclick = () => {
    zoom(0.5, 0.5);
  };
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
