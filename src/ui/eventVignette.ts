import { sourceImage } from './sourceImage';
import { element } from './dom';
import './eventVignette.css';

export interface EventVignette {
  readonly asset: string;
  readonly alt: string;
  readonly caption: string;
}

export const CHICXULUB_VIGNETTE: EventVignette = {
  asset: 'chicxulub',
  alt: 'A flash and a curtain of ejecta rise beyond the dark waters of the Cretaceous Gulf.',
  caption: 'The Chicxulub strike seen from offshore.',
};

export function eventVignette({ asset, alt, caption }: EventVignette): HTMLElement {
  const base = `${import.meta.env.BASE_URL}vignettes/${asset}`;
  const image = element('img', {
    alt,
    width: '960',
    height: '540',
    loading: 'lazy',
    decoding: 'async',
    sizes: '(max-width: 600px) 92vw, 520px',
    srcset: `${base}-480.webp 480w, ${base}-960.webp 960w`,
    src: `${base}-960.webp`,
  });
  const figure = element(
    'figure',
    { class: 'event-vignette' },
    sourceImage(image, {
      page: `${base}-960.webp`,
      credit: `Artist’s impression. ${caption}`,
      label: 'Original illustration ↗',
    }),
    element('figcaption', {}, `Artist’s impression. ${caption}`),
  );
  image.addEventListener('error', () => {
    figure.remove();
  });
  return figure;
}
