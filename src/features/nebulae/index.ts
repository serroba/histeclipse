import { formation } from './chapters';
import { playback } from './playback';
import { nebulaDrawer } from './drawer';
import { stellarFilms } from './films';
import { backStep } from '../../ui/backStep';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { mountTermTips } from '../../ui/terms';
import { nebulae, type Nebula } from './catalogue';
import type { Model } from './scene';
import { centred, journey, type Journey, type Passage } from './journey';
import './nebulae.css';
import './playback.css';
export { nebulae, type Nebula } from './catalogue';
export { centred, journey } from './journey';
export type { Passage, Way } from './journey';

function button(label: string, run: () => void) {
  const node = element('button', { type: 'button' }, label);
  node.addEventListener('click', run);
  return node;
}

function describe(drawer: ReturnType<typeof nebulaDrawer>, item: Nebula) {
  return (name: string = item.structure, detail: string = item.evidence) => {
    drawer.describe(item, information(item, name, detail));
  };
}

function sourceLinks(item: Nebula) {
  if (item.id === 'sn1987a') return [];
  if (item.id === 'hh47')
    return [
      element('p', {}, 'How wide the picture is comes from the scale bar NASA drew on it.'),
      element(
        'a',
        {
          href: 'https://science.nasa.gov/asset/hubble/compass-and-scale-image-of-stellar-jets/',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'NASA · Compass and scale of the jets ↗',
      ),
    ];
  return [
    element(
      'p',
      {},
      'Star directions come from 2MASS. Stars in the field may lie outside the nebula.',
    ),
    element(
      'a',
      { href: formation[item.id], target: '_blank', rel: 'noopener noreferrer' },
      'NASA · Star formation ↗',
    ),
    element('br', {}),
    element(
      'a',
      {
        href: 'https://irsa.ipac.caltech.edu/Missions/2mass.html',
        target: '_blank',
        rel: 'noopener noreferrer',
      },
      '2MASS · NASA/IPAC Infrared Science Archive ↗',
    ),
  ];
}
function information(item: Nebula, name: string, detail: string) {
  return [
    element(
      'p',
      { class: 'neb-scale' },
      item.distance.toLocaleString('en-US') +
        ' light-years away' +
        ' · ' +
        String(item.width) +
        ' light-years across this image',
    ),
    element('strong', {}, name),
    element('p', {}, detail),
    element(
      'a',
      { href: item.study.href, target: '_blank', rel: 'noopener noreferrer' },
      item.study.label,
    ),
    element(
      'details',
      {},
      element('summary', {}, 'How this view works & credits'),
      element(
        'p',
        {},
        item.model +
          ' The front view projects telescope colours onto a 3D model. Depths and hidden surfaces are illustrative. The cutaway hides the half facing the observer in the front view.',
      ),
      element(
        'p',
        {},
        'Turned away from the front, the gas is lit by a simple physical model rather than the picture. Ultraviolet from the hot stars ionises the gas it reaches and is used up in a thin skin. Ionised gas glows in its spectral lines, brightest where it is densest. The ionisation front glows where the starlight runs out, and dust behind it stays dark. Dust also dims and reddens the light that passes through it. Each kind of light takes the colour its filter has in the telescope picture. This is an illustration, not a simulation of the radiation: the densities come from the model and fine structure close up is drawn from turbulence, not observed. The time view illustrates how these structures can develop. Stage lengths, colours and the sizes of stars are illustrative. The Hubble films show observations of two separate fields.',
      ),
      ...('measured' in item ? [citedParagraph(item.measured)] : []),
      element(
        'p',
        {},
        'Field centre · RA ' +
          item.ra +
          ' · Dec ' +
          item.dec +
          ' (hours and degrees), from the NASA release.',
      ),
      element('p', {}, item.story),
      element('p', {}, item.credit),
      element(
        'a',
        { href: item.page, target: '_blank', rel: 'noopener noreferrer' },
        'View the NASA release ↗',
      ),
      ...sourceLinks(item),
    ),
  ];
}

/** Zooming is the ruler's (`ruler.ts`), beside the picture. */
function viewButtons(active: () => Model | undefined) {
  const cut = button('Cutaway', () => {
    active()?.slice();
    cut.setAttribute('aria-pressed', String(cut.getAttribute('aria-pressed') !== 'true'));
  });
  cut.setAttribute('aria-pressed', 'false');
  return element(
    'div',
    { class: 'neb-views' },
    button('Side', () => active()?.side()),
    cut,
    button('Reset', () => active()?.reset()),
  );
}

/** Open it, with a step of its own for the browser's Back: it zooms out as Escape does. */
function enter(dialog: HTMLDialogElement, trip: Journey, cleanup: () => void) {
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });
  document.body.append(dialog);
  dialog.showModal();
  const undo = backStep(() => {
    trip.leave();
  });
  dialog.addEventListener(
    'close',
    () => {
      undo();
      cleanup();
    },
    { once: true },
  );
}

/** What the other view is called, and how to use this one. */
const inSpace = [
  'Telescope image',
  'Drag to orbit · Tap a label · Zoom out to return to the Milky Way',
] as const;
const inPicture = [
  'Explore in 3D',
  'Telescope image · Tap a label to zoom, then tap again to return',
] as const;

const imageMissing = '3D interpretation · Telescope image unavailable';
const unavailable = 'Image unavailable · See the NASA release';

function telescopePhoto(item: Nebula, onError: () => void) {
  const photo = element('img', { alt: item.alt });
  let failed = false;
  photo.addEventListener('error', () => {
    failed = true;
    onError();
  });
  photo.src = import.meta.env.BASE_URL + 'pictures/nebulae/' + item.id + '.webp';
  return { photo, failed: () => failed };
}

function mark(choices: HTMLButtonElement[], item: Nebula) {
  choices.forEach((b, i) => {
    b.setAttribute('aria-pressed', String(nebulae[i] === item));
  });
}
function tabs(show: (item: Nebula) => Promise<void>) {
  return nebulae.map((item) =>
    button(item.name, () => {
      void show(item);
    }),
  );
}
/**
 * Open the nebulae, flown into from `passage`'s marker, or out of the middle of the screen. There
 * is no way back but zooming out: past the farthest orbit the same zoom carries on to the map.
 */
export function openNebulae(initial: Nebula = nebulae[0], passage: Passage = centred): void {
  const dialog = element('dialog', { class: 'nebulae', 'aria-label': 'Milky Way nebulae' });
  const field = element('div', { class: 'neb-field' });
  const status = element('div', { class: 'neb-status', role: 'status' });
  let model: Model | undefined;
  let current: HTMLImageElement | undefined;
  const toggle = button('Telescope image', () => {
    if (!current) return;
    view(current.hidden !== true);
  });
  const views = viewButtons(() => model);
  function view(spatial: boolean) {
    field.classList.toggle('neb-photo', !spatial);
    if (current) current.hidden = spatial;
    views.hidden = !spatial;
    model?.refresh();
    [toggle.textContent, status.textContent] = spatial ? inSpace : inPicture;
  }
  const choices = tabs(show);
  const drawer = nebulaDrawer(views, choices);
  const stage = element('div', { class: 'neb-stage' }, field, status);
  const active = () => field.dataset['field'];
  const films = stellarFilms({ dialog, stage, active, tell: drawer.cover, show });
  // Escape asks them in this order: the film, the illustration, and the way out last.
  const story = playback(dialog, films.open, () => model);
  const trip = journey(dialog, passage(dialog, field), () => model);
  async function show(item: Nebula) {
    films.end();
    story.end();
    field.dataset['field'] = item.id;
    model?.dispose();
    model = undefined;
    mark(choices, item);
    const { photo, failed } = telescopePhoto(item, () => {
      if (current !== photo) return;
      toggle.disabled = true;
      if (model) view(true);
      status.textContent = model ? imageMissing : unavailable;
    });
    current = photo;
    views.querySelector('[aria-pressed]')?.setAttribute('aria-pressed', 'false');
    field.replaceChildren(photo);
    const invite = story.invite(item);
    const select = describe(drawer, item);
    select();
    toggle.disabled = true;
    view(false);
    status.textContent = 'Loading ' + item.name + '…';
    try {
      const scene = await import('./scene');
      const cloud = await scene.volume(item.id);
      if (current !== photo) return;
      model = scene.createModel(field, item, cloud, photo, select, () => {
        trip.leave();
      });
      invite.hidden = false;
      toggle.disabled = failed();
      view(true);
      if (failed()) status.textContent = imageMissing;
    } catch {
      if (current === photo)
        status.textContent = failed() ? unavailable : 'Showing telescope image · 3D unavailable';
    }
  }
  dialog.append(
    element('header', {}, films.open, toggle),
    stage,
    drawer.root,
    mountTermTips(dialog),
  );
  enter(dialog, trip, () => {
    films.end();
    story.end();
    current = undefined;
    model?.dispose();
    dialog.remove();
  });
  trip.arrive(show(initial));
}
