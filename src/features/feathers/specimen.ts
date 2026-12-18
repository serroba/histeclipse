/** One specimen to explore: a photograph of the Berlin fossil and Dundee's scan of a cast. */

import { sourceImage } from '../../ui/sourceImage';
import { SOURCES } from '../../sources/registry';
import { element } from '../../ui/dom';
import type { CardModel } from '../../ui/markerCard';
import './specimen.css';

function link(href: string, text: string): HTMLAnchorElement {
  return element('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
}

/** Kept across card refreshes; the museum’s own viewer opens in a separate tab. */
export const BERLIN_SPECIMEN: CardModel = {
  label: 'The Berlin Archaeopteryx fossil and a 3D cast',
  caption:
    'The photograph shows the original fossil, MB.Av.101, in Berlin. The 3D scan shows a cast of it, DUNUC 2704, in Dundee; it is not a scan of the original.',
  mount(host) {
    // This specimen includes links: expose them rather than treating the whole box as an image.
    host.setAttribute('role', 'group');
    const image = element('img', {
      src: `${import.meta.env.BASE_URL}pictures/feathers/archaeopteryx-berlin.webp`,
      alt: 'The Berlin Archaeopteryx fossil on a pale limestone slab, with feather impressions spreading from both wings and along its long bony tail.',
      width: '740',
      height: '1000',
      loading: 'lazy',
      decoding: 'async',
    });
    const preview = sourceImage(image, {
      page: SOURCES.archaeopteryxBerlinPhoto.url,
      credit: 'H. Raab, CC BY-SA 3.0, via Wikimedia Commons',
    });
    const photo = element(
      'figure',
      {},
      preview,
      element(
        'figcaption',
        {},
        'Photo: ',
        link(SOURCES.archaeopteryxBerlinPhoto.url, 'H. Raab, via Wikimedia Commons'),
        ', ',
        link('https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY-SA 3.0'),
        '; resized and converted to WebP.',
      ),
    );
    // Keep the fossil's evidence and credits available if the image cannot be loaded.
    image.addEventListener('error', () => {
      preview.replaceWith(element('p', {}, 'The fossil photograph could not be loaded.'));
    });
    const content = element(
      'section',
      { class: 'feather-specimen' },
      photo,
      element('p', {}, 'Look for the feather impressions around the wings and tail.'),
      element(
        'p',
        { class: 'feather-specimen-viewer' },
        link(SOURCES.dundeeArchaeopteryx.url, 'Explore cast in 3D (opens a new tab)'),
      ),
      element(
        'p',
        { class: 'feather-specimen-credit' },
        '3D cast: ',
        link(SOURCES.dundeeArchaeopteryx.url, 'University of Dundee Museum Collections'),
        ', ',
        link('https://creativecommons.org/publicdomain/zero/1.0/', 'CC0'),
        '.',
      ),
    );
    host.append(content);
    return () => {
      content.remove();
    };
  },
};
