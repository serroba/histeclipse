import { loadApolloPhoto, type ApolloPhoto } from '../../data/apolloPhotos';
import { backStep } from '../../ui/backStep';
import { element } from '../../ui/dom';
import type { Fetch } from '../../util/fetchJson';
import './apolloViewer.css';

const descriptions = new Map([
  [
    'apollo-11',
    'A bright spot and short shadow at the centre. A faint dark path runs right towards a crater.',
  ],
  [
    'apollo-12',
    'Dark lines branch above a bright spot near the centre. A second small bright spot lies inside the crater at lower right.',
  ],
  [
    'apollo-14',
    'Two dark paths run from a bright spot in the centre towards the upper left. A large crater fills the lower right.',
  ],
  [
    'apollo-15',
    'Dark tracks loop around a bright spot near the centre. One track leads to a dark dot on the right.',
  ],
  [
    'apollo-16',
    'A small bright object lies just left of a bright crater. A thin line above it runs right to a dark spot.',
  ],
  [
    'apollo-17',
    'Dark lines loop to the left of a bright object near the centre and run across the ground to its right.',
  ],
  [
    'surveyor',
    'Pete Conrad reaches towards Surveyor 3. The Apollo 12 lunar module stands on the ridge behind him.',
  ],
]);

type ReadImage = (blob: Blob, alt: string) => Promise<HTMLImageElement>;

function annotation(layer: ApolloPhoto['layers'][number], stack: HTMLElement, read: ReadImage) {
  const name =
    layer.label === 'Hardware' ? 'Hardware labels' : layer.label.replace('EVA', 'Moonwalk');
  const button = element('button', { type: 'button', 'aria-pressed': 'false' }, name);
  const status = element('span', { role: 'status' });
  let image: HTMLImageElement | undefined;
  async function show() {
    try {
      image = await read(await layer.load(), layer.label + ' annotation');
      image.toggleAttribute('data-hardware', layer.label === 'Hardware');
      stack.append(image);
      image.hidden = button.getAttribute('aria-pressed') !== 'true';
      status.textContent = '';
    } catch {
      status.textContent = '';
      if (button.getAttribute('aria-pressed') === 'true') {
        button.setAttribute('aria-pressed', 'false');
        status.textContent = name + ' unavailable. Select again to retry.';
      }
    } finally {
      button.removeAttribute('aria-busy');
    }
  }
  button.onclick = () => {
    const on = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(on));
    if (image) image.hidden = !on;
    else if (!button.hasAttribute('aria-busy')) {
      status.textContent = 'Loading ' + name + '…';
      button.setAttribute('aria-busy', 'true');
      void show();
    }
  };
  return { button, status };
}

function picture(photo: ApolloPhoto, image: HTMLImageElement, read: ReadImage) {
  const stack = element('div', { class: 'apollo-stack' }, image);
  const view = element(
    'div',
    { class: 'apollo-frame', tabindex: '0', role: 'group', 'aria-label': 'Photograph' },
    stack,
  );
  const size = element('button', { type: 'button' }, 'Full size');
  // Centre the tapped detail, or the middle from the keyboard. Pan by touch, scroll or arrow keys.
  function zoom(x: number, y: number) {
    const full = view.toggleAttribute('data-full');
    size.textContent = full ? 'Fit image' : 'Full size';
    view.scrollLeft = full ? x * view.scrollWidth - view.clientWidth / 2 : 0;
    view.scrollTop = full ? y * view.scrollHeight - view.clientHeight / 2 : 0;
  }
  size.onclick = () => {
    zoom(0.5, 0.5);
  };
  image.onclick = (event) => {
    const box = image.getBoundingClientRect();
    zoom((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
  };
  const layers = photo.layers.map((layer) => annotation(layer, stack, read));
  const scale =
    photo.metresPerPixel === null
      ? ''
      : ' · ' + String(photo.metresPerPixel) + ' m per original pixel';
  const date = new Date(photo.date).toLocaleDateString('en-GB', {
    dateStyle: 'long',
    timeZone: 'UTC',
  });
  const note =
    layers.length > 1
      ? 'Dark paths show disturbed soil. Individual bootprints are too small to see. The labels and moonwalk routes are drawn over the photo.'
      : 'Look for dark tracks in the soil. The labels mark equipment locations. Individual bootprints are too small to see.';
  return element(
    'figure',
    {},
    view,
    element('div', { class: 'apollo-controls' }, size, ...layers.map(({ button }) => button)),
    ...layers.map(({ status }) => status),
    ...(layers.length ? [element('p', {}, note)] : []),
    element('figcaption', {}, photo.frame + ' · ' + date + scale + ' · ' + photo.credit),
  );
}

/** Each opening owns its images, including any still decoding when Back closes it. */
export function openApolloPhoto(id: string, request: Fetch): void {
  const title =
    id === 'surveyor' ? 'Apollo 12 at Surveyor 3' : 'Apollo ' + id.slice(7) + ' from orbit';
  const opener = document.activeElement;
  const close = element(
    'button',
    { type: 'button', class: 'famous-close', 'aria-label': 'Close photograph' },
    '×',
  );
  const body = element('div', { class: 'apollo-body' });
  const dialog = element(
    'dialog',
    { class: 'famous-dialog apollo-viewer', 'aria-label': title },
    element('header', { class: 'famous-header' }, element('h2', {}, title), close),
    body,
  );
  const urls = new Set<string>();
  const read: ReadImage = async (blob, alt) => {
    if (!dialog.open) throw new Error('Photograph closed');
    const url = URL.createObjectURL(blob);
    urls.add(url);
    const image = element('img', { src: url, alt, draggable: 'false' });
    try {
      await image.decode();
    } catch (error) {
      if (urls.delete(url)) URL.revokeObjectURL(url);
      throw error;
    }
    return image;
  };
  async function load() {
    body.replaceChildren(element('p', { role: 'status' }, 'Loading photograph…'));
    try {
      const photo = await loadApolloPhoto(id, request);
      const image = await read(photo.image, descriptions.get(id) ?? title);
      if (dialog.open) body.replaceChildren(picture(photo, image, read));
    } catch {
      if (!dialog.open) return;
      const retry = element('button', { type: 'button' }, 'Retry');
      retry.onclick = () => {
        close.focus();
        void load();
      };
      body.replaceChildren(
        element(
          'p',
          { role: 'alert' },
          'Photograph unavailable. You can still use the source link on the card.',
        ),
        retry,
      );
    }
  }
  close.onclick = () => {
    dialog.close();
  };
  dialog.onkeydown = (event) => {
    event.stopPropagation();
  };
  document.body.append(dialog);
  dialog.showModal();
  const undo = backStep(() => {
    dialog.close();
  });
  dialog.onclose = () => {
    undo();
    for (const url of urls) URL.revokeObjectURL(url);
    urls.clear();
    dialog.remove();
    if (opener instanceof HTMLElement && document.activeElement === document.body)
      opener.focus({ preventScroll: true });
  };
  void load();
}
