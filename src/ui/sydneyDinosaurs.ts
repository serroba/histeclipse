import { element } from './dom';
import { fold, type Hit } from './museumRecords';
import { sourceImage, sourceLink } from './sourceImage';

// Photographs document displays. They establish neither original material nor current display status.
const displays = [
  [
    'Muttaburrasaurus langdoni',
    'Mounted skull',
    '5/5b/Muttaburrasaurus_skull_aus.jpg',
    'Matt Martyniuk',
    '4.0',
  ],
  [
    'Qantassaurus intrepidus',
    'Mounted skeleton',
    '2/2f/Qantassaurus_skel_aus.jpg',
    'Matt Martyniuk',
    '4.0',
  ],
  ['Jobaria tiguidensis', 'Skeleton cast', '1/1a/Jobaria_skel_aus.jpg', 'Matt Martyniuk', '4.0'],
  [
    'Afrovenator abakensis',
    'Skeleton cast',
    '9/93/Afrovenator_in_Australian_Museum.jpg',
    'Hugh Llewelyn',
    '2.0',
  ],
] as const;

export function dinosaurDisplays(): Hit[] {
  return displays.map(([name, kind, path, author, version]) => {
    const file = path.slice(5);
    const licence = 'CC BY-SA ' + version;
    const page = 'https://commons.wikimedia.org/wiki/File:' + file;
    const credit = author + ' · ' + licence + ' · Wikimedia Commons';
    return {
      code: 'AM',
      genus: name.split(' ')[0] ?? '',
      query: fold('Australian Museum Sydney dinosaur dinosaurs exhibit ' + name + ' ' + kind),
      render() {
        const image = element('img', {
          src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/' + path + '/500px-' + file,
          alt: kind + ' of ' + name + ' at the Australian Museum',
          loading: 'lazy',
          referrerpolicy: 'no-referrer',
        });
        return element(
          'article',
          {},
          element('h3', {}, name),
          element('p', {}, kind + ' · Australian Museum, Sydney'),
          sourceImage(image, { page, credit, label: 'Wikimedia Commons ↗' }),
          element(
            'small',
            {},
            author + ' · ',
            sourceLink('https://creativecommons.org/licenses/by-sa/' + version + '/', licence),
            ' · Wikimedia Commons',
          ),
        );
      },
    };
  });
}

// Bell et al. identify both as ornithopods. Neither is assigned here to a named genus.
// The article's figures are BY-NC-ND, so link to the study without copying its images.
export function dinosaurSpecimens(): Hit[] {
  const source = {
    label: 'Bell et al. · Specimen study ↗',
    href: 'https://doi.org/10.1080/03115518.2025.2537025',
  };
  return (
    [
      [
        '127930',
        'Opalised left femur, tibia and ankle bone from the Wyoming opal field. See figures 2 and 3.',
      ],
      ['106298', 'Partial lower leg mentioned in the introduction to the study.'],
    ] as const
  ).map(([id, description]) => {
    const title = 'Ornithopod dinosaur · AM F' + id;
    const location =
      'Australian Museum, Sydney · Griman Creek Formation, Lightning Ridge, NSW · Cretaceous';
    return {
      code: 'AM',
      genus: '',
      query: fold([title, 'dinosaurs', 'AM F.' + id, location, description].join(' ')),
      render() {
        return element(
          'article',
          {},
          element('h3', {}, title),
          element('p', {}, location),
          element('p', {}, description),
          sourceLink(source.href, source.label),
        );
      },
    };
  });
}
