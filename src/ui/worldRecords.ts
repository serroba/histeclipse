import type { WorldFossils } from '../data/worldFossils';
import { element } from './dom';
import { fold, type Hit } from './museumRecords';
import { sourceImage, sourceLink } from './sourceImage';

const licences = {
  by: ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'],
  'by-nc-sa': ['CC BY-NC-SA 4.0', 'https://creativecommons.org/licenses/by-nc-sa/4.0/'],
  nc: ['CC BY-NC 4.0', 'https://creativecommons.org/licenses/by-nc/4.0/'],
  zero: ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
} as const;

export function worldHits({ records }: WorldFossils): Hit[] {
  return records.map(([dataset, key, number, name, genus, area, geology, object, images]) => {
    const london = dataset === 'NHMUK';
    const code = london ? 'NHMUK' : 'AMNH';
    const holder = london
      ? 'Natural History Museum, London'
      : 'American Museum of Natural History, New York';
    const [terms, url] = dataset === 'AMNH-WIS' ? licences.nc : licences.zero;
    const record = 'https://www.gbif.org/occurrence/' + String(key);
    const page = object ? 'https://data.nhm.ac.uk/object/' + object : record;
    return {
      code,
      genus,
      query: fold([holder, code, number, name, genus, area, geology, dataset].join(' ')),
      render() {
        const article = element(
          'article',
          {},
          element('h3', {}, sourceLink(page, name)),
          element('p', {}, holder + ' · ' + number),
          element('p', {}, [area, geology].filter(Boolean).join(' · ')),
        );
        for (const [hash, author, licence] of images) {
          const [label, link] = licences[licence];
          const img = element('img', {
            src:
              'https://api.gbif.org/v1/image/cache/480x/occurrence/' +
              String(key) +
              '/media/' +
              hash,
            alt: name + ' · ' + number,
            loading: 'lazy',
            referrerpolicy: 'no-referrer',
          });
          article.append(
            sourceImage(img, { page, credit: author + ' · ' + label }),
            element('small', {}, author + ' · ', sourceLink(link, label)),
          );
        }
        article.append(
          element(
            'small',
            {},
            sourceLink(record, 'GBIF record ↗'),
            ' · Data ',
            sourceLink(url, terms),
          ),
        );
        return article;
      },
    };
  });
}
