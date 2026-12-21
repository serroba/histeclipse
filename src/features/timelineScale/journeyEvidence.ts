import { WEBB_GALAXIES, type WebbGalaxy } from '../../data/webbGalaxies';
import { earlyStage, MODELLED_NOTE } from '../../deepTime/beforeLight';
import { cosmicMarkAt, formatCosmicAge } from '../../deepTime/cosmicTime';
import { SOURCES } from '../../sources/registry';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import type { JourneyMoment } from './journeyTime';

export function action(label: string, run: () => void): HTMLButtonElement {
  const button = element('button', { type: 'button' }, label);
  button.onclick = run;
  return button;
}

function link(href: string, label: string) {
  return element('a', { href, target: '_blank', rel: 'noopener noreferrer' }, label);
}

const licence = 'https://creativecommons.org/licenses/by/4.0/';

function sources(m: JourneyMoment) {
  const stage = m.epoch ? earlyStage(m.epoch) : undefined;
  const origin = stage
    ? [citedParagraph(stage.about), citedParagraph(MODELLED_NOTE)]
    : [citedParagraph(cosmicMarkAt(m.age).about)];
  return element(
    'div',
    {},
    element('h3', {}, m.name),
    ...origin,
    element(
      'p',
      {},
      link(SOURCES.nasaCosmicHistory.url, 'NASA · Cosmic history ↗'),
      ' · ',
      link(SOURCES.esaPlanckHistory.url, 'ESA · Planck ↗'),
    ),
    element('h3', {}, 'The hot universe and its oldest light'),
    citedParagraph(
      'The opening illustrates a hot plasma filling space. [NASA’s Webb team](nasaWebbBigBang) explains why the Big Bang has no centre. The [Planck model](planck2018Cosmology) dates the oldest light here to about 372,000 years. From the earliest galaxies, the gold dots mark two places moving with the expansion. Each tick marks another 3.1 million light-years, the starting separation at 283 million years. The ruler shows distances at the depth of the focus. The readout shows their physical distance at that time, reaching 48.2 million light-years today. The display compresses this growth to keep both places in view. From 2.3 billion years until today, equal seconds cover equal intervals of cosmic time.',
    ),
    citedParagraph(
      'Look around the microwave sky using the [SMICA map](planck2018Components) from [ESA/Planck and the Planck Collaboration](planckSmicaMap). It shows temperature differences by direction. Contrast is greatly enhanced and colours are illustrative. In Temperature map mode, blue is cooler and red is warmer. Based on observations obtained with Planck, an ESA science mission with instruments and contributions directly funded by ESA Member States, NASA, and Canada. This research has made use of the NASA/IPAC Infrared Science Archive, which is funded by the National Aeronautics and Space Administration and operated by the California Institute of Technology.',
    ),
    element('h3', {}, 'Gravity and the first stars'),
    citedParagraph(
      'Histeclipse ran a collisionless particle-mesh simulation of 192³ particles with [Planck parameters](planck2018Cosmology) and a linear spectrum from [CAMB, Lewis, Challinor and Lasenby](camb2000). As the afterglow fades we preview the first snapshot, then interpolate between 17 snapshots from redshift 99 to today.',
    ),
    element(
      'p',
      {},
      'From the dark ages, the 3D view follows 180,224 particles. The blue haze shows concentrations of matter before the first stars shine. We enhance contrast and fade matter far from the focus to reveal the filaments. If 3D is unavailable, a projected slice tracks 49,152 particles from the same simulation.',
    ),
    element(
      'p',
      {},
      'Drag to turn, pinch or scroll to zoom. If the journey is playing, it resumes when you let go. Tap to centre a spot on the sky or follow a particle through time. With the view focused, the arrow keys turn, + and − zoom and Home resets. Follow space holds a region at the same size on screen so you can see matter gather inside it.',
    ),
    citedParagraph(
      'The simulation represents a possible region. Its structures have no assigned counterparts in our sky. Light at dense knots illustrates stars and galaxies. The simulation models gravity alone. [NASA](nasaCosmicHistory) describes how gas in the densest regions heated up until nuclear fusion lit the first stars. Their exact date is uncertain.',
    ),
    element(
      'p',
      {},
      link('https://camb.info/', 'CAMB ↗'),
      ' · ',
      link(
        'https://github.com/serroba/histeclipse/blob/main/docs/cosmic-web.md',
        'Method, inputs and checks ↗',
      ),
    ),
    element('h3', {}, 'Webb and the map today'),
    citedParagraph(
      'During the pullback, time stands still at the present. The simulation is 482 million light-years wide. We match its scale to the map for comparison only. The rings measure present distances from Earth. The [Planck-based model](planck2018Cosmology) puts our observable horizon about 46.2 billion light-years away in every direction. It marks the limit of signals that could have reached us so far. Space may continue beyond it.',
    ),
    citedParagraph(
      'The [Webb images](esaWebbPictures) show measured light. Spectra date [MoM-z14](naidu2026MomZ14) and [JADES-GS-z14-0](schouws2025Jades). Nearby galaxies come from [HECATEv2](hecateV2). The pullback samples one in 256 targets from [DESI DR1](desiDR1) and the southern [6dF Galaxy Survey](sixdfgsDR3). Zooming in on the interactive map brings in more detail. Blank areas can reflect survey coverage.',
    ),
    element(
      'p',
      {},
      link(
        'https://serroba.github.io/histeclipse-universe/desi.html#acknowledgments',
        'DESI acknowledgements and selection ↗',
      ),
      ' · ',
      link(licence, 'CC BY 4.0 ↗'),
    ),
  );
}

export type Visit = (galaxy: WebbGalaxy, kind: 'sky' | 'light') => void;

function photo(item: WebbGalaxy) {
  const page = SOURCES.esaWebbPictures.url + item.image + '/';
  const image = element('img', {
    src: import.meta.env.BASE_URL + 'pictures/webb/' + item.image + '.jpg',
    alt: item.alt,
  });
  const original = link(page, '');
  original.append(image);
  const credit = element(
    'figcaption',
    {},
    link(page, item.credit),
    ' · ',
    link(licence, 'CC BY 4.0'),
  );
  image.onerror = () => {
    original.replaceChildren('Open the image at ESA/Webb ↗');
  };
  return element('figure', {}, original, credit);
}

function gallery(visit: Visit, first: WebbGalaxy) {
  const content = element('div', { class: 'cosmic-observation' });
  const tabs = WEBB_GALAXIES.map((item) =>
    action(item.name, () => {
      show(item);
    }),
  );
  function show(item: WebbGalaxy) {
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.textContent === item.name));
    content.replaceChildren(
      photo(item),
      element(
        'article',
        {},
        element('h3', {}, item.name),
        element('strong', {}, formatCosmicAge(item.ageGyr) + ' after the Big Bang'),
        element('p', {}, item.story),
        citedParagraph(
          'Redshift ' +
            String(item.redshift) +
            ' · ' +
            item.study +
            ' · Age from [Planck](planck2018Cosmology).',
        ),
        element(
          'div',
          { class: 'cosmic-actions' },
          action('Find in 3D', () => {
            visit(item, 'sky');
          }),
          action('Follow its light', () => {
            visit(item, 'light');
          }),
        ),
      ),
    );
  }
  show(first);
  return element(
    'div',
    {},
    element('div', { class: 'cosmic-actions' }, ...tabs),
    element(
      'p',
      {},
      'Webb · NIRCam observations in infrared, shown in colour. These are separate from the simulated region.',
    ),
    content,
  );
}

export function evidence(visit: Visit): {
  dialog: HTMLDialogElement;
  sources(m: JourneyMoment): void;
  webb(first?: WebbGalaxy): void;
} {
  const body = element('div', { class: 'cosmic-evidence-body' });
  const heading = element('h2');
  const close = action('Back to timeline', () => {
    dialog.close();
  });
  const dialog = element(
    'dialog',
    { class: 'cosmic-evidence' },
    element('header', {}, heading, close),
    body,
  );
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });
  function open(title: string, content: HTMLElement) {
    heading.textContent = title;
    dialog.setAttribute('aria-label', title);
    body.replaceChildren(content);
    dialog.showModal();
    body.scrollTop = 0;
  }
  return {
    dialog,
    sources: (m: JourneyMoment) => {
      open('Sources and credits', sources(m));
    },
    webb: (first: WebbGalaxy = WEBB_GALAXIES[0]) => {
      open('Webb’s early galaxies', gallery(visit, first));
    },
  };
}
