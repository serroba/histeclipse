/**
 * A kind's fossils as their museums photograph them, on its card (#1664): each photo with the
 * museum that holds it, where that museum is, its catalogue number, who took it and under what
 * licence. The photo opens the specimen's own page at its museum where the museum publishes one,
 * and its record at GBIF otherwise; with a museum's page, the GBIF record stays one link away.
 */

import { element } from '../../ui/dom';
import type { LifeMuseums, MuseumPlace, MuseumSpecimen } from './lifeMuseums';

/**
 * Plain names for the museums whose names GBIF gives with an acronym or a code (#1833): the data
 * keeps GBIF's name, which keys each museum's place; the card says this one.
 */
const PLAIN_NAMES: Readonly<Record<string, string>> = {
  "MNHN - Museum national d'Histoire naturelle": 'Muséum national d’Histoire naturelle',
  'The Non-vertebrate Paleontology Laboratory, Jackson School Museum of Earth History, University of Texas at Austin':
    'Jackson School Museum of Earth History, University of Texas at Austin',
  'University of New Mexico Paleontology Collections (UNMP)':
    'University of New Mexico Paleontology Collections',
};

/** The museum's name as the card says it. */
export function museumName(holder: string): string {
  return PLAIN_NAMES[holder] ?? holder;
}

/** "Yale University Peabody Museum, YPM VP 013153". */
function heldSaid(specimen: MuseumSpecimen): string {
  const name = museumName(specimen.holder);
  return specimen.catalogue === null ? name : `${name}, ${specimen.catalogue}`;
}

const countries = new Intl.DisplayNames(['en'], { type: 'region' });

/** "New Haven, United States"; null where GBIF knows neither. */
function placeSaid(place: MuseumPlace | undefined): string | null {
  const code = place?.country ?? null;
  const country = code === null ? null : (countries.of(code) ?? code);
  const said = [place?.city ?? null, country].filter((part) => part !== null);
  return said.length === 0 ? null : said.join(', ');
}

/** The museum's name, linked to its home page where GBIF has one; then its catalogue number. */
function heldPart(specimen: MuseumSpecimen, place: MuseumPlace | undefined): HTMLElement {
  const homepage = place?.homepage ?? null;
  const said = museumName(specimen.holder);
  const name =
    homepage === null
      ? said
      : element('a', { href: homepage, target: '_blank', rel: 'noopener' }, said);
  return element(
    'span',
    { class: 'life-museum-held' },
    name,
    specimen.catalogue === null ? '' : `, ${specimen.catalogue}`,
  );
}

function photoOf(specimen: MuseumSpecimen, place: MuseumPlace | undefined): HTMLElement {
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
      {
        href: specimen.source ?? specimen.record,
        target: '_blank',
        rel: 'noopener',
        class: 'life-museum-photo',
        title:
          specimen.source === undefined
            ? 'Its record at GBIF'
            : `Its page at ${museumName(specimen.holder)}`,
      },
      image,
    ),
    element(
      'figcaption',
      {},
      element('em', {}, specimen.of),
      heldPart(specimen, place),
      ...[placeSaid(place)]
        .filter((said) => said !== null)
        .map((said) => element('span', { class: 'life-museum-place' }, said)),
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
      ...(specimen.source === undefined
        ? []
        : [
            element(
              'a',
              {
                href: specimen.record,
                target: '_blank',
                rel: 'noopener',
                class: 'life-museum-record',
              },
              'GBIF record',
            ),
          ]),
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
    element(
      'div',
      { class: 'life-museum-row' },
      ...specimens.map((specimen) => photoOf(specimen, museums?.museums?.[specimen.holder])),
    ),
    element(
      'p',
      { class: 'life-note' },
      'Photos of real specimens, as the museums holding them publish them to ',
      element('a', { href: 'https://www.gbif.org', target: '_blank', rel: 'noopener' }, 'GBIF'),
      '; each opens its page at the museum, or its record at GBIF.',
    ),
  );
}
