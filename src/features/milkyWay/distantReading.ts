/**
 * What the far view tells of a distant galaxy or quasar (`distantNames.ts`): its redshift, when its
 * light left, and how far away it was then and is now; and whose measurements they are.
 */

import type { loadLandmarks } from '../../data/scientificSources';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { REVISED_REDSHIFTS, REVISION_SOURCE } from './distantRevisions';
import { webbSeen } from './webbSeen';
import './distantReading.css';

export type Landmarks = Awaited<ReturnType<typeof loadLandmarks>>;
export type Landmark = Landmarks['records'][number];

/** A distance as a bar, `limit` the longest. */
function distance(label: string, gly: number, limit: number): HTMLElement {
  return element(
    'div',
    { class: 'galaxy-distance' },
    element('div', {}, label, element('strong', {}, gly.toFixed(1))),
    element('meter', { min: '0', max: String(limit), value: String(gly), 'aria-hidden': 'true' }),
  );
}

function reference(href: string, text: string) {
  return element('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
}

/** The universe's age when the light left, in the unit that reads best. */
function leftAt(ageGyr: number): string {
  return ageGyr < 1
    ? String(Math.round(ageGyr * 1000)) + ' million years'
    : ageGyr.toFixed(1) + ' billion years';
}

/** A later reading of the same spectrum, when there is one (#1952). */
function revision(item: Landmark) {
  const z = REVISED_REDSHIFTS[item.id];
  if (z === undefined) return [];
  return [
    element(
      'p',
      {},
      'Read from where its light cuts off, the Lyman break, a redshift is less certain than from lines: dense gas around the galaxy can push it too high. A 2026 preprint finds emission lines in the same spectrum, mostly carbon’s C III], and reads z = ' +
        String(z) +
        ' instead. ',
      reference(REVISION_SOURCE, 'Lines (preprint) ↗'),
    ),
  ];
}

/** What is known of `item`, with the paper its place is from. One scale for `all` keeps their
 * distances comparable. `follow` goes to watch its light come to us. */
export function distantReading(
  item: Landmark,
  source: string,
  all: readonly Landmark[],
  follow?: (item: Landmark) => void,
): HTMLElement {
  const way = element('button', { type: 'button' }, 'Follow its light to us');
  way.onclick = () => {
    follow?.(item);
  };
  const farthest = Math.max(...all.map(({ comovingGly }) => comovingGly));
  return element(
    'div',
    { class: 'distant-reading' },
    element('strong', {}, item.name + ' · z = ' + String(item.redshift)),
    ...webbSeen(item.id),
    element(
      'p',
      {},
      'Its light left when the universe was about ' +
        leftAt(item.ageGyr) +
        ' old and travelled for about ' +
        item.lookbackGyr.toFixed(1) +
        ' billion years.',
    ),
    element(
      'figure',
      {},
      element('figcaption', {}, 'How far away, in billion light-years, in the Planck model'),
      distance('When the light left', item.emissionGly, farthest),
      distance('The same region today', item.comovingGly, farthest),
    ),
    element(
      'p',
      {},
      'Space expanded while the light travelled. We can work out how far away that region is today, but not see how it looks now.',
    ),
    ...(follow ? [element('div', { class: 'sky-actions' }, way)] : []),
    ...revision(item),
    reference(item.reference, 'Observation ↗'),
    ' · ',
    reference(source, 'Sky position ↗'),
  );
}

/** The model the distances are worked out with, and whom the redshifts are from. */
export function catalogueCredit(data: Landmarks): HTMLElement {
  return element(
    'details',
    { class: 'distant-credit' },
    element('summary', {}, 'Model and credits'),
    element('p', {}, data.model),
    element('p', {}, data.changes),
    citedParagraph(data.credit),
    element('p', {}, 'Accessed ', data.accessed, ' · Licence · ', data.licence),
  );
}
