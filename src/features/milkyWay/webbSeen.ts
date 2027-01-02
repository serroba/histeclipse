/**
 * What Webb saw of a galaxy it found, told where the galaxy is in the sky. Folded under its name:
 * open on a wide screen, a tap away on a phone. The picture loads once it is open.
 */

import { WEBB_GALAXIES } from '../../data/webbGalaxies';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { webbPicture, webbStudy } from '../../ui/webbPicture';
import './webbSeen.css';

/** Nothing for a galaxy or quasar the site has no picture of Webb's for. */
export function webbSeen(id: string): HTMLElement[] {
  const item = WEBB_GALAXIES.find((each) => each.id === id);
  if (item === undefined) return [];
  const seen = element('div', { class: 'webb-seen' });
  const fold = element(
    'details',
    { class: 'told-more' },
    element('summary', {}, 'What Webb saw'),
    seen,
  );
  const tell = () => {
    if (!fold.open || seen.hasChildNodes()) return;
    seen.append(
      webbPicture(item),
      citedParagraph(item.story),
      citedParagraph(webbStudy(item) + ' · Age from [Planck](planck2018Cosmology).'),
    );
  };
  fold.addEventListener('toggle', tell);
  fold.open = window.matchMedia('(width > 740px)').matches;
  tell();
  return [fold];
}
