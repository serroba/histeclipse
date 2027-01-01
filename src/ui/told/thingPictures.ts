/**
 * The pictures a telescope took, in its story: a strip of small ones, and the one picked shown
 * under it, with what it shows, whose it is and its licence. Asked for only once it is picked.
 */

import { element } from '../dom';
import type { CardPictures } from '../pictureStrip';
import { sourceLink } from '../sourceImage';
import '../pictureStrip.css';

type Picture = CardPictures['pictures'][number];

function outward(href: string, label: string): HTMLAnchorElement {
  return element('a', { href, target: '_blank', rel: 'noopener noreferrer' }, label);
}

function larger(content: CardPictures, picture: Picture): readonly HTMLElement[] {
  return [
    sourceLink(
      picture.large,
      element('img', {
        src: picture.large,
        alt: picture.alt,
        width: String(picture.width),
        height: String(picture.height),
      }),
    ),
    element(
      'figcaption',
      {},
      element('strong', {}, picture.title),
      element('p', {}, picture.about),
      element(
        'p',
        { class: 'picture-view-credit' },
        `Picture: ${picture.credit}. Released ${picture.released} by `,
        outward(picture.page, content.source),
        ' under ',
        outward(content.licenceUrl, content.licence),
        '; made smaller here.',
      ),
    ),
  ];
}

export function thingPictures(content: CardPictures): HTMLElement {
  const shown = element('figure', { class: 'thing-picture', 'aria-live': 'polite', hidden: '' });
  const buttons = content.pictures.map((picture) => {
    const button = element(
      'button',
      { type: 'button', 'aria-pressed': 'false', 'aria-label': picture.title },
      // Named by its button: the square itself says nothing more.
      element('img', { src: picture.thumb, alt: '', width: '96', height: '96', loading: 'lazy' }),
    );
    button.addEventListener('click', () => {
      const wanted = button.getAttribute('aria-pressed') !== 'true';
      for (const each of buttons)
        each.setAttribute('aria-pressed', String(each === button && wanted));
      shown.hidden = !wanted;
      shown.replaceChildren(...(wanted ? larger(content, picture) : []));
      // The corner takes more room while one is shown.
      shown.dispatchEvent(new Event('science-resize', { bubbles: true }));
      if (wanted) shown.scrollIntoView({ block: 'nearest' });
    });
    return button;
  });
  return element(
    'section',
    { class: 'picture-strip thing-pictures', 'aria-label': content.heading },
    element('p', { class: 'picture-strip-title', 'aria-hidden': 'true' }, content.heading),
    element('ul', {}, ...buttons.map((button) => element('li', {}, button))),
    shown,
    element(
      'p',
      { class: 'picture-strip-credit' },
      `${content.source}, `,
      outward(content.licenceUrl, content.licence),
      '.',
    ),
  );
}
