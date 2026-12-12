/** One specimen to explore: a photograph of the Berlin fossil and Dundee's scan of a cast. */

import { SOURCES } from '../../sources/registry';
import { element } from '../../ui/dom';
import type { CardModel } from '../../ui/markerCard';
import './specimen.css';

function link(href: string, text: string): HTMLAnchorElement {
  return element('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
}

/** Kept across card refreshes; the external viewer loads only after the reader asks for it. */
export const BERLIN_SPECIMEN: CardModel = {
  label: 'The Berlin Archaeopteryx fossil and a 3D cast',
  caption:
    'The photograph shows the original fossil, MB.Av.101, in Berlin. The 3D scan shows a cast of it, DUNUC 2704, in Dundee; it is not a scan of the original.',
  mount(host) {
    const image = element('img', {
      src: `${import.meta.env.BASE_URL}pictures/feathers/archaeopteryx-berlin.webp`,
      alt: 'The Berlin Archaeopteryx fossil on a pale limestone slab, with feather impressions spreading from both wings and along its long bony tail.',
      width: '740',
      height: '1000',
      loading: 'lazy',
      decoding: 'async',
    });
    const photo = element(
      'figure',
      {},
      image,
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
      image.replaceWith(element('p', {}, 'The fossil photograph could not be loaded.'));
    });
    const button = element('button', { type: 'button' }, 'Explore cast in 3D');
    const viewer = element('div', { class: 'feather-specimen-viewer' }, button);
    const load = () => {
      const frame = element('iframe', {
        src: 'https://sketchfab.com/models/eea4d66eaad34adb80969d9939835d05/embed',
        title: 'Interactive Archaeopteryx fossil cast — University of Dundee',
        allow: 'fullscreen',
        allowfullscreen: '',
        referrerpolicy: 'no-referrer',
        sandbox: 'allow-scripts allow-same-origin allow-pointer-lock',
      });
      viewer.replaceChildren(frame);
      frame.focus();
    };
    button.addEventListener('click', load, { once: true });
    const content = element(
      'section',
      { class: 'feather-specimen' },
      photo,
      element('p', {}, 'Look for the feather impressions around the wings and tail.'),
      viewer,
      element(
        'p',
        { class: 'feather-specimen-credit' },
        '3D cast: ',
        link(SOURCES.dundeeArchaeopteryx.url, 'University of Dundee Museum Collections'),
        ', ',
        link('https://creativecommons.org/publicdomain/zero/1.0/', 'CC0'),
        '. ',
        link(SOURCES.dundeeArchaeopteryx.url, 'Open the model on Sketchfab'),
        ' if the viewer is unavailable.',
      ),
    );
    host.append(content);
    return () => {
      button.removeEventListener('click', load);
      content.remove();
    };
  },
};
