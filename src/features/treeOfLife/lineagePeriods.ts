import { periodAt, periodShort, periodWords } from '../../deepTime/periods';
import { SNOWBALL_EPISODES } from '../../deepTime/sketch';
import { element } from '../../ui/dom';
import { createPeriodBands } from '../../ui/periodBands';
import { visitLife } from '../lifeJourney';
import { eventGuide } from './earthEvents';
import { momentReadout } from './lineagesControls';
import type { momentWords } from './lineagesWords';

function icePanel(info: HTMLElement, guide: HTMLElement, visit: (ma: number) => void) {
  const links = element('div', { class: 'life-ice-links' });
  for (const episode of SNOWBALL_EPISODES.filter((e) => e.old < 1000).reverse()) {
    const age = Math.round((episode.old + episode.young) / 2);
    const button = element(
      'button',
      { type: 'button' },
      episode.name + ' · ' + String(age) + ' Ma',
    );
    button.addEventListener('click', () => {
      visit(age);
      visitLife(episode.name + ' glaciation');
    });
    links.append(button);
  }
  return element(
    'div',
    { id: 'life-geology', class: 'life-geology', hidden: '' },
    guide,
    element(
      'div',
      {},
      element('strong', {}, 'Before these fossil trees · Snowball Earth'),
      element(
        'p',
        {},
        'The last of these glaciations ended about 635 million years ago. Visit the earlier globe to explore the ice and the evidence. Use the dated Life switch to resume this tree.',
      ),
      links,
      info,
    ),
  );
}

function periodButton() {
  return element('button', {
    type: 'button',
    class: 'lineage-period',
    'aria-expanded': 'false',
    'aria-controls': 'life-geology',
  });
}

interface Clock {
  root: HTMLFieldSetElement;
  close: () => void;
  show: (at: number, words: ReturnType<typeof momentWords>, depth: boolean) => void;
}

/** The same chart and age boundaries used by the ordinary deep-time bar. */
export function lineageClock(
  play: HTMLButtonElement,
  slider: HTMLInputElement,
  jump: (ma: number) => void,
  pause: () => void,
  visit: (ma: number) => void,
): Clock {
  const moment = momentReadout();
  const bands = createPeriodBands(jump);
  const lane = element('div', { class: 'lineage-lane' }, slider, bands.root);
  const current = periodButton();
  const info = element('p');
  let age = 0;
  const guide = eventGuide((ma) => {
    jump(ma);
    details.scrollTop = 0;
    current.focus({ preventScroll: true });
  });
  const details = icePanel(info, guide.root, (ma) => {
    close();
    visit(ma);
  });
  function close() {
    guide.reset();
    details.hidden = true;
    current.setAttribute('aria-expanded', 'false');
  }
  play.addEventListener('click', close);
  current.addEventListener('click', () => {
    if (details.hidden === false) {
      close();
      return;
    }
    pause();
    guide.show(age, -Number(slider.max));
    details.scrollTop = 0;
    details.hidden = false;
    current.setAttribute('aria-expanded', 'true');
  });
  const root = element(
    'fieldset',
    { class: 'lineages-clock', 'aria-label': 'Tree timeline', disabled: '' },
    play,
    lane,
    element('div', { class: 'life-when' }, current, moment.root),
    details,
  );
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && details.hidden === false) {
      e.stopPropagation();
      close();
      current.focus();
    }
  });
  let previous = '';
  return {
    root,
    close,
    show(at, words, depth) {
      age = at;
      if (details.hidden === false) guide.show(at, -Number(slider.max));
      const oldest = -Number(slider.min),
        youngest = -Number(slider.max);
      const period = periodAt(at);
      moment.show(words, depth);
      if (!period) return;
      if (previous !== period.name) {
        previous = period.name;
        current.textContent = periodShort(period);
        info.textContent = periodWords(period) + '. Tap a coloured band to visit its start.';
      }
      slider.setAttribute('aria-valuetext', words.when + ' · ' + periodWords(period));
      bands.root.hidden = oldest <= youngest;
      if (oldest > youngest) bands.render({ oldest, youngest, ma: at });
    },
  };
}
