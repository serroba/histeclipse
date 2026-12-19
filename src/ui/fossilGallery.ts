import { olduvai } from './olduvai';
import gallery from '../data/fossilGallery.json';
import { element } from './dom';
import { places } from './museumMap';
import { fold, type Hit } from './museumRecords';
import { sourceImage, sourceLink } from './sourceImage';

const collections: Readonly<Record<string, string>> = {
  LACBREA: 'La Brea Tar Pits · George C. Page Museum',
  NMA: 'National Museum of Australia',
  NTM: 'Museum and Art Gallery of the Northern Territory · Palaeontology',
};
const titanosaurs = new Set([
  'Patagotitan',
  'Argentinosaurus',
  'Futalognkosaurus',
  'Arackar',
  'Australotitan',
  'Diamantinasaurus',
  'Savannasaurus',
]);

function collectionLink(code: string, holder: string, place: (typeof places)[number] | undefined) {
  if (code === 'LACBREA')
    return sourceLink(
      'https://tarpits.org/stories/smilodon-saber-tooths-and-tigersoh-my',
      holder + ' ↗',
    );
  return place?.name === holder ? sourceLink(place.url, holder + ' ↗') : holder;
}

function galleryImage(base: string, file: string, title: string, note: string) {
  const folder = file.startsWith('apes/') ? 'pictures/finds/' : 'pictures/fossil-collections/';
  return element('img', {
    src: file.startsWith('https://') ? file : base + folder + file,
    alt: title + ' · ' + note,
    loading: 'lazy',
    referrerpolicy: 'no-referrer',
  });
}

function homininTerms(topic: string | undefined) {
  return topic === 'Early hominins'
    ? 'early hominins early hominids human origins human evolution'
    : '';
}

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
      topic,
      details,
    }) => {
      const place = places.find((p) => p.codes.includes(code));
      const holder = collections[code] ?? place?.name ?? code;
      const city = place?.city ?? '';
      const region = place?.country ?? '';
      const remote = file.startsWith('https://');
      const credit = author + ' · ' + license;
      const query = fold(
        [
          homininTerms(topic),
          titanosaurs.has(genus) ? 'titanosaur' : '',
          title,
          id,
          id.replaceAll('AM F', 'AM F.'),
          note,
          holder,
          city,
          region,
          locality,
          code,
          author,
        ].join(' '),
      );
      return {
        code,
        genus,
        query,
        render() {
          const image = galleryImage(base, file, title, note);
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
            element('p', {}, collectionLink(code, holder, place), ' · ' + city),
            element('small', {}, locality ?? region),
            ...(details !== undefined ? [sourceLink(details, 'About this find ↗')] : []),
          );
        },
      };
    },
  );
}

const fishPage =
  'https://australian.museum/publications/200-treasures/canowindra-fish-fossils-case/';
const regional: [code: string, genus: string, title: string, note: string, page?: string][] = [
  ...olduvai,
  ['CM', 'Diplodocus', 'Diplodocus carnegii', 'Dippy at the Carnegie Museum in Pittsburgh.'],
  ['HMNS', 'Tyrannosaurus', 'Tyrannosaurus rex', 'Wyrex at the Houston Museum of Natural Science.'],
  [
    'ZPAL',
    'Deinocheirus',
    'Deinocheirus mirificus',
    'The Polish–Mongolian expedition found the enormous arms and parts of the ribs and spine in 1965 in the Nemegt Valley, Gobi Desert, Mongolia.',
    'https://muzeumewolucji.pl/wp-content/uploads/2020/07/Museum_of_Evolution_Guidebook.pdf#page=14',
  ],
  [
    'MANCH',
    'Tenontosaurus',
    'Tenontosaurus',
    'April · Manchester’s herbivorous dinosaur skeleton was reassembled with help from university students.',
  ],
  [
    'MNHNCL',
    'Atacamatitan',
    'Atacamatitan chilensis',
    'SGO-PV-961 · Late Cretaceous titanosaur from the Atacama Desert. The partial skeleton includes a right femur and tail vertebrae.',
    'https://www.mnhn.gob.cl/sites/www.mnhn.gob.cl/files/images/articles-28566_archivo_01.pdf',
  ],
  [
    'MRA',
    '',
    'Fossils of Atacama',
    'Regional fossil exhibits in the permanent collection at Copiapó.',
  ],
  [
    'MLP',
    'Diplodocus',
    'Diplodocus carnegii',
    'A 27-metre replica exhibited at La Plata since 1912.',
  ],
  [
    'MEF',
    'Patagotitan',
    'Patagotitan mayorum',
    'MPEF-PV 3400 · The type specimen from Patagonia includes vertebrae, ribs and limb bones. This giant titanosaur is known from multiple individuals.',
    'https://doi.org/10.1098/rspb.2017.1219',
  ],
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
      query: fold(
        [
          code === 'NMT' || code === 'NNHMA'
            ? homininTerms('Early hominins') + ' Olduvai Gorge Oldupai'
            : '',
          title,
          note,
          holder,
          place.city,
          code,
          place.country,
        ].join(' '),
      ),
      render: () =>
        element(
          'article',
          {},
          element('h3', {}, sourceLink(page ?? place.url, title)),
          element('p', {}, note),
          element('small', {}, sourceLink(place.url, holder), ' · ' + place.city),
        ),
    };
  });
}
