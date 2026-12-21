import { FIELD_PICTURES, type Field, type SurveyTarget } from '../../data/observedFields';
import { WEBB_GALAXIES, type WebbGalaxy } from '../../data/webbGalaxies';
import { formatCosmicAge } from '../../deepTime/cosmicTime';
import { SOURCES } from '../../sources/registry';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { action, photo, supernovae } from './observationMedia';
import { planckObservation, type SkyDirection } from './planckObservation';
import type { Chapter } from './journeyTime';
import './observations.css';

export type Visit = (galaxy: WebbGalaxy, kind: 'sky' | 'light') => void;
export interface Destinations {
  visit: Visit;
  survey: (field: SurveyTarget) => void;
  look: (point: SkyDirection) => void;
  canLook: () => boolean;
}

function panel(
  figure: HTMLElement,
  name: string,
  when: string,
  story: string,
  ...buttons: HTMLButtonElement[]
) {
  return element(
    'div',
    { class: 'cosmic-observation' },
    figure,
    element(
      'article',
      {},
      element('strong', {}, when),
      element('h3', {}, name),
      citedParagraph(story),
      element('div', { class: 'cosmic-actions' }, ...buttons),
    ),
  );
}

function webb(item: WebbGalaxy, visit: Visit, reason?: string) {
  const image = photo({
    ...item,
    archive: 'ESA/Webb',
    file: 'webb/' + item.image + '.jpg',
    page: SOURCES.esaWebbPictures.url + item.image + '/',
  });
  const ref =
    item === WEBB_GALAXIES[2]
      ? 'The chart labels the line at z = 13.05. The map uses 13.01 from [Witstok et al.](witstok2025Lya). A [later preprint](heintz2026Dla) suggests 12.80.'
      : 'Redshift ' + String(item.redshift) + ' · ' + item.study;
  const view = panel(
    image,
    item.name,
    formatCosmicAge(item.ageGyr) + ' after the Big Bang',
    reason ?? item.story,
    action('Find in 3D', () => {
      visit(item, 'sky');
    }),
    action('Follow its light', () => {
      visit(item, 'light');
    }),
  );
  view
    .querySelector('article')
    ?.append(citedParagraph(ref + ' · Age from [Planck](planck2018Cosmology).'));
  return view;
}

export function gallery(visit: Visit, first: WebbGalaxy): HTMLElement {
  const content = element('div');
  const tabs = WEBB_GALAXIES.map((item) =>
    action(item.name, () => {
      show(item);
    }),
  );
  function show(item: WebbGalaxy) {
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.textContent === item.name));
    content.replaceChildren(webb(item, visit));
  }
  show(first);
  return element(
    'div',
    {},
    element('div', { class: 'cosmic-actions' }, ...tabs),
    element(
      'p',
      {},
      'Webb · NIRCam images and a NIRSpec spectrum. Each observation has its own position in the sky.',
    ),
    content,
  );
}

function afterglow(early: boolean, targets: Destinations) {
  const interactive = targets.canLook();
  const tip = interactive
    ? ' Choose a patch with a tap or the arrow keys to look in that direction.'
    : '';
  return panel(
    planckObservation(targets.look, interactive),
    early ? 'A trace of the hot beginning' : 'Planck’s microwave sky',
    'About 372,000 years after the Big Bang',
    (early
      ? 'Light scattered through the hot plasma. Only once space became transparent could it travel freely. [Planck](esaPlanckHistory) measured that later glow, our earliest view in light.'
      : 'Each spot is a direction on the sky. [Planck](planck2018Components) separated the microwave background from other emission. The tiny temperature differences reveal variations in the early universe.') +
      ' Blue is cooler and red is warmer.' +
      tip,
  );
}

function filament(targets: Destinations) {
  return panel(
    photo({
      file: 'eso/potw2504a.jpg',
      archive: 'ESO',
      page: SOURCES.esoPictures.url + 'potw2504a/',
      credit: 'ESO/D. Tornotti et al./Hubble: M. Revalski, P. Francis et al.',
      alt: 'Purple hydrogen emission stretches between two bright regions in a Hubble field.',
    }),
    'A bridge between galaxies',
    'ESO · MUSE and Hubble · Redshift 3.22',
    'Follow the purple thread from top to bottom. [Tornotti and colleagues](tornotti2025Filament) detected light from hydrogen between two quasar hosts. The colour traces gas. Dark matter remains invisible. Compare the filament with a much nearer wall or void in the survey.',
    action('Sloan Great Wall', () => {
      targets.survey('sloan-great-wall');
    }),
    action('Boötes Void', () => {
      targets.survey('bootes-void');
    }),
  );
}

function field(id: Field, targets: Destinations) {
  const deep = id === 'hubble-ultra-deep-field';
  const image = photo({
    ...FIELD_PICTURES[id],
    archive: deep ? 'ESA/Hubble' : 'ESA/Webb',
    file: 'famous/' + id + '.webp',
  });
  return panel(
    image,
    deep ? 'Hubble Ultra Deep Field' : 'Stephan’s Quintet',
    deep ? 'Hubble · A narrow view across time' : 'Webb · Galaxies in the nearby universe',
    deep
      ? 'Hubble found [thousands of galaxies](beckwith2006Hudf) in this tiny patch. They lie at many distances. The 3D marker uses a [median redshift](coe2006Hudf) to mark the sightline.'
      : 'Five galaxies share this view. Only four are close together. [Measurements of their motion](hickson1992) put NGC 7320 in the foreground. The map marks the more distant group.',
    action('Find in 3D', () => {
      targets.survey(id);
    }),
  );
}

export function observations(chapter: Chapter, targets: Destinations): HTMLElement {
  switch (chapter) {
    case 'Big Bang':
    case 'Oldest light':
      return afterglow(chapter === 'Big Bang', targets);
    case 'Dark ages':
      return webb(
        WEBB_GALAXIES[2],
        targets.visit,
        'A clue from after the dark ages. Before stars formed, neutral hydrogen filled space. ' +
          WEBB_GALAXIES[2].story,
      );
    case 'First stars':
      return webb(
        WEBB_GALAXIES[1],
        targets.visit,
        'Look for the red source in the inset. Webb saw this galaxy. [ALMA detected oxygen](schouws2025Jades) in its gas. Stars had already made and dispersed heavy elements by then. This is evidence of earlier stars, whose individual light we cannot pick out here.',
      );
    case 'Cosmic web':
      return filament(targets);
    case 'Acceleration':
      return panel(
        supernovae(),
        'A flash in a distant galaxy',
        'Hubble · Five supernovae',
        'Switch to Host only and watch which point disappears. Astronomers compare the brightness of Type Ia supernovae with their redshifts to trace expansion. [Riess and colleagues](riess1998Acceleration) found evidence for acceleration across a sample. These later Hubble images show the method.',
      );
    case 'Pull back':
      return field('hubble-ultra-deep-field', targets);
    case 'Today':
      return field('stephans-quintet', targets);
    case 'Early galaxies':
      return gallery(targets.visit, WEBB_GALAXIES[0]);
  }
}
