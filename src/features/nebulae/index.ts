import { stellarFilms } from './films';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { mountTermTips } from '../../ui/terms';
import { nebulae, type Nebula } from './catalogue';
import type { Model } from './scene';
import { centred, journey, type Passage } from './journey';
import './nebulae.css';
export { nebulae, type Nebula } from './catalogue';
export { centred, journey } from './journey';
export type { Passage, Way } from './journey';

function button(label: string, run: () => void) {
  const node = element('button', { type: 'button' }, label);
  node.addEventListener('click', run);
  return node;
}

function describe(panel: HTMLElement, item: Nebula) {
  return (name: string = item.structure, detail: string = item.evidence) => {
    panel.replaceChildren(...information(item, name, detail));
    panel.scrollTop = 0;
  };
}

const formation = {
  pillars:
    'https://science.nasa.gov/missions/hubble/new-hubble-webb-pillars-of-creation-visualization/',
  carina:
    'https://science.nasa.gov/missions/roman-space-telescope/nasas-roman-sees-stellar-melting-pot-in-carina-nebula-complex/',
  lagoon:
    'https://science.nasa.gov/asset/hubble/lagoon-nebula-visible-light-view-vs-infrared-view/',
};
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
    element('div', { class: 'neb-band' }, item.telescope + ' · ' + item.band),
    element('h2', {}, item.name),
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
        'Turned away from the front, the gas is lit by a simple physical model rather than the picture. Ultraviolet from the hot stars ionises the gas it reaches and is used up in a thin skin. Ionised gas glows in its spectral lines, brightest where it is densest. The ionisation front glows where the starlight runs out, and dust behind it stays dark. Dust also dims and reddens the light that passes through it. Each kind of light takes the colour its filter has in the telescope picture. This is an illustration, not a simulation of the radiation: the densities come from the model and fine structure close up is drawn from turbulence, not observed. Nothing moves, because changes on this scale take from decades at SN 1987A to tens of thousands of years at the Pillars.',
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

function listen(dialog: HTMLDialogElement, cleanup: () => void) {
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });
  dialog.addEventListener('close', cleanup, { once: true });
}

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

function tabs(show: (item: Nebula) => Promise<void>) {
  return nebulae.map((item) =>
    button(item.name, () => {
      void show(item);
    }),
  );
}
function header(
  toggle: HTMLButtonElement,
  show: (item: Nebula) => Promise<void>,
  panel: HTMLElement,
) {
  return element(
    'header',
    {},
    stellarFilms(() => panel.dataset['field'], show),
    toggle,
  );
}

/**
 * Open the nebulae, flown into from `passage`'s marker, or out of the middle of the screen. There
 * is no way back but zooming out: past the farthest orbit the same zoom carries on to the map.
 */
export function openNebulae(initial: Nebula = nebulae[0], passage: Passage = centred): void {
  const dialog = element('dialog', { class: 'nebulae', 'aria-label': 'Milky Way nebulae' });
  const field = element('div', { class: 'neb-field' });
  const panel = element('section', { class: 'neb-panel', 'aria-live': 'polite' });
  const status = element('div', { class: 'neb-status', role: 'status' });
  let model: Model | undefined;
  const trip = journey(dialog, passage(dialog, field), () => model);
  const leave = () => {
    trip.leave();
  };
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
    toggle.textContent = spatial ? 'Telescope image' : 'Explore in 3D';
    status.textContent = spatial
      ? 'Drag to orbit · Tap a label · Zoom out to return to the Milky Way'
      : 'Telescope image · Tap a label to zoom, then tap again to return';
  }
  const choices = tabs(show);
  async function show(item: Nebula) {
    panel.dataset['field'] = item.id;
    model?.dispose();
    model = undefined;
    choices.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(nebulae[i] === item));
    });
    const { photo, failed } = telescopePhoto(item, () => {
      if (current !== photo) return;
      toggle.disabled = true;
      if (model) view(true);
      status.textContent = model ? imageMissing : unavailable;
    });
    current = photo;
    views.querySelector('[aria-pressed]')?.setAttribute('aria-pressed', 'false');
    field.replaceChildren(photo);
    const select = describe(panel, item);
    select();
    toggle.disabled = true;
    view(false);
    status.textContent = 'Loading ' + item.name + '…';
    try {
      const scene = await import('./scene');
      const cloud = await scene.volume(item.id);
      if (current !== photo) return;
      model = scene.createModel(field, item, cloud, photo, select, leave);
      toggle.disabled = failed();
      view(true);
      if (failed()) status.textContent = imageMissing;
    } catch {
      if (current === photo)
        status.textContent = failed() ? unavailable : 'Showing telescope image · 3D unavailable';
    }
  }
  dialog.append(
    header(toggle, show, panel),
    element('div', { class: 'neb-stage' }, field, status, views),
    panel,
    element('nav', { 'aria-label': 'Nebulae' }, ...choices),
    mountTermTips(dialog),
  );
  listen(dialog, () => {
    current = undefined;
    model?.dispose();
    dialog.remove();
  });
  document.body.append(dialog);
  dialog.showModal();
  trip.arrive(show(initial));
}
