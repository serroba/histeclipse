import gallery from '../data/fossilGallery.json';
import { element } from './dom';
import { places } from './museumMap';
import { fold, type Hit } from './museumRecords';
import { sourceImage, sourceLink } from './sourceImage';

const collections: Readonly<Record<string, string>> = {
  NMA: 'National Museum of Australia',
  NTM: 'Museum and Art Gallery of the Northern Territory · Palaeontology',
};
const regions: Readonly<Record<string, string>> = {
  IVPP: 'China',
  GMNH: 'China',
  HGM: 'China',
  ZMNH: 'China',
  AMNH: 'USA',
};

export function galleryHits(base: string): Hit[] {
  return gallery.map(
    ({
      code,
      genus,
      title,
      id,
      note,
      file,
      page,
      author,
      doi,
      license,
      terms,
      region: locality,
    }) => {
      const place = places.find((p) => p.codes.includes(code));
      const holder = collections[code] ?? place?.name ?? code;
      const city = place?.city ?? '';
      const region = locality ?? regions[code] ?? 'Australia';
      const remote = file.startsWith('https://');
      const credit = author + ' · ' + license;
      const query = fold(
        [title, id, id.replaceAll('AM F', 'AM F.'), note, holder, city, region, code, author].join(
          ' ',
        ),
      );
      return {
        code,
        genus,
        query,
        render() {
          const image = element('img', {
            src: remote ? file : base + 'pictures/fossil-collections/' + file,
            alt: title + ' · ' + note,
            loading: 'lazy',
            referrerpolicy: 'no-referrer',
          });
          return element(
            'article',
            {},
            element('h3', {}, title),
            element('p', {}, id + ' · ' + note),
            sourceImage(image, {
              page,
              credit,
              label: remote ? 'Wikimedia Commons ↗' : 'Published figure ↗',
            }),
            element(
              'small',
              {},
              doi !== undefined ? sourceLink('https://doi.org/' + doi, author) : author,
              ' · ',
              sourceLink(terms, license),
            ),
            element('p', {}, holder + ' · ' + city),
            element('small', {}, locality ?? 'Collection country · ' + region),
          );
        },
      };
    },
  );
}

const fishPage =
  'https://australian.museum/publications/200-treasures/canowindra-fish-fossils-case/';
const regional: [code: string, genus: string, title: string, note: string, page?: string][] = [
  [
    'AFM',
    'Mandageria',
    'Mandageria fairfaxi',
    'F.96903 · Late Devonian fish from Canowindra',
    fishPage,
  ],
  [
    'AFM',
    'Remigolepis',
    'Remigolepis walkeri',
    'F.100411 · Late Devonian fish from Canowindra',
    fishPage,
  ],
  [
    'AFM',
    'Groenlandaspis',
    'Groenlandaspis spp.',
    'F.103495, F.103496, F.103497 · Late Devonian fish from Canowindra',
    fishPage,
  ],
  [
    'AFMM',
    '',
    'Somerville Collection',
    'Fossil dinosaur eggs, inclusions in amber and opalised fossils',
  ],
  [
    'FDC',
    'Muttaburrasaurus',
    'Muttaburrasaurus',
    'Full-scale dinosaur replica at the Flinders Discovery Centre',
  ],
  [
    'RFC',
    '',
    'Riversleigh fossils',
    'The Mount Isa laboratory prepares specimens from fossil-bearing limestone at Riversleigh.',
  ],
  [
    'NDM',
    '',
    'National Dinosaur Museum',
    'Marine fossils dating back 700 million years, fish, reptiles and mammals',
    'https://nationaldinosaurmuseum.com.au/exhibits/',
  ],
];

/** Source-only records remain discoverable without redistributing exhibit photographs. */
export function regionalHits(): Hit[] {
  return regional.map(([code, genus, title, note, page]) => {
    const place = places.find((p) => p.codes.includes(code));
    if (!place) throw new Error('Missing collection ' + code);
    const holder = code === 'NDM' ? title : place.name;
    return {
      code,
      genus,
      query: fold([title, note, holder, place.city, code, 'Australia'].join(' ')),
      render: () =>
        element(
          'article',
          {},
          element('h3', {}, sourceLink(page ?? place.url, title)),
          element('p', {}, note),
          element('small', {}, holder + ' · ' + place.city),
        ),
    };
  });
}
