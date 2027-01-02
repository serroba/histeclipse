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

type Visit = (galaxy: WebbGalaxy, kind: 'sky' | 'light') => void;
export interface Destinations {
  visit: Visit;
  survey: (field: SurveyTarget) => void;
  look: (point: SkyDirection) => void;
  canLook: () => boolean;
}

/** What was observed of a chapter. */
export interface Observation {
  readonly name: string;
  readonly when: string;
  /** Its picture, its story and where it leads, made once it is opened: the picture loads then. */
  readonly tell: () => HTMLElement;
}

function told(figure: HTMLElement, story: string, ...ways: HTMLButtonElement[]) {
  return element(
    'div',
    { class: 'cosmic-observation' },
    figure,
    citedParagraph(story),
    ...(ways.length === 0 ? [] : [element('div', { class: 'sky-actions' }, ...ways)]),
  );
}

function webb(item: WebbGalaxy, visit: Visit, reason: string = item.story): Observation {
  const ref =
    item === WEBB_GALAXIES[2]
      ? 'The chart labels the line at z = 13.05. The map uses 13.01 from [Witstok et al.](witstok2025Lya). A [later preprint](heintz2026Dla) suggests 12.80.'
      : 'Redshift ' + String(item.redshift) + ' · ' + item.study;
  return {
    name: item.name,
    when: formatCosmicAge(item.ageGyr) + ' after the Big Bang',
    tell() {
      const image = photo({
        ...item,
        archive: 'ESA/Webb',
        file: 'webb/' + item.image + '.jpg',
        page: SOURCES.esaWebbPictures.url + item.image + '/',
      });
      const view = told(
        image,
        reason,
        action('Find in 3D', () => {
          visit(item, 'sky');
        }),
        action('Follow its light', () => {
          visit(item, 'light');
        }),
      );
      view.append(citedParagraph(ref + ' · Age from [Planck](planck2018Cosmology).'));
      return view;
    },
  };
}

/** The farthest Webb has measured, and the ways to the others where they are in the sky. */
function earlyGalaxies(visit: Visit): Observation {
  const [farthest, ...others] = WEBB_GALAXIES;
  const first = webb(farthest, visit);
  return {
    ...first,
    tell() {
      const view = first.tell();
      view.append(
        element(
          'p',
          {},
          'Webb · NIRCam images and a NIRSpec spectrum. Each observation has its own position in the sky.',
        ),
        element(
          'div',
          { class: 'cosmic-others', role: 'group', 'aria-label': 'Webb’s other early galaxies' },
          ...others.map((item) =>
            action(item.name, () => {
              visit(item, 'sky');
            }),
          ),
        ),
      );
      return view;
    },
  };
}

function afterglow(early: boolean, targets: Destinations): Observation {
  return {
    name: early ? 'A trace of the hot beginning' : 'Planck’s microwave sky',
    when: 'About 372,000 years after the Big Bang',
    tell() {
      const interactive = targets.canLook();
      const tip = interactive
        ? ' Choose a patch with a tap or the arrow keys to look in that direction.'
        : '';
      return told(
        planckObservation(targets.look, interactive),
        (early
          ? 'Light scattered through the hot plasma. Only once space became transparent could it travel freely. [Planck](esaPlanckHistory) measured that later glow, our earliest view in light.'
          : 'Each spot is a direction on the sky. [Planck](planck2018Components) separated the microwave background from other emission. The tiny temperature differences reveal variations in the early universe.') +
          ' Blue is cooler and red is warmer.' +
          tip,
      );
    },
  };
}

function filament(targets: Destinations): Observation {
  return {
    name: 'A bridge between galaxies',
    when: 'ESO · MUSE and Hubble · Redshift 3.22',
    tell: () =>
      told(
        photo({
          file: 'eso/potw2504a.jpg',
          archive: 'ESO',
          page: SOURCES.esoPictures.url + 'potw2504a/',
          credit: 'ESO/D. Tornotti et al./Hubble: M. Revalski, P. Francis et al.',
          alt: 'Purple hydrogen emission stretches between two bright regions in a Hubble field.',
        }),
        'Follow the purple thread from top to bottom. [Tornotti and colleagues](tornotti2025Filament) detected light from hydrogen between two quasar hosts. The colour traces gas. Dark matter remains invisible. Compare the filament with a much nearer wall or void in the survey.',
        action('Sloan Great Wall', () => {
          targets.survey('sloan-great-wall');
        }),
        action('Boötes Void', () => {
          targets.survey('bootes-void');
        }),
      ),
  };
}

function exploding(): Observation {
  return {
    name: 'A flash in a distant galaxy',
    when: 'Hubble · Five supernovae',
    tell: () =>
      told(
        supernovae(),
        'Switch to Host only and watch which point disappears. Astronomers compare the brightness of Type Ia supernovae with their redshifts to trace expansion. [Riess and colleagues](riess1998Acceleration) found evidence for acceleration across a sample. These later Hubble images show the method.',
      ),
  };
}

function field(id: Field, targets: Destinations): Observation {
  const deep = id === 'hubble-ultra-deep-field';
  return {
    name: deep ? 'Hubble Ultra Deep Field' : 'Stephan’s Quintet',
    when: deep ? 'Hubble · A narrow view across time' : 'Webb · Galaxies in the nearby universe',
    tell: () =>
      told(
        photo({
          ...FIELD_PICTURES[id],
          archive: deep ? 'ESA/Hubble' : 'ESA/Webb',
          file: 'famous/' + id + '.webp',
        }),
        deep
          ? 'Hubble found [thousands of galaxies](beckwith2006Hudf) in this tiny patch. They lie at many distances. The 3D marker uses a [median redshift](coe2006Hudf) to mark the sightline.'
          : 'Five galaxies share this view. Only four are close together. [Measurements of their motion](hickson1992) put NGC 7320 in the foreground. The map marks the more distant group.',
        action('Find in 3D', () => {
          targets.survey(id);
        }),
      ),
  };
}

export function observations(chapter: Chapter, targets: Destinations): Observation {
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
      return exploding();
    case 'Pull back':
      return field('hubble-ultra-deep-field', targets);
    case 'Today':
      return field('stephans-quintet', targets);
    case 'Early galaxies':
      return earlyGalaxies(targets.visit);
  }
}
