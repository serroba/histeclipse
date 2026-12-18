/** Keep a real source link for modified clicks and the context menu. Only load the
 * larger file on demand, with the displayed copy as a fallback. */
import { element } from './dom';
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

function enlarge(image: HTMLImageElement, photo: Photo): void {
  const close = element(
    'button',
    { type: 'button', class: 'famous-close', 'aria-label': 'Close the picture' },
    '×',
  );
  const large = element('img', { alt: image.alt, referrerpolicy: 'no-referrer' });
  const display = photo.large ?? larger(image.src);
  const file = sourceLink(photo.original ?? display, 'Full size ↗');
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
  preview.title = 'Enlarge image';
  preview.setAttribute('aria-haspopup', 'dialog');
  preview.setAttribute('aria-label', `Enlarge image: ${image.alt}`);
  preview.addEventListener('click', (event) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    enlarge(image, photo);
  });
  const source = sourceLink(photo.page, photo.label ?? 'Image source ↗');
  source.className = 'source-direct';
  return element('div', { class: 'source-image' }, preview, source);
}
