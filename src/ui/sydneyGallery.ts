import { element } from './dom';
import { fold, type Hit } from './museumRecords';
import { sourceImage, sourceLink } from './sourceImage';
import { dinosaurImages } from './sydneyDinosaurImages';
import { otherImages } from './sydneyImages';

const museum = 'https://australian.museum/';
const media = 'https://media.australian.museum/media/dd/';
const rights = museum + 'about/organisation/am-images/';

export function sydneyGallery(): Hit[] {
  return [...dinosaurImages, ...otherImages].map(
    ([genus, title, note, creator, path, preview, large]) => {
      const page = museum + path;
      const credit = creator + ' · © Australian Museum';
      return {
        code: 'AM',
        genus,
        query: fold(
          [
            title,
            title.replace('AM F', 'AM F.'),
            note,
            credit,
            'Sydney',
            note.toLowerCase().includes('dinosaur') ? 'dinosaurs' : '',
          ].join(' '),
        ),
        render() {
          const image = element('img', {
            src: media + preview,
            alt: title + ' · ' + note,
            loading: 'lazy',
            referrerpolicy: 'no-referrer',
          });
          return element(
            'article',
            {},
            element('h3', {}, title),
            element('p', {}, note),
            sourceImage(image, {
              page,
              large: media + large,
              credit,
              label: 'Australian Museum ↗',
            }),
            element('small', {}, creator + ' · ', sourceLink(rights, '© Australian Museum')),
          );
        },
      };
    },
  );
}

// The museum documents these holdings but the pages' other images do not
// identify these items or are separately copyrighted.
export function sydneyHoldings(): Hit[] {
  const fishCase = 'publications/200-treasures/canowindra-fish-fossils-case/';
  const records: readonly [string, string, string, string][] = [
    [
      'Fulgurotherium',
      'Fulgurotherium australe',
      'Dinosaur femur cast · Lightning Ridge, NSW. Sydney holds a cast of the holotype. The original is in London (BMNH R.3719).',
      'learn/dinosaurs/fact-sheets/fulgurotherium-australe/',
    ],
    [
      'Umoonasaurus',
      'Umoonasaurus · Eric · AM F99374',
      'Opalised marine reptile · Coober Pedy, South Australia · Early Cretaceous',
      'publications/200-treasures/opalised-pliosaur-case/',
    ],
    [
      'Meiolania',
      'Meiolania platyceps · AM F64471',
      'Horned turtle skull · Ned’s Beach, Lord Howe Island, NSW',
      fishCase,
    ],
    ['', 'Talbragar fossils · AM F142385', 'Late Jurassic · Talbragar Fossil Bed, NSW', fishCase],
    ['', 'Talbragar fossils · AM F142386', 'Late Jurassic · Talbragar Fossil Bed, NSW', fishCase],
  ];
  return records.map(([genus, title, note, path]) => ({
    code: 'AM',
    genus,
    query: fold(
      [title, title.replace('AM F', 'AM F.'), genus, note, 'Australian Museum Sydney'].join(' '),
    ),
    render: () =>
      element(
        'article',
        {},
        element('h3', {}, title),
        element('p', {}, note),
        sourceLink(museum + path, 'Australian Museum, Sydney ↗'),
      ),
  }));
}
