/**
 * The winds from four other galaxies' black holes, told beside our own Galaxy while one of them
 * is drawn on it (`windMap.ts`): how far it reaches, against the way from the centre to the Sun.
 * Another is a tap away, and so is the galaxy it blows in.
 */

import { R0_KPC } from '../../astro/milkyWay';
import { WIND_IDS, WINDS, type WindId } from '../../data/galaxyWinds';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { lightYears } from './galaxyMap';
import '../../ui/told/story.css';
import './heart/story.css';
import '../../ui/told/told.css';
import './windComparison.css';

interface WindGoes {
  readonly choose: (wind: WindId) => void;
  /** Out to the galaxy it blows in. */
  readonly find: (wind: WindId) => void;
}

interface WindStory {
  readonly root: HTMLElement;
  readonly show: (wind: WindId) => void;
}

/** What is said of one wind: cited. */
function windWords(wind: WindId): { readonly reach: string; readonly measured: string } {
  const { name, reachKpc, reachErrorKpc, speedKmS, speedErrorKmS } = WINDS[wind];
  const share = Math.round((100 * reachKpc) / R0_KPC);
  return {
    reach: `${name}’s wind would reach ${lightYears(reachKpc)} light-years from our centre, ${String(share)}% of the way to the Sun.`,
    measured: `${name}’s wind reaches ${String(reachKpc)} ± ${String(reachErrorKpc)} kiloparsecs from its centre, measured across our line of sight, and its gas moves at up to ${speedKmS.toLocaleString('en')} ± ${String(speedErrorKmS)} km/s ([Smethurst et al. 2021](smethurst2021)). The circle is that reach, and the band is how unsure it is.`,
  };
}

export function windStory({ choose, find }: WindGoes): WindStory {
  let shown: WindId = 'padma';
  const reach = element('p', { 'aria-live': 'polite' });
  const measured = element('p');
  const visit = element('button', { type: 'button' });
  visit.addEventListener('click', () => {
    find(shown);
  });
  const buttons = WIND_IDS.map((id) => {
    const button = element(
      'button',
      { type: 'button' },
      `${WINDS[id].name} `,
      element('small', {}, `${lightYears(WINDS[id].reachKpc)} ly`),
    );
    button.addEventListener('click', () => {
      choose(id);
    });
    return { id, button };
  });
  const root = element(
    'section',
    { class: 'heart-story wind-story', 'aria-label': 'Black hole winds' },
    element('h3', {}, 'How far would they reach here?'),
    element(
      'div',
      { class: 'heart-body' },
      element(
        'p',
        {},
        'In four other spiral galaxies, gas rushes out from near the central black hole.',
      ),
      reach,
      element(
        'div',
        { class: 'wind-choices', role: 'group', 'aria-label': 'Whose wind' },
        ...buttons.map(({ button }) => button),
      ),
      element('div', { class: 'sky-actions' }, visit),
      element(
        'details',
        { class: 'told-more' },
        element('summary', {}, 'How do we know?'),
        measured,
        element(
          'p',
          {},
          ...citedText(
            'At the Keck telescope, light from ionised oxygen showed how fast the gas moves and how far it goes, but not the wind’s shape. Simulations suggest that spiral arms and bars could bring in enough gas to power such winds without a major merger.',
          ),
        ),
        element(
          'p',
          {},
          ...citedText(
            'The way to the Sun is from [Reid et al. 2019](reid2019), to the same scale.',
          ),
        ),
      ),
      element(
        'p',
        { class: 'heart-credit' },
        'Drawn on our Galaxy for scale only: it is not a wind of our own black hole.',
      ),
    ),
  );
  return {
    root,
    show(wind) {
      shown = wind;
      const words = windWords(wind);
      reach.textContent = words.reach;
      measured.replaceChildren(...citedText(words.measured));
      visit.textContent = `Find ${WINDS[wind].name} in 3D →`;
      for (const { id, button } of buttons)
        button.setAttribute('aria-pressed', String(id === wind));
    },
  };
}
