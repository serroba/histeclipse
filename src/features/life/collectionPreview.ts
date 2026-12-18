import { galleryHits } from '../../ui/fossilGallery';
import { sydneyGallery } from '../../ui/sydneyGallery';
import { dinosaurDisplays } from '../../ui/sydneyDinosaurs';
import { AustralianFossilsSchema } from '../../data/australianFossils';
import { element } from '../../ui/dom';
import { victoriaHits, type Hit } from '../../ui/museumRecords';
import { getJson } from '../../util/fetchJson';
import type { PartContext } from '../part';

/** A genus match never establishes that this is the particular find plotted on the globe. */
export function collectionPreview(
  context: Pick<PartContext, 'fetchJson' | 'base'>,
): (genus: string) => HTMLElement {
  const displays = dinosaurDisplays();
  const illustrated = [...sydneyGallery(), ...galleryHits(context.base)];
  let gallery: Promise<Hit[]> | undefined;
  return (genus) => {
    const slot = element('div', { class: 'life-collection' });
    const display = displays.find((hit) => hit.genus === genus);
    if (display) {
      slot.append(element('h3', {}, 'Museum display'), display.render());
      return slot;
    }
    const related = illustrated.find((hit) => hit.genus !== '' && hit.genus === genus);
    if (related) {
      slot.append(element('h3', {}, 'From the same genus'), related.render());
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
