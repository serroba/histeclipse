/**
 * Two of Hubble's time-lapses, played in the nebula's own stage: the nebula rests under the film,
 * and is where it was left once the film is put away.
 */

import { nebulae, type Nebula } from './catalogue';
import type { Telling } from './drawer';
import { backStep } from '../../ui/backStep';
import { closeStep } from '../../ui/closeStep';
import { element } from '../../ui/dom';
import './films.css';

const films = [
  {
    id: 'hh47',
    field: 'HH 47',
    label: 'Star birth',
    name: 'HH 47 · A newborn star’s jet',
    description:
      'A star growing inside a dark cloud ejects gas in bursts. Follow the knots from the blue fan on the left to the white arc on the right, where the jet hits slower gas.',
    stage:
      'Gravity draws gas and dust into a dense core. A protostar grows inside it, feeding from a disk and driving jets. Eventually its core gets hot enough for hydrogen fusion.',
    credit: 'NASA, ESA, P. Hartigan (Rice University) and G. Bacon (STScI)',
    slug: 'time-lapse-of-hh-47-jet',
  },
  {
    id: 'sn1987a',
    field: 'SN 1987A',
    label: 'Supernova',
    name: 'SN 1987A · The shock reaches the ring',
    description:
      'In the Large Magellanic Cloud, a star exploded in 1987 as seen from Earth. Watch Hubble’s 1994–2016 observations as the shock heats gas shed before the explosion. Bright knots appear around the ring.',
    stage:
      'A massive star can build up an iron core that no longer produces energy through fusion. The core collapses and an explosion sends a shock through the surrounding gas.',
    credit: 'NASA, ESA, Robert Kirshner (CfA, Moore Foundation) and Peter Challis (CfA)',
    slug: 'hubble-chronicles-brightening-of-ring-around-an-exploded-star-annotated',
  },
];

type Film = (typeof films)[number];

function player() {
  return element('video', { controls: '', playsinline: '', loop: '', preload: 'auto' });
}
function source(video: HTMLVideoElement, id: string) {
  const extension = video.canPlayType('video/mp4; codecs="avc1.42E01E"') === '' ? '.webm' : '.mp4';
  return import.meta.env.BASE_URL + 'pictures/nebulae/' + id + extension;
}
function description(film: Film) {
  return [
    element('p', {}, film.description),
    element(
      'p',
      {},
      film.stage,
      ' ',
      element(
        'a',
        {
          href: 'https://science.nasa.gov/universe/stars/',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'Stellar life cycles ↗',
      ),
    ),
  ];
}

/** Whose film it is: it stays with the film. */
function credit(film: Film) {
  return [
    film.credit,
    ' · ',
    element(
      'a',
      {
        target: '_blank',
        rel: 'noopener noreferrer',
        href: 'https://science.nasa.gov/asset/hubble/' + film.slug + '/',
      },
      'NASA video ↗',
    ),
  ];
}

/** Where a film plays: the nebula's own stage, told of in its drawer. */
interface Room {
  readonly dialog: HTMLDialogElement;
  readonly stage: HTMLElement;
  /** The nebula on show. */
  readonly active: () => string | undefined;
  readonly tell: (telling: Telling | null) => void;
  readonly show: (item: Nebula) => Promise<void>;
}

export interface Films {
  /** Opens them. */
  readonly open: HTMLButtonElement;
  /** Put the film away: the nebula is as it was. */
  end(): void;
}

/** The screen in the stage, and what stands in the header while it is there. */
function cinema(tell: Room['tell'], explore: (film: Film) => void, close: () => void) {
  const video = player();
  const error = element('p', { hidden: '' }, 'Playback unavailable. Open the NASA video below.');
  const caption = element('figcaption');
  video.onerror = () => {
    error.hidden = false;
  };
  const buttons = films.map((film) => {
    const button = element('button', { type: 'button' }, film.label);
    button.onclick = () => {
      for (const b of buttons) b.setAttribute('aria-pressed', String(b === button));
      error.hidden = true;
      video.setAttribute('aria-label', film.name);
      video.src = source(video, film.id);
      caption.replaceChildren(...credit(film));
      const enter = element(
        'button',
        { type: 'button', class: 'neb-explore' },
        'Explore ' + film.field + ' in 3D',
      );
      enter.onclick = () => {
        explore(film);
      };
      tell({
        band: 'Observed · Hubble time-lapses · Separate fields',
        title: film.name,
        content: [...description(film), enter],
      });
    };
    return button;
  });
  const shut = element('button', { type: 'button' }, 'Close');
  shut.onclick = close;
  return {
    video,
    buttons,
    shut,
    screen: element(
      'figure',
      { class: 'neb-film', 'aria-label': 'Stellar time-lapses' },
      video,
      error,
      caption,
    ),
    controls: element('div', { class: 'neb-film-controls' }, ...buttons, shut),
  };
}

export function stellarFilms({ dialog, stage, active, tell, show }: Room): Films {
  const open = element('button', { type: 'button' }, 'Hubble films');
  let leave: (() => void) | undefined;
  const end = () => {
    leave?.();
  };
  function cancel(event: Event) {
    event.preventDefault();
    end();
  }
  function begin() {
    const { video, buttons, shut, screen, controls } = cinema(
      tell,
      (film) => {
        const target = nebulae.find((item) => item.id === film.id);
        if (target) void show(target);
      },
      end,
    );
    // The illustration's clock rests, and is there again after the film.
    const playing = dialog.classList.contains('neb-playing');
    // Back, and Escape, put the film away before anything else: the nebula is where it was left.
    const steps = [closeStep(end), backStep(end)];
    leave = () => {
      leave = undefined;
      video.pause();
      dialog.removeEventListener('cancel', cancel, true);
      screen.remove();
      controls.remove();
      dialog.classList.remove('neb-filming');
      dialog.classList.toggle('neb-playing', playing);
      tell(null);
      for (const undo of steps) undo();
      open.focus();
    };
    dialog.classList.remove('neb-playing');
    dialog.classList.add('neb-filming');
    dialog.addEventListener('cancel', cancel, true);
    stage.append(screen);
    dialog.querySelector('header')?.append(controls);
    shut.focus();
    buttons[active() === 'sn1987a' ? 1 : 0]?.click();
  }
  open.addEventListener('click', () => {
    // On the way in or out there is no stage to play it in.
    if (!leave && !dialog.classList.contains('neb-passage')) begin();
  });
  return {
    open,
    end,
  };
}
