/**
 * The animals' pictures as the story shows them : a kind's silhouette from
 * PhyloPic beside its name, the name a link to its Wikipedia page where it has one; Wikipedia's
 * lead picture for the animal the story is of; and the credits of every silhouette shown.
 */

import { sourceImage, sourceLink } from '../../ui/sourceImage';
import type { LifeNode } from '../../data/lifeStories';
import {
  silhouetteCredit,
  type LifePicture,
  type LifePictures,
  type Silhouette,
} from './lifePictures';
import { element } from '../../ui/dom';

export function pictureOf(pictures: LifePictures | null, name: string): LifePicture | null {
  return pictures?.names[name] ?? null;
}

/** A silhouette for a kind's dot: its own, or else its nearest ancestor's, said whose. */
export interface KinSilhouette {
  readonly silhouette: Silhouette;
  /** The name it is the silhouette of: the kind's own, or its ancestor's. */
  readonly name: string;
  readonly own: boolean;
}

/**
 * The silhouette a kind's dot carries (#1662): its own where PhyloPic has one; else its nearest
 * ancestor's, as a relative's shape, so a kind few have drawn still shows what it was like.
 */
export function kinSilhouette(
  pictures: LifePictures | null,
  nodes: readonly LifeNode[],
  node: LifeNode,
): KinSilhouette | null {
  for (let at: LifeNode | undefined = node; at !== undefined; at = nodes[at.parent]) {
    const silhouette = pictureOf(pictures, at.name)?.silhouette ?? null;
    if (silhouette !== null) return { silhouette, name: at.name, own: at === node };
    if (at.parent < 0) break;
  }
  return null;
}

/** A silhouette, drawn light on the dark panel; its credit is its tooltip. */
export function silhouetteImage(silhouette: Silhouette, size: number): HTMLImageElement {
  const image = element('img', {
    class: 'life-silhouette',
    src: silhouette.src,
    alt: '',
    width: String(size),
    height: String(size),
    loading: 'lazy',
    decoding: 'async',
    referrerpolicy: 'no-referrer',
  });
  image.title = `Silhouette: ${silhouetteCredit(silhouette)} (PhyloPic)`;
  return image;
}

export function silhouetteLink(silhouette: Silhouette, size: number): HTMLAnchorElement {
  const image = silhouetteImage(silhouette, size);
  const link = sourceLink(silhouette.page, image);
  link.setAttribute('aria-label', image.title);
  return link;
}

/**
 * A kind by name, with its silhouette where it has one: a link to its Wikipedia page where it
 * has one, else plain. The silhouette, if shown, is added to `shown` for the credits.
 */
export function kindChip(
  node: LifeNode,
  pictures: LifePictures | null,
  shown: Silhouette[],
): HTMLElement {
  const picture = pictureOf(pictures, node.name);
  const silhouette = picture?.silhouette ?? null;
  const page = picture?.wikipedia ?? null;
  const name = element('span', {}, node.name);
  const label = page === null ? name : sourceLink(page.page, name);
  if (page !== null) label.title = `${node.name} on Wikipedia`;
  if (silhouette === null) {
    if (page === null) return element('span', { class: 'life-kind' }, name);
    label.className = 'life-kind is-linked';
    return label;
  }
  shown.push(silhouette);
  return element('span', { class: 'life-kind' }, silhouetteLink(silhouette, 22), label);
}

/** An author's credit as Commons gives it, cut where it runs to a paragraph: its page has it whole. */
function shortened(artist: string): string {
  return artist.length > 70
    ? `${artist.slice(0, 67).trimEnd()}… (credits in full on its page)`
    : artist;
}

/** Wikipedia's lead picture for a name, with its credit and the page; null if it has none. */
export function leadPicture(pictures: LifePictures | null, name: string): HTMLElement | null {
  const page = pictureOf(pictures, name)?.wikipedia ?? null;
  if (page === null) return null;
  const read = element(
    'a',
    { href: page.page, target: '_blank', rel: 'noopener' },
    `${name} on Wikipedia`,
  );
  if (page.image === null) return element('p', { class: 'life-reference' }, 'Read more: ', read);
  const { image } = page;
  return element(
    'figure',
    { class: 'life-lead' },
    sourceImage(
      element('img', {
        src: image.src,
        alt: `Wikipedia’s lead picture for ${name}`,
        width: String(image.width),
        height: String(image.height),
        loading: 'lazy',
        decoding: 'async',
        referrerpolicy: 'no-referrer',
      }),
      {
        page: image.filePage,
        credit: `${shortened(image.artist)}, ${image.licence}, via Wikimedia Commons`,
      },
    ),
    element(
      'figcaption',
      {},
      'Wikipedia’s lead picture for ',
      read,
      ', which may be a fossil, a reconstruction or a living animal. ',
      element(
        'a',
        { href: image.filePage, target: '_blank', rel: 'noopener' },
        `${shortened(image.artist)}, ${image.licence}`,
      ),
      ', via Wikimedia Commons.',
    ),
  );
}

/** The credits of the silhouettes shown, each once, folded away until asked for. */
export function silhouetteCredits(shown: readonly Silhouette[]): HTMLDetailsElement | null {
  const once = [...new Map(shown.map((each) => [each.page, each])).values()];
  if (once.length === 0) return null;
  return element(
    'details',
    { class: 'life-credits' },
    element('summary', {}, `Silhouettes: ${String(once.length)} from PhyloPic, credited here`),
    element(
      'ul',
      {},
      ...once.map((each) =>
        element(
          'li',
          {},
          element(
            'a',
            { href: each.page, target: '_blank', rel: 'noopener' },
            silhouetteCredit(each),
          ),
        ),
      ),
    ),
  );
}
