import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { cardPicture } from '../../ui/markerCard';
import { sourceLink } from '../../ui/sourceImage';
import { CENTRAL_BLACK_HOLES } from './centralBlackHoles';
import { estimatesList } from './estimates';
import { nearbyPicture, nearbyPictureLicence } from './nearbyPictures';
import { type Neighbour, RC3 } from './neighbours';
import './neighbourCard.css';

function distance(item: Neighbour): string {
  // The Clouds are close enough to give the uncertainty in individual light-years.
  const nearby = item.distanceMly < 1;
  // Round both numbers to the same place, keeping two significant digits of uncertainty.
  const step = 10 ** (Math.floor(Math.log10(item.uncertaintyMly)) - 1);
  const format = (mly: number): string =>
    (Math.round(mly / step) * step * (nearby ? 1_000_000 : 1)).toLocaleString('en-US', {
      maximumFractionDigits: nearby ? 0 : 4,
    });
  return `${format(item.distanceMly)} ± ${format(item.uncertaintyMly)} ${nearby ? '' : 'million '}light-years away`;
}

/** What is known of the black hole at its centre, for the galaxies whose story is told. */
function centralBlackHole(id: string): readonly HTMLElement[] {
  const hole = CENTRAL_BLACK_HOLES[id];
  if (hole === undefined) return [];
  return [
    element(
      'section',
      { class: 'neighbour-black-hole', 'aria-label': 'Its black hole' },
      element('p', { class: 'neighbour-question' }, hole.question),
      element('p', {}, ...citedText(hole.story)),
      estimatesList(hole.mass),
      element('p', {}, ...citedText(hole.reading)),
      element('p', {}, ...citedText(hole.size)),
      element('p', {}, element('strong', {}, 'Try it: '), hole.tryIt),
    ),
  ];
}

/** A selection within the zoom view, with anything `more` there is to show of it. Only an explicit
 * click on a photo enlarges it. */
export function neighbourCard(item: Neighbour, ...more: readonly HTMLElement[]): HTMLElement {
  const picture = cardPicture(nearbyPicture(item.id));
  picture[0]
    ?.querySelector('figcaption')
    ?.append(' · ', sourceLink(nearbyPictureLicence.href, nearbyPictureLicence.label));
  const diameter = (item.diameterKly * 1000).toLocaleString('en-US', {
    maximumSignificantDigits: 2,
  });
  return element(
    'div',
    { class: 'neighbour-card' },
    element('p', { class: 'neighbour-type' }, item.type, ' · ', item.group),
    element('strong', {}, distance(item)),
    ...picture,
    element('p', {}, item.detail, ' ', sourceLink(item.source, 'Read more ↗')),
    ...centralBlackHole(item.id),
    ...more,
    element('p', {}, `About ${diameter} light-years across in visible light.`),
    element(
      'details',
      {},
      element('summary', {}, 'Measurements and sources'),
      element('p', {}, sourceLink(item.distanceSource, 'Distance estimate ↗'), ' · ', item.method),
      element(
        'p',
        {},
        'A nearby galaxy’s own motion affects its redshift, making distance hard to infer from redshift alone. Group boundaries are approximate.',
      ),
      element(
        'p',
        {},
        sourceLink(RC3, 'RC3 catalogue ↗'),
        ` · Sky position (J2000) at right ascension ${item.ra.toFixed(3)}°, declination ${item.dec.toFixed(3)}°. The diameter uses a fixed brightness in blue light along the longest projected axis. The galaxy fades beyond it.`,
      ),
    ),
  );
}
