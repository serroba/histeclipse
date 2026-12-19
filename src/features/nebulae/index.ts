import { stellarFilms } from './films';
import { element } from '../../ui/dom';
import { nebulae, type Nebula } from './catalogue';
import type { Model } from './scene';
import './nebulae.css';
export { nebulae, type Nebula } from './catalogue';
type Flight = (dialog: HTMLDialogElement, field: HTMLElement, ready: Promise<void>) => void;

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
  if (item.id === 'hh47' || item.id === 'sn1987a') return [];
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
        (item.width === null
          ? ' · Vela'
          : ' · ' + String(item.width) + ' light-years across this image'),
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

function zoomButtons(active: () => Model | undefined) {
  const zoom = element(
    'div',
    { class: 'neb-zoom' },
    button('−', () => active()?.zoom(0.75)),
    button('Reset', () => active()?.reset()),
    button('+', () => active()?.zoom(4 / 3)),
  );
  zoom.firstElementChild?.setAttribute('aria-label', 'Zoom out');
  zoom.lastElementChild?.setAttribute('aria-label', 'Zoom in');
  const cut = button('Cutaway', () => {
    active()?.slice();
    cut.setAttribute('aria-pressed', String(cut.getAttribute('aria-pressed') !== 'true'));
  });
  cut.setAttribute('aria-pressed', 'false');
  zoom.prepend(
    button('Side', () => active()?.side()),
    cut,
  );
  return zoom;
}

function listen(dialog: HTMLDialogElement, cleanup: () => void) {
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });
  dialog.addEventListener('close', cleanup, { once: true });
}

function returnToMap(dialog: HTMLDialogElement) {
  if (!dialog.open || dialog.classList.contains('neb-return')) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    dialog.close();
    return;
  }
  dialog.classList.add('neb-return');
  dialog.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 420,
    easing: 'ease-in-out',
    fill: 'forwards',
  }).onfinish = () => {
    dialog.close();
  };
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
  close: HTMLButtonElement,
  toggle: HTMLButtonElement,
  show: (item: Nebula) => Promise<void>,
  panel: HTMLElement,
) {
  return element(
    'header',
    {},
    close,
    element('strong', {}, 'Nebulae & stellar remnants'),
    stellarFilms(() => panel.dataset['field'], show),
    toggle,
  );
}

export function openNebulae(initial: Nebula = nebulae[0], flight?: Flight): void {
  const dialog = element('dialog', { class: 'nebulae', 'aria-label': 'Milky Way nebulae' });
  const field = element('div', { class: 'neb-field' });
  const panel = element('section', { class: 'neb-panel', 'aria-live': 'polite' });
  const status = element('div', { class: 'neb-status', role: 'status' });
  const leave = flight ? returnToMap.bind(null, dialog) : undefined;
  const close = button('← Back', () => {
    if (leave) leave();
    else dialog.close();
  });
  let model: Model | undefined;
  let current: HTMLImageElement | undefined;
  const toggle = button('Telescope image', () => {
    if (!current) return;
    view(current.hidden !== true);
  });
  const zoom = zoomButtons(() => model);
  function view(spatial: boolean) {
    field.classList.toggle('neb-photo', !spatial);
    if (current) current.hidden = spatial;
    zoom.hidden = !spatial;
    model?.refresh();
    toggle.textContent = spatial ? 'Telescope image' : 'Explore in 3D';
    status.textContent = spatial
      ? '3D model · Tap a label · Drag to orbit · Pinch or scroll to zoom'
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
    zoom.querySelector('[aria-pressed]')?.setAttribute('aria-pressed', 'false');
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
      model = scene.createModel(field, item.id, cloud, photo, select, leave);
      toggle.disabled = failed();
      view(true);
      if (failed()) status.textContent = imageMissing;
    } catch {
      if (current === photo)
        status.textContent = failed() ? unavailable : 'Showing telescope image · 3D unavailable';
    }
  }
  dialog.append(
    header(close, toggle, show, panel),
    element('div', { class: 'neb-stage' }, field, status, zoom),
    panel,
    element('nav', { 'aria-label': 'Nebulae' }, ...choices),
  );
  listen(dialog, () => {
    current = undefined;
    model?.dispose();
    dialog.remove();
  });
  document.body.append(dialog);
  dialog.showModal();
  const ready = show(initial);
  flight?.(dialog, field, ready);
}
