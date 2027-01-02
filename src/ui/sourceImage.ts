/** Keep a real source link for modified clicks and the context menu. Only load the
 * larger file on demand, with the displayed copy as a fallback. In a story beside the view the
 * picture grows where it is; on a page over the view it opens over that page. */
import { element } from './dom';
import { growInPlace, tellerOf } from './pictureInPlace';
import './sourceImage.css';

interface Photo {
  readonly page: string;
  readonly credit: string;
  readonly label?: string;
  readonly large?: string;
  readonly original?: string;
}

export function sourceLink(page: string, child: string | HTMLElement): HTMLAnchorElement {
  return element('a', { href: page, target: '_blank', rel: 'noopener noreferrer' }, child);
}

function larger(src: string): string {
  const commons =
    /^https:\/\/(?:thumb|upload)\.wikimedia\.org\/wikipedia\/commons\/thumb\/(.+\.(?:jpe?g|png|webp|gif|svg))\/[^/]+$/i.exec(
      src,
    );
  if (commons !== null) return `https://upload.wikimedia.org/wikipedia/commons/${commons[1] ?? ''}`;
  return src.replace(
    'https://api.gbif.org/v1/image/cache/480x/',
    'https://api.gbif.org/v1/image/cache/1200x/',
  );
}

const largeCopy = (image: HTMLImageElement, photo: Photo): string =>
  photo.large ?? larger(image.src);

const fullSize = (display: string, photo: Photo): HTMLAnchorElement =>
  sourceLink(photo.original ?? display, 'Full size ↗');

function enlarge(image: HTMLImageElement, photo: Photo): void {
  const close = element(
    'button',
    { type: 'button', class: 'famous-close', 'aria-label': 'Close the picture' },
    '×',
  );
  const large = element('img', { alt: image.alt, referrerpolicy: 'no-referrer' });
  const display = largeCopy(image, photo);
  const file = fullSize(display, photo);
  const source = sourceLink(photo.page, photo.label ?? 'Image source ↗');
  const dialog = element(
    'dialog',
    { class: 'famous-dialog source-view', 'aria-label': 'Enlarged image' },
    element('header', { class: 'famous-header' }, source, file, close),
    sourceLink(photo.page, large),
    element('p', {}, photo.credit),
  );
  const owner = image.closest('dialog');
  const dismiss = (): void => {
    dialog.close();
  };
  owner?.addEventListener('close', dismiss);
  close.addEventListener('click', dismiss);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dismiss();
  });
  dialog.addEventListener(
    'close',
    () => {
      owner?.removeEventListener('close', dismiss);
      dialog.remove();
    },
    { once: true },
  );
  large.addEventListener('error', () => {
    if (large.src !== image.src) {
      file.href = image.src;
      large.src = image.src;
    } else {
      file.remove();
      large.replaceWith('Image unavailable. Open the source to view the record.');
    }
  });
  large.src = display;
  document.body.append(dialog);
  dialog.showModal();
}

export function sourceImage(image: HTMLImageElement, photo: Photo): HTMLElement {
  const preview = sourceLink(photo.page, image);
  preview.className = 'source-preview';
  const source = sourceLink(photo.page, photo.label ?? 'Image source ↗');
  source.className = 'source-direct';
  const box = element('div', { class: 'source-image' }, preview, source);
  /** Makes the picture small again, while it is large. */
  let small: (() => void) | undefined;

  function named(): void {
    const does = small === undefined ? 'Enlarge image' : 'Make smaller';
    preview.title = does;
    preview.setAttribute('aria-label', `${does}: ${image.alt}`);
  }

  function grow(teller: HTMLElement, event: MouseEvent): void {
    const display = largeCopy(image, photo);
    const full = fullSize(display, photo);
    full.className = 'source-direct';
    const onSmall = (): void => {
      small = undefined;
      named();
    };
    small = growInPlace({ box, preview, image, display, full, onSmall }, teller, event);
    named();
  }

  preview.addEventListener('click', (event) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    const teller = tellerOf(box);
    if (small !== undefined) small();
    else if (teller === null) enlarge(image, photo);
    else grow(teller, event);
  });
  named();
  return box;
}
