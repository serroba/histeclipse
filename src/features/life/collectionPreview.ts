import { galleryHits } from '../../ui/fossilGallery';
import { sydneyGallery } from '../../ui/sydneyGallery';
import { dinosaurDisplays } from '../../ui/sydneyDinosaurs';
import { AustralianFossilsSchema } from '../../data/australianFossils';
import { places } from '../../ui/museumMap';
import { element } from '../../ui/dom';
import { victoriaHits, type Hit } from '../../ui/museumRecords';
import { getJson } from '../../util/fetchJson';
import type { PartContext } from '../part';

/** A genus match never establishes that this is the particular find plotted on the globe. */
export function collectionPreview(
  context: Pick<PartContext, 'fetchJson' | 'base'>,
): (genus: string) => HTMLElement {
  const displays = dinosaurDisplays();
  // Use the same alphabetical city order as the museum picker.
  const cities = new Map(
    places.flatMap((place) => place.codes.map((code) => [code, place.city] as const)),
  );
  const illustrated = [...displays, ...galleryHits(context.base), ...sydneyGallery()].sort((a, b) =>
    (cities.get(a.code) ?? '').localeCompare(cities.get(b.code) ?? '', 'en'),
  );
  let gallery: Promise<Hit[]> | undefined;
  return (genus) => {
    const slot = element('div', { class: 'life-collection' });
    const related = illustrated.filter((hit) => hit.genus !== '' && hit.genus === genus);
    if (related.length) {
      const heading = element('h3');
      const frame = element('div', { 'aria-live': 'polite' });
      const next = element('button', { type: 'button', class: 'life-next-view' });
      let index = 0;
      function show(): void {
        const hit = related[index];
        if (!hit) return;
        heading.textContent = displays.includes(hit) ? 'Museum display' : 'From the same genus';
        frame.replaceChildren(hit.render());
        next.textContent = 'Next view · ' + String(index + 1) + ' of ' + String(related.length);
      }
      slot.append(heading, frame);
      if (related.length > 1) {
        next.addEventListener('click', () => {
          index = (index + 1) % related.length;
          show();
        });
        slot.append(next);
      }
      show();
      return slot;
    }
    gallery ??= getJson(
      context.fetchJson,
      context.base + 'data/australian-fossils/illustrated.json',
      AustralianFossilsSchema,
    ).then((data) => victoriaHits(data, context.base));
    void gallery.then(
      (hits) => {
        const match = hits.find((hit) => hit.genus === genus);
        if (match) slot.append(element('h3', {}, 'From the same genus'), match.render());
      },
      () => {
        gallery = undefined;
      },
    );
    return slot;
  };
}
