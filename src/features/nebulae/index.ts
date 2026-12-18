import { element } from '../../ui/dom';
import { nebulae, type Nebula } from './catalogue';
import type { Model } from './scene';
import './nebulae.css';

function button(label: string, run: () => void) {
  const node = element('button', { type: 'button' }, label);
  node.addEventListener('click', run);
  return node;
}

function information(item: Nebula) {
  return [
    element('div', { class: 'neb-band' }, item.telescope + ' · ' + item.band),
    element('h2', {}, item.name),
    element(
      'p',
      { class: 'neb-scale' },
      item.distance +
        ' light-years away · ' +
        String(item.width) +
        ' light-years across this image',
    ),
    element('p', {}, item.story),
    element(
      'details',
      {},
      element('summary', {}, 'How this view works & credits'),
      element(
        'p',
        {},
        'The telescope recorded a flat image. We keep the colours and sky positions, then distribute particles in depth using illustrative shells, folds and scatter. The distances between particles are invented.',
      ),
      element('p', {}, item.credit),
      element(
        'a',
        { href: item.page, target: '_blank', rel: 'noopener noreferrer' },
        'View the NASA release ↗',
      ),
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
  return zoom;
}

function listen(dialog: HTMLDialogElement, cleanup: () => void) {
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });
  dialog.addEventListener('close', cleanup, { once: true });
}

export function openNebulae(): void {
  const dialog = element('dialog', { class: 'nebulae', 'aria-label': 'Milky Way nebulae' });
  const field = element('div', { class: 'neb-field' });
  const panel = element('section', { class: 'neb-panel', 'aria-live': 'polite' });
  const status = element('div', { class: 'neb-status', role: 'status' });
  const close = button('← Back', () => {
    dialog.close();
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
    toggle.textContent = spatial ? 'Telescope image' : 'Explore in 3D';
    status.textContent = spatial
      ? 'Illustrative depth · Drag to orbit · Scroll or pinch to zoom'
      : 'Telescope image';
  }
  const choices = nebulae.map((item) =>
    button(item.name, () => {
      void show(item);
    }),
  );
  async function show(item: Nebula) {
    model?.dispose();
    model = undefined;
    choices.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(nebulae[i] === item));
    });
    const photo = element('img', {
      src: import.meta.env.BASE_URL + 'pictures/nebulae/' + item.id + '.webp',
      alt: item.alt,
    });
    current = photo;
    field.replaceChildren(photo);
    panel.replaceChildren(...information(item));
    panel.scrollTop = 0;
    toggle.disabled = true;
    view(false);
    status.textContent = 'Loading ' + item.name + '…';
    try {
      const [scene] = await Promise.all([import('./scene'), photo.decode()]);
      if (current !== photo) return;
      model = scene.createModel(field, photo, item.id);
      toggle.disabled = false;
      view(true);
    } catch {
      if (current === photo)
        status.textContent = photo.naturalWidth
          ? 'Showing telescope image · 3D unavailable'
          : 'Image unavailable · See the NASA release';
    }
  }
  dialog.append(
    element('header', {}, close, element('strong', {}, 'Milky Way · Nebulae'), toggle),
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
  void show(nebulae[0]);
}
