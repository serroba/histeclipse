import type { LifeMuseums } from '../data/lifeMuseums';
import { photoOf } from './museumParts';
import { element } from './dom';
import { places } from './museumMap';
import { fold, type Hit } from './museumRecords';

const publishers = new Map(
  places.flatMap((place) =>
    Object.entries(place.publishers ?? {}).map(([name, code]) => [name, { place, code }] as const),
  ),
);

/** Reuse the Life photo catalogue, mapping the publisher independently of the find locality. */
export function lifeHits(data: LifeMuseums): Hit[] {
  const seen = new Set<string>();
  const hits: Hit[] = [];
  for (const [genus, specimens] of Object.entries(data.names)) {
    for (const specimen of specimens) {
      const { holder, record, catalogue, of, by, foundRegion } = specimen;
      const publisher = publishers.get(holder);
      if (!publisher || seen.has(record)) continue;
      const { place, code } = publisher;
      seen.add(record);
      hits.push({
        code,
        genus,
        query: fold(
          [
            genus,
            of,
            catalogue,
            holder,
            by,
            foundRegion,
            place.name,
            place.city,
            place.country,
            code,
          ].join(' '),
        ),
        render: () =>
          element('article', {}, element('h3', {}, of), photoOf(specimen, data.museums?.[holder])),
      });
    }
  }
  return hits;
}
