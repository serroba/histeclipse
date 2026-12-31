import { nebulae, type Nebula } from './catalogue';
import { element } from '../../ui/dom';

const films = [
  {
    id: 'hh47',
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

function player() {
  return element('video', { controls: '', playsinline: '', loop: '', preload: 'auto' });
}
function source(video: HTMLVideoElement, id: string) {
  const extension = video.canPlayType('video/mp4; codecs="avc1.42E01E"') === '' ? '.webm' : '.mp4';
  return import.meta.env.BASE_URL + 'pictures/nebulae/' + id + extension;
}
function description(film: (typeof films)[number]) {
  return [
    element('h2', {}, film.name),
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
    element(
      'small',
      {},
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
    ),
  ];
}
export function stellarFilms(
  active: () => string | undefined,
  show: (item: Nebula) => Promise<void>,
): HTMLButtonElement {
  const open = element('button', { type: 'button' }, 'Hubble films');
  open.addEventListener('click', () => {
    const viewer = open.closest('dialog');
    if (!viewer) return;
    const dialog = element('section', { class: 'neb-films', 'aria-label': 'Stellar time-lapses' });
    const close = element('button', { type: 'button' }, 'Close');
    function exit() {
      video.pause();
      viewer?.removeEventListener('cancel', cancel, true);
      dialog.remove();
      open.focus();
    }
    function cancel(event: Event) {
      event.preventDefault();
      exit();
    }
    close.onclick = exit;
    viewer.addEventListener('cancel', cancel, true);
    const video = player();
    const caption = element('div', { 'aria-live': 'polite' });
    const error = element('p', {}, 'Playback unavailable. Open the NASA video below.');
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
        const explore = element(
          'button',
          { type: 'button' },
          'Explore ' + (film.id === 'hh47' ? 'HH 47' : 'SN 1987A') + ' in 3D',
        );
        explore.onclick = () => {
          const target = nebulae.find((item) => item.id === film.id);
          if (!target) return;
          exit();
          void show(target);
        };
        caption.replaceChildren(...description(film), explore);
      };
      return button;
    });
    dialog.append(
      element('div', { class: 'neb-film-controls' }, ...buttons, close),
      element('div', { class: 'neb-band' }, 'Observed · Hubble time-lapses · Separate fields'),
      video,
      error,
      caption,
    );
    viewer.append(dialog);
    close.focus();
    buttons[active() === 'sn1987a' ? 1 : 0]?.click();
  });
  return open;
}
