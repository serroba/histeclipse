/**
 * A kind's fossils as their museums photograph them, on its card (#1664): each photo with the
 * museum that holds it, its catalogue number, who took it and under what licence, and its record
 * at GBIF.
 */

import { element } from '../../ui/dom';
import type { LifeMuseums, MuseumSpecimen } from './lifeMuseums';

/** "Yale University Peabody Museum, YPM VP 013153". */
function heldSaid(specimen: MuseumSpecimen): string {
  return specimen.catalogue === null
    ? specimen.holder
    : `${specimen.holder}, ${specimen.catalogue}`;
}

function photoOf(specimen: MuseumSpecimen): HTMLElement {
  const image = element('img', {
    src: specimen.photo,
    alt: `A fossil of ${specimen.of} held at ${heldSaid(specimen)}`,
    loading: 'lazy',
    decoding: 'async',
    referrerpolicy: 'no-referrer',
  });
  return element(
    'figure',
    { class: 'life-museum' },
    element(
      'a',
      { href: specimen.record, target: '_blank', rel: 'noopener', class: 'life-museum-photo' },
      image,
    ),
    element(
      'figcaption',
      {},
      element('em', {}, specimen.of),
      element('span', { class: 'life-museum-held' }, heldSaid(specimen)),
      element(
        'a',
        {
          href: specimen.licenceUrl,
          target: '_blank',
          rel: 'noopener',
          class: 'life-museum-credit',
        },
        specimen.by === specimen.holder ? specimen.licence : `${specimen.by}, ${specimen.licence}`,
      ),
    ),
  );
}

/** A kind's photographed fossils with their museums; null where none is known. */
export function museumPhotos(museums: LifeMuseums | null, name: string): HTMLElement | null {
  const specimens = museums?.names[name] ?? [];
  if (specimens.length === 0) return null;
  return element(
    'section',
    { class: 'life-museums', 'aria-label': `Fossils of ${name} in museums` },
    element('h3', {}, 'In museums'),
    element('div', { class: 'life-museum-row' }, ...specimens.map(photoOf)),
    element(
      'p',
      { class: 'life-note' },
      'Photos of real specimens, as the museums holding them publish them to ',
      element('a', { href: 'https://www.gbif.org', target: '_blank', rel: 'noopener' }, 'GBIF'),
      '; each opens its record there.',
    ),
  );
}
