/** Load the small catalogue index with the explanations, only when Sources is needed. */
import datasets from 'virtual:catalogue-links';

import { element } from './dom';

export { WHYS, CITATIONS, citation } from '../sources/content';

/** A shared source can describe several datasets, even when only one is on the map. */
export function datasetLinks(sources: readonly string[]): HTMLElement[] {
  const related = datasets.filter((dataset) => dataset.sources.some((id) => sources.includes(id)));
  if (related.length === 0) return [];
  const links = related.map(({ id, title }) =>
    element(
      'p',
      {},
      element(
        'a',
        { href: `./data/#${encodeURIComponent(id)}` },
        title === id ? id : `${title} (${id})`,
      ),
    ),
  );
  const attrs = { class: 'why-section why-pages' };
  if (links.length > 3) {
    return [
      element(
        'details',
        attrs,
        element('summary', {}, `Related datasets (${String(links.length)})`),
        ...links,
      ),
    ];
  }
  return [element('section', attrs, element('h3', {}, 'Related datasets'), ...links)];
}

export function pages(): HTMLElement {
  return element(
    'p',
    { class: 'why-pages' },
    element('a', { href: './explore/' }, 'Explore Earth and sky through time'),
    ' · ',
    element('a', { href: './library/' }, 'Library'),
    ' · ',
    element('a', { href: './references/' }, 'Research references'),
    ' · ',
    element('a', { href: './eclipses/' }, 'Eclipse records'),
    ' · ',
    element('a', { href: './data/' }, 'Data catalogue'),
  );
}
