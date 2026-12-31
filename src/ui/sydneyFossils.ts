import type { CardImage } from '../data/pictures';
import { by } from '../data/australianFossils';
import { copyFrom } from './whySources';
import './sawfly.css';
import { element } from './dom';
import { fold, type Hit } from './museumRecords';
import { sourceImage, sourceLink } from './sourceImage';

export const study = {
  label: 'McCurry et al. (2022)',
  href: 'https://doi.org/10.1126/sciadv.abm1406',
};

// Keep the plates intact. A registration can occur on more than one plate.
// Panel labels and accession numbers follow the original paper, figures 2–6.
export type PlateNumber = 2 | 3 | 4 | 5 | 6;
const plates: readonly [PlateNumber, string, readonly [string, string, string][]][] = [
  [
    4,
    'Animals',
    [
      ['A', '145096', 'Bird feather'],
      ['B', '146585', 'Chaoborus phantom midge larvae'],
      ['C', '145848', 'Dragonfly nymph'],
      ['D', '146703', 'Parasitoid wasp'],
      ['E', '145093', 'Sawfly'],
      ['F–G', '145550', 'Tangle-web spider'],
      ['H', '146659', 'Mygalomorph spider'],
    ],
  ],
  [
    2,
    'Leaves, flowers and seeds',
    [
      ['A', '146586', 'Banksia'],
      ['B', '146587', 'Flowers, possibly Malvales'],
      ['C', '146588', 'Leaf tip'],
      ['D', '146589', 'Lygodium fern'],
      ['E', '146600', 'Lygodium fern'],
      ['F', '146591', 'Myrtle family leaf'],
      ['G', '146590', 'Gymnostoma twig'],
      ['H, J', '146592', 'Myrtle family leaf and oil glands'],
      ['I', '146593', 'Toothed leaf'],
      ['K', '146603', 'Agathis'],
      ['L', '146604', 'Winged fruit'],
    ],
  ],
  [
    3,
    'Microfossils',
    [
      ['A', '146156.2', 'Fungal filament'],
      ['B–C', '145847.1', 'Yeast-like cells'],
      ['D', '145716.1', 'Dicellasporites'],
      ['E–F', '146089.1', 'Lepidopteran wing scale'],
      ['G', '145716.2', 'Nematode'],
      ['H', '145717.1', 'Rugulatisporites trophus'],
      ['I', '146155.1', 'Rugulatisporites'],
    ],
  ],
  [
    5,
    'Interactions between species',
    [
      ['A–B', '145094', 'Fish with midges in its stomach'],
      ['C–D', '146607', 'Fish carrying a mussel larva'],
      ['E–F', '145093', 'Sawfly with pollen'],
      ['G–H', '145098', 'Longhorn beetle carrying a nematode'],
    ],
  ],
  [
    6,
    'Microscopic details',
    [
      ['A–B', '145096', 'Feather pigment structures'],
      ['C–D', '145094', 'Fish eye'],
      ['E–F', '146583', 'Crane fly eye'],
      ['G–H', '146600', 'Lygodium fern pores'],
    ],
  ],
];
export function plateImage(base: string, figure: PlateNumber, title: string): CardImage {
  const number = String(figure);
  return {
    src: base + 'pictures/australian-museum/mcgraths-' + number + (figure === 3 ? '.png' : '.jpg'),
    alt: title + ' from McGraths Flat, figure ' + number,
    page: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8741189/#F' + number,
    credit:
      study.label +
      ', Fig. ' +
      number +
      ' · Imaging by David J. Cantrill and Michael Frese · © The Authors · CC BY 4.0 · Full plate extracted',
  };
}
export function sydneyFossils(base: string): Hit[] {
  return plates.map(([figure, title, panels]) => {
    const number = String(figure);
    const { src, alt, page, credit } = plateImage(base, figure, title);
    const names = panels.map(([panel, id, name]) => panel + ' · ' + name + ' · AM F.' + id);
    return {
      code: 'AM',
      genus: '',
      query: fold(
        [
          'Australian Museum Sydney McGraths Flat New South Wales NSW Miocene',
          title,
          ...names,
        ].join(' '),
      ),
      render() {
        const image = element('img', {
          src,
          alt,
          loading: 'lazy',
        });
        return element(
          'article',
          {},
          element('h3', {}, title),
          element('p', {}, 'Australian Museum · Sydney · McGraths Flat, NSW · Miocene'),
          sourceImage(image, { page, credit, label: 'Published figure ' + number + ' ↗' }),
          element(
            'small',
            {},
            sourceLink(study.href, study.label),
            ' · Imaging by David J. Cantrill and Michael Frese · © The Authors · ',
            sourceLink(by, 'CC BY 4.0'),
            ' · Full plate extracted',
          ),
          element('ul', {}, ...names.map((name) => element('li', {}, name))),
          ...(figure === 4 || figure === 5 ? [sawflyButton(base, figure)] : []),
        );
      },
    };
  });
}

const sawfly = {
  4: { key: 'am-f145093-4e', panel: '4E', title: 'Sawfly' },
  5: { key: 'am-f145093-5ef', panel: '5E–F', title: 'Pollen on the sawfly’s head' },
};
type Figure = keyof typeof sawfly;

function sawflyButton(base: string, figure: Figure) {
  const { key, panel } = sawfly[figure];
  const button = element(
    'button',
    { type: 'button', 'aria-haspopup': 'dialog' },
    'Fig. ' + panel + ' · Did this sawfly visit flowers?',
  );
  button.addEventListener('click', () => {
    openSawfly(base, key);
  });
  return button;
}

function copyButton(label: string, text: string) {
  const button = element('button', { type: 'button', 'aria-live': 'polite' }, label);
  button.addEventListener('click', () => {
    copyFrom(button, text);
  });
  return button;
}

function selectedPlate(base: string, figure: Figure) {
  const { key, panel, title } = sawfly[figure];
  const photo = plateImage(base, figure, title);
  const image = element('img', { src: photo.src, alt: photo.alt });
  const plate = sourceImage(image, { ...photo, label: 'Published Fig. ' + panel + ' ↗' });
  image.addEventListener('error', () => {
    plate
      .querySelector('.source-preview')
      ?.replaceWith('Image unavailable. See the published figure.');
  });
  const citation =
    study.label +
    ', Fig. ' +
    panel +
    ' · ' +
    title +
    ' · Australian Museum AM F.145093, McGraths Flat. ' +
    study.href +
    ' ' +
    photo.page;
  // Share only the reviewed selection, never the current observer or search.
  const url = location.origin + location.pathname + '?v=1#life-evidence=' + key;
  return element(
    'section',
    {},
    element('h3', { 'aria-live': 'polite' }, 'Fig. ' + panel + ' · ' + title),
    plate,
    ...(!window.isSecureContext || !('clipboard' in navigator)
      ? [element('p', {}, citation), element('a', { href: url }, url)]
      : [copyButton('Copy citation', citation), copyButton('Copy evidence link', url)]),
    element('small', {}, photo.credit, ' · ', sourceLink(by, 'Licence')),
    element('p', {}, sourceLink(study.href, study.label), ' · Fig. ' + panel + ' · AM F.145093'),
  );
}

function evidence(base: string, initial: Figure) {
  const buttons = ([4, 5] as const).map((figure) => {
    const button = element(
      'button',
      { type: 'button', 'aria-pressed': String(figure === initial) },
      figure === 4 ? '4E · Sawfly' : '5E–F · Pollen',
    );
    button.addEventListener('click', () => {
      for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
      selection.replaceChildren(selectedPlate(base, figure));
    });
    return button;
  });
  const selection = element('div', {}, selectedPlate(base, initial));
  return element(
    'div',
    { class: 'sawfly-body' },
    element('strong', {}, 'AM F.145093 · One sawfly, two figures'),
    element(
      'p',
      {},
      'Found at McGraths Flat, NSW · Miocene, about 11–16 million years ago (site age).',
    ),
    element('p', {}, 'Held at the Australian Museum, Sydney. Individual record link unverified.'),
    element(
      'p',
      {},
      element('strong', {}, 'Observed in 5E–F. '),
      'Dozens of pollen grains cling to the sawfly’s head.',
    ),
    element(
      'p',
      {},
      element('strong', {}, 'Inference. '),
      'It likely visited flowers. The grains cannot prove pollination or identify the next flower it visited.',
    ),
    ...buttons,
    selection,
  );
}

export function openSawfly(base: string, key: string): void {
  const close = element(
    'button',
    { type: 'button', class: 'famous-close', 'aria-label': 'Close evidence' },
    '×',
  );
  const title = 'Did this sawfly visit flowers?';
  const figure = ([4, 5] as const).find((n) => sawfly[n].key === key);
  const dialog = element(
    'dialog',
    { class: 'famous-dialog sawfly', 'aria-label': title },
    element('header', { class: 'famous-header' }, element('h2', {}, title), close),
    figure === undefined
      ? element(
          'p',
          { class: 'sawfly-body' },
          'This specimen or panel is unavailable. Check the evidence link.',
        )
      : evidence(base, figure),
  );
  close.addEventListener('click', () => {
    dialog.close();
  });
  dialog.addEventListener(
    'close',
    () => {
      dialog.remove();
    },
    { once: true },
  );
  document.body.append(dialog);
  dialog.showModal();
}
