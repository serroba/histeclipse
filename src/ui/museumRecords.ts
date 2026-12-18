import { by, mark, zero, type Atlas, type Victoria } from '../data/australianFossils';
import { element } from './dom';
import { sourceImage, sourceLink } from './sourceImage';

const datasets = {
  dr2289: ['Database of Australasian Vertebrate Occurrences', 'CC BY 4.0', by],
  dr2290: [
    'Fossil Australian Birds v1 · Worthy TH, Gully G & Prideaux G (2015)',
    'CC BY 3.0 AU',
    'https://creativecommons.org/licenses/by/3.0/au/',
  ],
  dr2342: ['Fossil Fish', 'CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/'],
} as const;

const holders: Readonly<Record<string, string>> = {
  NMV: 'Museums Victoria',
  WAM: 'Western Australian Museum',
  MAGNT: 'Museum and Art Gallery of the Northern Territory',
  SAMA: 'South Australian Museum',
  QVMAG: 'Queen Victoria Museum and Art Gallery',
  GA: 'Geoscience Australia',
  UNSW: 'University of New South Wales',
  ANU: 'Australian National University',
  UTAS: 'University of Tasmania',
  JCU: 'James Cook University',
  FU: 'Flinders University',
  MELU: 'University of Melbourne',
  GSNSW: 'Geological Survey of New South Wales',
  GSQ: 'Geological Survey of Queensland',
  SADME: 'South Australian Department of Mines and Energy',
  AM: 'Australian Museum',
};

export interface Hit {
  code: string;
  query: string;
  genus: string;
  render: () => HTMLElement;
}
export function fold(value: string): string {
  return value.toLowerCase().replace(/\s+/g, '');
}

function photo(
  base: string,
  page: string,
  title: string,
  item: Victoria['media'][string][number],
): HTMLElement {
  const licence =
    item.licence === by ? 'CC BY 4.0' : item.licence === zero ? 'CC0' : 'Public Domain Mark';
  const credit = item.credit + ' · ' + licence + ' · Resized WebP';
  const image = element('img', {
    src: base + 'pictures/museums-victoria/' + String(item.id) + '.webp',
    alt: item.alt || title,
    loading: 'lazy',
  });
  return element(
    'figure',
    {},
    sourceImage(image, { page, credit, label: 'Museum record ↗', original: item.original }),
    element(
      'figcaption',
      {},
      item.credit,
      ' · ',
      sourceLink(item.licence, licence),
      ' · Resized WebP · ',
      sourceLink(item.original, 'Original file ↗'),
    ),
  );
}

export function victoriaHits(data: Victoria, base: string): Hit[] {
  const labels = data.descriptions.map(([title, genus, place, period, kind]) =>
    fold([title, genus, place, period, kind].join(' ')),
  );
  return data.entries.map(([id, number, index]) => {
    const description = data.descriptions[index];
    if (!description) throw new Error('Missing catalogue description');
    const genus = description[1];
    return {
      code: 'NMV',
      genus,
      query: fold(number) + '|' + String(id) + '|' + (labels[index] ?? '') + '|museumsvictoria',
      render() {
        const [title, , place, period, kind, terms] = description;
        const page = 'https://collections.museumsvictoria.com.au/specimens/' + String(id);
        const images = data.media[String(id)] ?? [];
        return element(
          'article',
          {},
          element('h3', {}, sourceLink(page, title || number)),
          element('p', {}, [kind, number, place, period].filter(Boolean).join(' · ')),
          ...images.slice(0, 1).map((item) => photo(base, page, title, item)),
          ...(images.length > 1
            ? [
                element(
                  'details',
                  {},
                  element('summary', {}, 'More photos (' + String(images.length - 1) + ')'),
                  ...images.slice(1).map((item) => photo(base, page, title, item)),
                ),
              ]
            : []),
          element(
            'small',
            {},
            'Museums Victoria · Selected fields · ',
            sourceLink(terms, terms === zero ? 'CC0' : 'CC BY 4.0'),
          ),
        );
      },
    };
  });
}

export function atlasHits(data: Atlas): Hit[] {
  return data.occurrences.map(([source, id, code, number, title, genus, state]) => {
    const [credit, terms, licence] = datasets[source];
    const holder = holders[code] ?? code;
    return {
      code,
      genus,
      query: fold([holder, code, number, title, genus, state, id].join(' ')),
      render() {
        return element(
          'article',
          {},
          element('h3', {}, title || genus || 'Fossil specimen'),
          element('p', {}, [holder, number, state].filter(Boolean).join(' · ')),
          element(
            'small',
            {},
            sourceLink('https://collections.ala.org.au/public/show/' + source, credit + ' ↗'),
            ' · Atlas of Living Australia · Selected fields · ',
            sourceLink(licence, terms),
          ),
          element('details', {}, element('summary', {}, 'Occurrence ID'), id),
        );
      },
    };
  });
}

export function brisbaneTrilobite(): Hit {
  const name = 'Trilobite_fossil,_Queensland_Museum,_Brisbane.jpg';
  const page = 'https://commons.wikimedia.org/wiki/File:' + name;
  const credit = 'Queensland State Archives · Digital Image ID 2437 · Public Domain Mark 1.0';
  return {
    code: 'QM',
    genus: '',
    query: fold('Trilobite fossil Queensland Museum Brisbane 2437'),
    render() {
      const image = element('img', {
        src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/17/' + name + '/500px-' + name,
        alt: 'Trilobite fossil at Queensland Museum, Brisbane',
        referrerpolicy: 'no-referrer',
        loading: 'lazy',
      });
      return element(
        'article',
        {},
        element('h3', {}, 'Trilobite fossil'),
        element('p', {}, 'Queensland Museum · Brisbane'),
        sourceImage(image, { page, credit, label: 'Wikimedia Commons ↗' }),
        element(
          'small',
          {},
          sourceLink(
            'https://www.flickr.com/photos/queenslandstatearchives/28137274648/',
            'Queensland State Archives · Digital Image ID 2437',
          ),
          ' · ',
          sourceLink(mark, 'Public Domain Mark 1.0'),
        ),
      );
    },
  };
}
